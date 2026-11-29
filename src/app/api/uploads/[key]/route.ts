import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/uploads/[key] — Serve an uploaded file from the D1 uploads table
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    if (!/^[\w.-]+$/.test(key)) {
      return NextResponse.json({ error: 'Invalid key' }, { status: 400 });
    }
    const row = await (db as any).$client
      .prepare('SELECT content_type, data FROM uploads WHERE key = ?')
      .bind(key)
      .first();
    if (!row) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    const headers = new Headers();
    headers.set('Content-Type', row.content_type || 'application/octet-stream');
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    const data = row.data instanceof ArrayBuffer ? row.data : new Uint8Array(row.data);
    return new NextResponse(data as unknown as BodyInit, { headers });
  } catch (error) {
    console.error('Serve upload error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
