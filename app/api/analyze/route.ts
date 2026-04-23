import { NextRequest, NextResponse } from 'next/server';
import { runFullAnalysis } from '@/lib/gemini';

// Allow up to 5 minutes for video analysis
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    // Check API key
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
      return NextResponse.json({
        error: '请先配置 Gemini API Key',
        details: '在 .env.local 文件中设置 GEMINI_API_KEY',
        needsApiKey: true,
      }, { status: 400 });
    }

    const formData = await request.formData();
    const file = formData.get('video') as File;

    if (!file) {
      return NextResponse.json({ error: '没有找到视频文件' }, { status: 400 });
    }

    const id = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    // Read file into memory buffer (no filesystem needed for Vercel)
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Run AI analysis directly from buffer (may take 1-3 minutes)
    const analysis = await runFullAnalysis(buffer, file.type || 'video/mp4', file.name);

    return NextResponse.json({
      id,
      fileName: file.name,
      fileSize: file.size,
      analysis,
      analyzedAt: new Date().toISOString(),
    });

  } catch (error: any) {
    console.error('Analysis error:', error);
    return NextResponse.json({
      error: '分析失败',
      details: error?.message || '未知错误',
    }, { status: 500 });
  }
}
