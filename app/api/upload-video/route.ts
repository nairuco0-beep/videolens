import { NextRequest, NextResponse } from 'next/server';
import { uploadVideoToGemini } from '@/lib/gemini';

// This route receives the video file and uploads it to Gemini Files API server-side
// By reading the body as a stream and buffering it ourselves, we bypass Next.js bodyParser limits.
// Vercel still has a 4.5MB infrastructure limit on the *incoming* request body for serverless.
// For files > 4.5MB, the client must use multipart chunked upload or Vercel Pro plan.

export const maxDuration = 120;
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
      return NextResponse.json({ error: 'GEMINI_API_KEY not configured' }, { status: 400 });
    }

    const formData = await request.formData();
    const file = formData.get('video') as File;

    if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 });

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    console.log(`[upload-video] Uploading ${file.name} (${(buffer.byteLength / 1024 / 1024).toFixed(2)}MB) to Gemini...`);
    const geminiFile = await uploadVideoToGemini(buffer, file.type || 'video/mp4', file.name);

    console.log(`[upload-video] Done. URI: ${geminiFile.uri}`);
    return NextResponse.json({
      fileUri: geminiFile.uri,
      mimeType: geminiFile.mimeType || file.type,
      fileName: file.name,
      fileSize: file.size,
    });

  } catch (error: any) {
    console.error('[upload-video] Error:', error);
    return NextResponse.json({ error: error.message || 'Upload failed' }, { status: 500 });
  }
}
