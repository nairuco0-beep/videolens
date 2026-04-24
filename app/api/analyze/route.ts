import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 300;
export const dynamic = 'force-dynamic';

// Safe wrapper: one step failure won't kill the entire request
async function safeAnalyze(
  fn: Function,
  videoBase64: string,
  mime: string,
  type: string,
  label: string,
): Promise<any> {
  try {
    console.log(`[analyze] ${label}…`);
    const result = await fn(videoBase64, mime, type);
    console.log(`[analyze] ${label} ✓`);
    return result;
  } catch (err: any) {
    const msg = String(err?.message || err || 'unknown error');
    console.error(`[analyze] ${label} FAILED:`, msg);
    return { _error: true, _errorMsg: msg };
  }
}

function buildErrorResponse(msg: string) {
  const is429 = msg.includes('429') || msg.includes('rate limit') || msg.includes('quota');
  const is503 = msg.includes('503') || msg.includes('overload') || msg.includes('unavailable');
  const userMsg = is429
    ? 'API 调用频率超限，请稍等片刻后重新上传'
    : is503
    ? 'AI 服务暂时繁忙，请稍等30秒后重新上传'
    : `AI 分析失败：${msg.substring(0, 120)}`;
  return NextResponse.json({ error: userMsg, details: msg }, { status: 500 });
}

export async function POST(request: NextRequest) {
  try {
    if (!process.env.ONEAPI_API_KEY) {
      return NextResponse.json(
        { error: 'OneAPI Key 未配置，请在环境变量中设置 ONEAPI_API_KEY', needsApiKey: true },
        { status: 400 },
      );
    }

    const contentType = request.headers.get('content-type') || '';

    // ── MODE 1: JSON body with Vercel Blob URL (preferred for Vercel deployment) ──
    if (contentType.includes('application/json')) {
      const body = await request.json();
      const { blobUrl, mimeType, fileName, fileSize, videoBase64 } = body;

      // Sub-mode A: Blob URL path (large files via Vercel Blob)
      if (blobUrl) {
        console.log(`[analyze] Blob URL mode: ${fileName} (${((fileSize || 0) / 1024 / 1024).toFixed(2)} MB)`);
        console.log(`[analyze] Blob URL: ${blobUrl}`);

        const { runFullAnalysisFromUrl } = await import('@/lib/gemini');
        const mime = mimeType || 'video/mp4';

        const analysis = await runFullAnalysisFromUrl(blobUrl, mime, fileName || 'video');
        const id = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        return NextResponse.json({
          id, fileName, fileSize,
          analysis,
          analyzedAt: new Date().toISOString(),
        });
      }

      // Sub-mode B: pre-encoded base64 (parallel steps for potential speed gain)
      if (videoBase64) {
        console.log(`[analyze] base64 mode: ${fileName}`);
        const { analyzeVideo } = await import('@/lib/gemini');
        const mime = mimeType || 'video/mp4';

        const [strategy, scenes, prompts, script] = await Promise.all([
          safeAnalyze(analyzeVideo, videoBase64, mime, 'strategy', 'strategy'),
          safeAnalyze(analyzeVideo, videoBase64, mime, 'scenes',   'scenes'),
          safeAnalyze(analyzeVideo, videoBase64, mime, 'prompts',  'prompts'),
          safeAnalyze(analyzeVideo, videoBase64, mime, 'script',   'script'),
        ]);

        const failures = [strategy, scenes, prompts, script].filter(r => r?._error).length;
        if (failures === 4) {
          const lastErr = [strategy, scenes, prompts, script].find(r => r?._error);
          return buildErrorResponse(lastErr?._errorMsg || 'All analysis steps failed');
        }

        const id = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        return NextResponse.json({
          id, fileName, fileSize,
          partialFailures: failures > 0 ? failures : undefined,
          analysis: {
            strategy,
            scenes: Array.isArray(scenes?.scenes) ? scenes.scenes : (scenes?.scenes ?? scenes),
            prompts,
            script,
          },
          analyzedAt: new Date().toISOString(),
        });
      }

      return NextResponse.json({ error: '缺少 blobUrl 或 videoBase64 参数' }, { status: 400 });
    }

    // ── MODE 2: Multipart form upload (local dev / small files ≤ 4.5MB) ──
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('video') as File;

      if (!file || file.size === 0) {
        return NextResponse.json({ error: '没有找到视频文件' }, { status: 400 });
      }

      console.log(`[analyze] Multipart upload: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`);
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const { runFullAnalysis } = await import('@/lib/gemini');
      const analysis = await runFullAnalysis(buffer, file.type || 'video/mp4', file.name);

      const id = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      return NextResponse.json({
        id, fileName: file.name, fileSize: file.size,
        analysis,
        analyzedAt: new Date().toISOString(),
      });
    }

    return NextResponse.json({ error: '不支持的 Content-Type' }, { status: 415 });

  } catch (error: any) {
    console.error('[analyze] Unhandled error:', error);
    return buildErrorResponse(String(error?.message || ''));
  }
}
