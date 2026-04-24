import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * POST /api/blob-upload
 * Vercel Blob Multipart Upload handler.
 * The client calls this endpoint during the upload process to get tokens / finalize chunks.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        // Validate file type — only video files allowed
        const ext = pathname.split('.').pop()?.toLowerCase() ?? '';
        const allowedExts = ['mp4', 'mov', 'webm', 'avi', 'mkv'];
        if (!allowedExts.includes(ext)) {
          throw new Error(`不支持的文件类型: .${ext}`);
        }
        return {
          allowedContentTypes: ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-msvideo', 'video/x-matroska'],
          maximumSizeInBytes: 500 * 1024 * 1024, // 500 MB
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async ({ blob }) => {
        // Optional: log completed uploads for debugging
        console.log('[blob-upload] Upload completed:', blob.url);
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error: any) {
    console.error('[blob-upload] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
