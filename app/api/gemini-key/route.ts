import { NextResponse } from 'next/server';

/**
 * GET /api/gemini-key
 * Health-check endpoint: confirms the AI gateway is configured.
 * Local version: always returns blobSupported: false so the client
 * uses the multipart form upload path (no cloud storage needed).
 */
export async function GET() {
  const configured = !!process.env.ONEAPI_API_KEY;

  if (!configured) {
    return NextResponse.json({ error: 'ONEAPI_API_KEY not configured' }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    gateway: process.env.ONEAPI_BASE_URL || 'https://oneapi.itniotech.cn',
    blobSupported: false, // local version: always use multipart upload
  });
}
