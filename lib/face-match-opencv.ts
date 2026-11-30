import type { CV } from '@techstark/opencv-js'

type CvRuntime = CV & { FS: { createDataFile(parent: string, name: string, data: ArrayBufferView, canRead: boolean, canWrite: boolean, canOwn: boolean): unknown; unlink(path: string): void } }

type CvFaceDetector = { setInputSize(size: InstanceType<CvRuntime['Size']>): void; detect(image: InstanceType<CvRuntime['Mat']>, faces: InstanceType<CvRuntime['Mat']>): void; delete(): void }
type CvWithFaceDetector = CvRuntime & { FaceDetectorYN: new (model: string, config: string, inputSize: InstanceType<CvRuntime['Size']>, scoreThreshold: number, nmsThreshold: number, topK: number) => CvFaceDetector }

let runtimePromise: Promise<CvRuntime> | undefined
let detectorPromise: Promise<CvFaceDetector> | undefined

async function getRuntime(): Promise<CvRuntime> {
  runtimePromise ??= (async () => {
    const browser = window as unknown as Window & { cv?: PromiseLike<CvRuntime> }
    if (!browser.cv) {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script')
        script.src = '/opencv.js'
        script.async = true
        script.onload = () => resolve()
        script.onerror = () => reject(new Error('The local OpenCV runtime could not be loaded.'))
        document.head.append(script)
      })
    }
    const module = browser.cv
    if (!module) throw new Error('OpenCV could not be initialized in this browser.')
    const cv = await module
    if (!cv?.Mat || !(cv as CvWithFaceDetector).FaceDetectorYN) throw new Error('OpenCV could not be initialized in this browser.')
    return cv
  })()
  return runtimePromise
}

async function getFaceDetector(cv: CvRuntime) {
  detectorPromise ??= (async () => {
    const response = await fetch('/face_detection_yunet_2023mar.onnx', { cache: 'force-cache' })
    if (!response.ok) throw new Error('The OpenCV face detector model could not be loaded.')
    const model = new Uint8Array(await response.arrayBuffer())
    const modelPath = '/face_detection_yunet_2023mar.onnx'
    cv.FS.createDataFile('/', modelPath.slice(1), model, true, false, false)
    const detector = new (cv as CvWithFaceDetector).FaceDetectorYN(modelPath, '', new cv.Size(320, 320), 0.75, 0.3, 5000)
    return detector
  })()
  return detectorPromise
}

type FaceFeatures = { descriptors: InstanceType<CvRuntime['Mat']>; keypointCount: number }

function faceFeatures(cv: CvRuntime, detector: CvFaceDetector, source: HTMLCanvasElement | HTMLImageElement) {
  const image = cv.imread(source)
  const gray = new cv.Mat()
  const faces = new cv.Mat()
  const emptyMask = new cv.Mat()
  let face: InstanceType<CvRuntime['Mat']> | null = null
  const normalized = new cv.Mat()
  const orb = new cv.ORB(600)
  const keypoints = new cv.KeyPointVector()
  const descriptors = new cv.Mat()
  try {
    detector.setInputSize(new cv.Size(image.cols, image.rows))
    detector.detect(image, faces)
    if (faces.rows !== 1) {
      throw new Error(faces.rows === 0
        ? 'No clear face was detected. Try better lighting and look toward the camera.'
        : 'More than one face was detected. Scan one student at a time.')
    }
    const bounds = faces.data32F
    const x = Math.max(0, Math.floor(bounds[0]))
    const y = Math.max(0, Math.floor(bounds[1]))
    const width = Math.min(image.cols - x, Math.ceil(bounds[2]))
    const height = Math.min(image.rows - y, Math.ceil(bounds[3]))
    if (width < 24 || height < 24) throw new Error('The detected face is too small. Move closer to the camera.')
    face = image.roi(new cv.Rect(x, y, width, height))
    cv.cvtColor(face, gray, cv.COLOR_RGBA2GRAY)
    cv.equalizeHist(gray, normalized)
    const resized = new cv.Mat()
    try {
      cv.resize(normalized, resized, new cv.Size(160, 160))
      orb.detectAndCompute(resized, emptyMask, keypoints, descriptors)
    } finally {
      resized.delete()
    }
    if (descriptors.empty() || descriptors.rows < 8) {
      throw new Error('The face image is too unclear to compare. Try a brighter, front-facing photo.')
    }
    return { descriptors: descriptors.clone(), keypointCount: keypoints.size() } satisfies FaceFeatures
  } finally {
    image.delete()
    gray.delete()
    faces.delete()
    emptyMask.delete()
    face?.delete()
    normalized.delete()
    orb.delete()
    keypoints.delete()
    descriptors.delete()
  }
}

export type FaceCandidate = { studentId: string; name: string; similarity: number; photoUrl: string }

export async function compareAttendanceFace(
  cameraFrame: HTMLCanvasElement,
  students: Array<{ id: string; name: string; faceEnrolled: boolean }>,
  classSubjectId: string,
): Promise<FaceCandidate[]> {
  const cv = await getRuntime()
  const detector = await getFaceDetector(cv)
  const matcher = new cv.BFMatcher(cv.NORM_HAMMING, true)
  let current: FaceFeatures | undefined
  const candidates: FaceCandidate[] = []
  try {
    current = faceFeatures(cv, detector, cameraFrame)
    for (const student of students.filter((entry) => entry.faceEnrolled)) {
      const response = await fetch(`/api/erp/attendance/face-photos/${encodeURIComponent(student.id)}?classSubjectId=${encodeURIComponent(classSubjectId)}`, { cache: 'no-store' })
      if (!response.ok) continue
      const objectUrl = URL.createObjectURL(await response.blob())
      const image = new Image()
      image.crossOrigin = 'anonymous'
      try {
        image.src = objectUrl
        await image.decode()
        const reference = faceFeatures(cv, detector, image)
        const matches = new cv.DMatchVector()
        try {
          matcher.match(current.descriptors, reference.descriptors, matches)
          const reliableMatches = Array.from({ length: matches.size() }, (_, index) => matches.get(index).distance).filter((distance) => distance < 48).length
          const denominator = Math.max(1, Math.min(current.keypointCount, reference.keypointCount))
          const similarity = reliableMatches / denominator
          if (similarity >= 0.12) candidates.push({ studentId: student.id, name: student.name, similarity, photoUrl: `/api/erp/attendance/face-photos/${encodeURIComponent(student.id)}?classSubjectId=${encodeURIComponent(classSubjectId)}` })
        } finally {
          matches.delete()
          reference.descriptors.delete()
        }
      } catch {
        // A stale enrollment or unreadable reference photo is skipped; it cannot be used to mark attendance.
      } finally {
        URL.revokeObjectURL(objectUrl)
      }
    }
    return candidates.sort((left, right) => right.similarity - left.similarity).slice(0, 3)
  } finally {
    current?.descriptors.delete()
    matcher.delete()
    detector.delete()
    cv.FS.unlink('/face_detection_yunet_2023mar.onnx')
    detectorPromise = undefined
  }
}
