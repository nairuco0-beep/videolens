import { NextResponse } from 'next/server';

/**
 * GET /api/gemini-key
 * Health-check endpoint: confirms the AI gateway and storage are configured.
 * Returns `blobSupported: true` when Vercel Blob is available,
 * so the client knows whether to use Blob direct-upload or multipart fallback.
 */
export async function GET() {
  const configured = !!process.env.ONEAPI_API_KEY;

  if (!configured) {
    return NextResponse.json({ error: 'ONEAPI_API_KEY not configured' }, { status: 400 });
  }

  const blobSupported = !!process.env.BLOB_READ_WRITE_TOKEN;

  return NextResponse.json({
    ok: true,
    gateway: process.env.ONEAPI_BASE_URL || 'https://oneapi.itniotech.cn',
    blobSupported,
  });
}
