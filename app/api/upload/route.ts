import { NextRequest, NextResponse } from 'next/server';

// This route is kept for compatibility but redirects to /api/analyze
// On Vercel, we don't save files locally — everything goes through Gemini
export async function POST(request: NextRequest) {
  return NextResponse.json({
    error: '请使用视频分析功能上传视频',
    redirect: '/api/analyze',
  }, { status: 400 });
}
