from __future__ import annotations

import hmac
import json
import os
import re
from threading import Lock
from collections.abc import Sequence
from typing import Any

import cv2
import numpy as np
from deepface import DeepFace
from fastapi import FastAPI, Header, HTTPException, Request
from starlette.concurrency import run_in_threadpool
from starlette.datastructures import UploadFile

app = FastAPI(title="Edu-Track Face Match API", docs_url=None, redoc_url=None)

MAX_REQUEST_BYTES = 25 * 1024 * 1024
MAX_PROBE_BYTES = 8 * 1024 * 1024
MAX_REFERENCE_BYTES = 2 * 1024 * 1024
MAX_REFERENCE_TOTAL_BYTES = 16 * 1024 * 1024
MAX_REFERENCES = 100
MAX_IMAGE_PIXELS = 25_000_000
MAX_IMAGE_EDGE = 1600
REFERENCE_BATCH_SIZE = 16
MAX_REFERENCE_MANIFEST_CHARS = 24_000
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
MODEL_NAME = os.getenv("FACE_MODEL_NAME", "Facenet512")
DETECTOR_BACKEND = os.getenv("FACE_DETECTOR_BACKEND", "opencv")
FIELD_PATTERN = re.compile(r"^reference_[0-9]{1,3}$")
INFERENCE_LOCK = Lock()


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


def require_service_token(authorization: str | None) -> None:
    expected = os.getenv("FACE_RECOGNITION_SERVICE_TOKEN", "")
    if not expected:
        raise HTTPException(status_code=503, detail="Face matching service is not configured.")
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Unauthorized.")
    supplied = authorization.removeprefix("Bearer ")
    if not supplied or not hmac.compare_digest(supplied, expected):
        raise HTTPException(status_code=401, detail="Unauthorized.")


def decode_image(data: bytes, content_type: str, label: str, max_bytes: int) -> np.ndarray:
    if content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(status_code=415, detail=f"{label} must be JPEG, PNG, or WebP.")
    if not data or len(data) > max_bytes:
        raise HTTPException(status_code=413, detail=f"{label} is empty or exceeds its size limit.")
    image = cv2.imdecode(np.frombuffer(data, dtype=np.uint8), cv2.IMREAD_COLOR)
    if image is None or image.size == 0:
        raise HTTPException(status_code=422, detail=f"{label} is not a readable image.")
    height, width = image.shape[:2]
    if width * height > MAX_IMAGE_PIXELS:
        raise HTTPException(status_code=413, detail=f"{label} dimensions exceed the allowed limit.")
    longest_edge = max(width, height)
    if longest_edge > MAX_IMAGE_EDGE:
        scale = MAX_IMAGE_EDGE / longest_edge
        image = cv2.resize(image, (round(width * scale), round(height * scale)), interpolation=cv2.INTER_AREA)
    return image


def extract_batch_embeddings(images: list[np.ndarray], labels: list[str]) -> list[np.ndarray]:
    try:
        batch_results = DeepFace.represent(
            img_path=images,
            model_name=MODEL_NAME,
            detector_backend=DETECTOR_BACKEND,
            enforce_detection=True,
            align=True,
            max_faces=2,
        )
    except Exception as error:
        raise ValueError("Could not process the photos; use clear images with one visible face each.") from error

    if not isinstance(batch_results, Sequence) or len(batch_results) != len(labels):
        raise ValueError("The face model returned an invalid batch response.")
    embeddings: list[np.ndarray] = []
    for label, face_results in zip(labels, batch_results, strict=True):
        if not isinstance(face_results, Sequence) or len(face_results) != 1:
            raise ValueError(f"{label} must contain exactly one detectable face.")
        embedding = np.asarray(face_results[0].get("embedding"), dtype=np.float32)
        if embedding.ndim != 1 or embedding.size == 0 or not np.isfinite(embedding).all():
            raise ValueError(f"Could not create a valid face representation for {label}.")
        embeddings.append(embedding)
    return embeddings


def normalized_similarity(left: np.ndarray, right: np.ndarray) -> float:
    left_norm = float(np.linalg.norm(left))
    right_norm = float(np.linalg.norm(right))
    if left_norm == 0 or right_norm == 0 or left.shape != right.shape:
        return 0.0
    cosine = float(np.dot(left, right) / (left_norm * right_norm))
    return round(max(0.0, min(1.0, (cosine + 1.0) / 2.0)), 6)


def compare_images(probe: np.ndarray, references: list[tuple[str, bytes, str]]) -> list[dict[str, Any]]:
    try:
        with INFERENCE_LOCK:
            probe_embedding = extract_batch_embeddings([probe], ["Probe photo"])[0]
            matches: list[dict[str, Any]] = []
            for batch_start in range(0, len(references), REFERENCE_BATCH_SIZE):
                reference_batch = references[batch_start : batch_start + REFERENCE_BATCH_SIZE]
                images = [
                    decode_image(data, content_type, "Reference photo", MAX_REFERENCE_BYTES)
                    for _, data, content_type in reference_batch
                ]
                labels = [f"Reference photo {batch_start + index + 1}" for index in range(len(reference_batch))]
                embeddings = extract_batch_embeddings(images, labels)
                matches.extend(
                    {"studentId": student_id, "confidence": normalized_similarity(probe_embedding, embedding)}
                    for (student_id, _, _), embedding in zip(reference_batch, embeddings, strict=True)
                )
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    return sorted(matches, key=lambda match: match["confidence"], reverse=True)


@app.post("/match")
async def match_students(request: Request, authorization: str | None = Header(default=None)) -> dict[str, list[dict[str, Any]]]:
    require_service_token(authorization)
    content_length = request.headers.get("content-length")
    if content_length and content_length.isdigit() and int(content_length) > MAX_REQUEST_BYTES:
        raise HTTPException(status_code=413, detail="Request exceeds the 25 MB limit.")

    try:
        form = await request.form(max_files=MAX_REFERENCES + 1, max_fields=MAX_REFERENCES + 2)
    except Exception as error:
        raise HTTPException(status_code=400, detail="Expected multipart form data.") from error

    probe_upload = form.get("probe")
    references_value = form.get("references")
    if not isinstance(probe_upload, UploadFile) or not isinstance(references_value, str):
        raise HTTPException(status_code=422, detail="Provide a probe image and references JSON field.")

    if len(references_value) > MAX_REFERENCE_MANIFEST_CHARS:
        raise HTTPException(status_code=413, detail="Reference manifest exceeds the allowed size.")
    try:
        reference_manifest = json.loads(references_value)
    except json.JSONDecodeError as error:
        raise HTTPException(status_code=422, detail="References must be valid JSON.") from error
    if not isinstance(reference_manifest, list) or not reference_manifest or len(reference_manifest) > MAX_REFERENCES:
        raise HTTPException(status_code=422, detail="Provide between 1 and 100 reference photos.")

    probe_bytes = await probe_upload.read(MAX_PROBE_BYTES + 1)
    probe_image = decode_image(probe_bytes, probe_upload.content_type or "", "Probe photo", MAX_PROBE_BYTES)
    seen_students: set[str] = set()
    seen_fields: set[str] = set()
    total_reference_bytes = 0
    reference_images: list[tuple[str, bytes, str]] = []

    for item in reference_manifest:
        if not isinstance(item, dict):
            raise HTTPException(status_code=422, detail="Each reference must include studentId and field values.")
        student_id = item.get("studentId")
        field = item.get("field")
        if not isinstance(student_id, str) or not student_id or len(student_id) > 128:
            raise HTTPException(status_code=422, detail="A reference has an invalid studentId.")
        if not isinstance(field, str) or not FIELD_PATTERN.fullmatch(field):
            raise HTTPException(status_code=422, detail="A reference has an invalid form field.")
        if student_id in seen_students or field in seen_fields:
            raise HTTPException(status_code=422, detail="Reference student IDs and fields must be unique.")
        seen_students.add(student_id)
        seen_fields.add(field)
        upload = form.get(field)
        if not isinstance(upload, UploadFile):
            raise HTTPException(status_code=422, detail="A reference photo is missing from the request.")
        data = await upload.read(MAX_REFERENCE_BYTES + 1)
        total_reference_bytes += len(data)
        if len(data) > MAX_REFERENCE_BYTES or total_reference_bytes > MAX_REFERENCE_TOTAL_BYTES:
            raise HTTPException(status_code=413, detail="Reference photos exceed the allowed size limits.")
        if upload.content_type not in ALLOWED_CONTENT_TYPES:
            raise HTTPException(status_code=415, detail="Reference photo must be JPEG, PNG, or WebP.")
        reference_images.append((student_id, data, upload.content_type))

    matches = await run_in_threadpool(compare_images, probe_image, reference_images)
    return {"matches": matches}
