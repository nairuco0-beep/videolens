import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';

export const maxDuration = 120;
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: '未找到文件' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const blob = await put(file.name, bytes, {
      access: 'public',
      contentType: file.type,
    });

    return NextResponse.json({ url: blob.url, size: file.size, name: file.name });
  } catch (error: any) {
    console.error('[upload-blob] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
