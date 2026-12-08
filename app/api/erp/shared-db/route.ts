import { NextResponse } from 'next/server'
import { ensureSchemaReady, pglite, pool } from '@/lib/db'

async function queryDb(sql: string, params: unknown[] = []) {
  if (pool) {
    return pool.query(sql, params)
  }
  await ensureSchemaReady()
  await pglite!.waitReady
  return pglite!.query(sql, params)
}

async function ensureSharedTable() {
  await queryDb(`
    CREATE TABLE IF NOT EXISTS shared_dashboard_records (
      id text PRIMARY KEY NOT NULL,
      record_type text NOT NULL,
      role_scope text NOT NULL,
      payload jsonb NOT NULL,
      updated_at timestamp NOT NULL DEFAULT now()
    );
  `)
}

export async function GET(request: Request) {
  try {
    await ensureSharedTable()
    const { searchParams } = new URL(request.url)
    const recordType = searchParams.get('type')
    const result = recordType
      ? await queryDb(
          'SELECT id, record_type, role_scope, payload, updated_at FROM shared_dashboard_records WHERE record_type = $1 ORDER BY updated_at DESC',
          [recordType],
        )
      : await queryDb(
          'SELECT id, record_type, role_scope, payload, updated_at FROM shared_dashboard_records ORDER BY updated_at DESC',
        )
    return NextResponse.json({ records: result.rows })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to read shared database.' },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  try {
    await ensureSharedTable()
    const body = (await request.json()) as {
      id?: string
      recordType?: string
      roleScope?: 'student' | 'faculty' | 'class_teacher' | 'hod' | 'all'
      payload?: Record<string, unknown>
    }
    if (!body.recordType || !body.payload) {
      return NextResponse.json({ error: 'recordType and payload are required.' }, { status: 400 })
    }
    const id = body.id ?? `${body.recordType}-${Date.now()}`
    const roleScope = body.roleScope ?? 'all'
    await queryDb(
      `INSERT INTO shared_dashboard_records (id, record_type, role_scope, payload, updated_at)
       VALUES ($1, $2, $3, $4::jsonb, now())
       ON CONFLICT (id) DO UPDATE SET
         record_type = EXCLUDED.record_type,
         role_scope = EXCLUDED.role_scope,
         payload = EXCLUDED.payload,
         updated_at = now()`,
      [id, body.recordType, roleScope, JSON.stringify(body.payload)],
    )
    return NextResponse.json({ ok: true, id })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to write to shared database.' },
      { status: 500 },
    )
  }
}
