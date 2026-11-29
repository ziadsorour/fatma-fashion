import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';

// GET /api/uploads/[key] — Serve an uploaded file from R2
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    if (!/^[\w.-]+$/.test(key)) {
      return NextResponse.json({ error: 'Invalid key' }, { status: 400 });
    }
    const { env } = getCloudflareContext();
    const bucket = (env as unknown as { UPLOADS: R2Bucket }).UPLOADS;
    const object = await bucket.get(key);
    if (!object) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    const headers = new Headers();
    headers.set('Content-Type', object.httpMetadata?.contentType || 'application/octet-stream');
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    return new NextResponse(object.body as unknown as BodyInit, { headers });
  } catch (error) {
    console.error('Serve upload error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
