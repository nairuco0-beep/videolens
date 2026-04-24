import { NextRequest, NextResponse } from 'next/server';
import { runFullAnalysis } from '@/lib/gemini';

export const maxDuration = 300;
export const dynamic = 'force-dynamic';

// Safe wrapper: run one analysis step, return error placeholder on failure
async function safeAnalyze(
  analyzeVideo: Function,
  fileUri: string,
  mime: string,
  type: string,
  label: string
): Promise<any> {
  try {
    console.log(`[analyze] ${label}...`);
    const result = await analyzeVideo(fileUri, mime, type);
    console.log(`[analyze] ${label} ✓`);
    return result;
  } catch (err: any) {
    const msg = String(err?.message || err || 'unknown error');
    console.error(`[analyze] ${label} FAILED:`, msg);
    return { _error: true, _errorMsg: msg };
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
      return NextResponse.json({
        error: 'Gemini API Key 未配置，请在 Vercel 环境变量中设置 GEMINI_API_KEY',
        needsApiKey: true,
      }, { status: 400 });
    }

    const contentType = request.headers.get('content-type') || '';

    // ── MODE A: JSON with pre-uploaded fileUri from Gemini Files API ──
    if (contentType.includes('application/json')) {
      const { fileUri, mimeType, fileName, fileSize } = await request.json();
      if (!fileUri) return NextResponse.json({ error: '缺少 fileUri 参数' }, { status: 400 });

      console.log(`[analyze] Sequential analysis via fileUri: ${fileUri}`);
      const { analyzeVideo } = await import('@/lib/gemini');
      const mime = mimeType || 'video/mp4';

      // Each step is independently fault-tolerant — one failure won't kill the whole request
      const strategy = await safeAnalyze(analyzeVideo, fileUri, mime, 'strategy', 'strategy');
      const scenes   = await safeAnalyze(analyzeVideo, fileUri, mime, 'scenes',   'scenes');
      const prompts  = await safeAnalyze(analyzeVideo, fileUri, mime, 'prompts',  'prompts');
      const script   = await safeAnalyze(analyzeVideo, fileUri, mime, 'script',   'script');

      // Count failures for partial-success reporting
      const failures = [strategy, scenes, prompts, script].filter((r) => r?._error).length;
      if (failures === 4) {
        // All steps failed — surface the last error
        const lastErr = [strategy, scenes, prompts, script].find((r) => r?._error);
        const msg = lastErr?._errorMsg || 'All analysis steps failed';
        const is503 = msg.includes('503') || msg.includes('overloaded') || msg.includes('UNAVAILABLE');
        const is429 = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
        const userMsg = is503
          ? 'Gemini 模型暂时过载，请稍等30秒后重新上传'
          : is429
          ? 'API 调用频率超限，请等待1分钟后重新上传'
          : `AI 分析失败：${msg.substring(0, 120)}`;
        return NextResponse.json({ error: userMsg, details: msg }, { status: 500 });
      }

      const id = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      return NextResponse.json({
        id, fileName, fileSize,
        partialFailures: failures > 0 ? failures : undefined,
        analysis: {
          strategy,
          scenes: Array.isArray(scenes?.scenes) ? scenes.scenes : (scenes?.scenes || scenes),
          prompts,
          script,
        },
        analyzedAt: new Date().toISOString(),
      });
    }

    // ── MODE B: Multipart form upload (≤4.5MB on Vercel) ──
    const formData = await request.formData();
    const file = formData.get('video') as File;

    if (!file || file.size === 0) {
      return NextResponse.json({ error: '没有找到视频文件' }, { status: 400 });
    }

    console.log(`[analyze] Direct upload: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)}MB)`);
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const analysis = await runFullAnalysis(buffer, file.type || 'video/mp4', file.name);

    const id = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    return NextResponse.json({ id, fileName: file.name, fileSize: file.size, analysis, analyzedAt: new Date().toISOString() });

  } catch (error: any) {
    console.error('[analyze] Error:', error);
    const msg = String(error?.message || '');
    const is503 = msg.includes('503') || msg.includes('overloaded') || msg.includes('UNAVAILABLE');
    const is429 = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
    const userMsg = is503
      ? 'Gemini 模型暂时过载，已重试3次仍失败，请稍等30秒后重新上传'
      : is429
      ? 'API 调用频率超限，请等待1分钟后重新上传'
      : `AI 分析失败：${msg.substring(0, 100)}`;
    return NextResponse.json({ error: userMsg, details: msg }, { status: 500 });
  }
}
