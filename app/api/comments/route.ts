import { NextRequest, NextResponse } from 'next/server';
import { analyzeVideo } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    if (!process.env.ONEAPI_API_KEY) {
      return NextResponse.json({ error: '请先配置 ONEAPI_API_KEY' }, { status: 400 });
    }

    const { comments } = await request.json();
    if (!comments || !comments.trim()) {
      return NextResponse.json({ error: '请提供评论内容' }, { status: 400 });
    }

    // Text-only call — no video base64 needed for comments analysis
    const result = await analyzeVideo('', '', 'comments', comments);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Comment analysis error:', error);
    return NextResponse.json({ error: '分析失败', details: error?.message }, { status: 500 });
  }
}
