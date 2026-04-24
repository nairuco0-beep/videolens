import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    if (!process.env.ONEAPI_API_KEY) {
      return NextResponse.json({ error: 'ONEAPI_API_KEY not configured' }, { status: 400 });
    }

    const formData = await request.formData();
    const file = formData.get('video') as File;

    if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 });

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const videoBase64 = buffer.toString('base64');

    console.log(`[upload-video] Received ${file.name} (${(buffer.byteLength / 1024 / 1024).toFixed(2)}MB), converted to base64`);

    // Return base64 so the analyze route can use it directly
    return NextResponse.json({
      videoBase64,
      mimeType: file.type || 'video/mp4',
      fileName: file.name,
      fileSize: file.size,
    });

  } catch (error: any) {
    console.error('[upload-video] Error:', error);
    return NextResponse.json({ error: error.message || 'Upload failed' }, { status: 500 });
  }
}
