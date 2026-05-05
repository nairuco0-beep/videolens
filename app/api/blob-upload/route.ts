import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * POST /api/blob-upload
 * Local version: Vercel Blob is not used. This endpoint is a no-op stub.
 * All uploads go directly to /api/analyze via multipart form.
 */
export async function POST() {
  return NextResponse.json(
    { error: 'Cloud blob upload is disabled in local mode. Use /api/analyze directly.' },
    { status: 400 },
  );
}
