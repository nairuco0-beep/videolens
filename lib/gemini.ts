/**
 * lib/gemini.ts  (Skyline OneAPI — OpenAI-compatible gateway)
 * Base URL : https://oneapi.itniotech.cn
 * Model    : gemini-2.0-flash  (vision-capable, fast, stable)
 */

const ONEAPI_BASE = (process.env.ONEAPI_BASE_URL || 'https://oneapi.itniotech.cn').replace(/\/$/, '');
const ONEAPI_KEY  = process.env.ONEAPI_API_KEY || '';
const MODEL       = process.env.ONEAPI_MODEL   || 'gemini-2.0-flash';

// ── helpers ───────────────────────────────────────────────────────────────────

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms / 1000}s`)), ms);
    promise.then(
      v => { clearTimeout(timer); resolve(v); },
      e => { clearTimeout(timer); reject(e); },
    );
  });
}

// Parse JSON from model response (handles markdown code-fences)
function parseGeminiJson(text: string): any {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const jsonStr = (fenced ? fenced[1] : text).trim();
  try {
    return JSON.parse(jsonStr);
  } catch {
    const objMatch = text.match(/\{[\s\S]*\}/) || text.match(/\[[\s\S]*\]/);
    if (objMatch) {
      try { return JSON.parse(objMatch[0]); } catch {}
    }
    return { rawText: text, parseError: true };
  }
}

// ── prompts ───────────────────────────────────────────────────────────────────

export const PROMPTS = {
  strategy: `你是一位顶级短视频营销专家。请分析这个视频的营销策略，返回严格的JSON格式（不要包含markdown代码块标记）：
{
  "structure": {
    "flow": ["阶段1", "阶段2", ...],
    "description": "视频结构描述"
  },
  "audience": {
    "description": "目标受众描述",
    "ageRange": "年龄段",
    "interests": ["兴趣1", "兴趣2"]
  },
  "sellingPoints": {
    "points": ["卖点1", "卖点2", "卖点3"],
    "description": "核心卖点分析"
  },
  "hook": {
    "description": "前三秒钩子分析",
    "technique": "使用的技巧"
  },
  "emotionCurve": {
    "stages": [
      {"name": "阶段名", "emoji": "对应表情", "description": "描述"}
    ]
  },
  "cta": {
    "description": "行动号召分析",
    "effectiveness": 85,
    "technique": "CTA技巧"
  }
}`,

  scenes: `你是一位专业的视频分镜分析师。请逐镜头拆解这个视频，返回严格的JSON格式（不要包含markdown代码块标记）：
{
  "scenes": [
    {
      "id": 1,
      "startTime": 0,
      "endTime": 3,
      "shotType": "特写/中景/远景/全景",
      "cameraMovement": "固定/缓推/平移/跟拍/快速切换",
      "description": "镜头内容描述",
      "psychologyHint": "心理暗示分析",
      "textOverlay": "画面上的文字(如果有)"
    }
  ]
}
请识别视频中的每一个明显镜头切换。`,

  prompts: `You are an AI video generation expert. Analyze this video and generate prompts for AI video tools (Sora, Kling, MiniMax). Return strict JSON only, no markdown code blocks:
{
  "overallPrompt": "English prompt describing video style, color tone, composition, camera movement, pacing, lighting",
  "scenePrompts": [
    {
      "sceneId": 1,
      "timeRange": "0:00-0:05",
      "prompt": "English prompt for this scene with visual details, lighting, camera movement"
    }
  ]
}
Prompts MUST be in English. Be concise but descriptive. Identify 3-6 key scenes maximum.`,

  script: `你是一位专业的视频脚本分析师。请转录这个视频中的所有语音内容，并进行结构化分段。返回严格的JSON格式（不要包含markdown代码块标记）：
{
  "fullText": "完整的语音转录文本",
  "segments": [
    {
      "id": 1,
      "startTime": 0,
      "endTime": 5,
      "text": "这段的文本",
      "typeLabel": "开头钩子/痛点共鸣/产品介绍/效果展示/行动号召",
      "emoji": "🎣/😫/💡/✨/⚡",
      "color": "#f43f5e/#f59e0b/#7c5cfc/#10b981/#3b82f6"
    }
  ],
  "adaptations": [
    {
      "title": "改编建议标题",
      "description": "改编思路描述",
      "variant": "general 或 ecovox"
    }
  ]
}
如果视频没有语音，请基于画面内容推断可能的脚本文案。
至少提供一条 variant 为 "ecovox" 的改编建议，针对ecovox随身WiFi产品。`,

  comments: `你是一位社交媒体数据分析师。请分析以下来自TikTok视频评论区的评论内容，返回严格的JSON格式（不要包含markdown代码块标记）：
{
  "engagementScore": 82,
  "hotQuestions": [
    {"question": "提问关键词", "count": 45}
  ],
  "sentiment": {
    "positive": 60,
    "neutral": 25,
    "negative": 15
  },
  "painPoints": ["痛点1", "痛点2"],
  "contentIdeas": ["下一条视频选题建议1", "建议2"]
}`,
};

// ── core API call ─────────────────────────────────────────────────────────────

const CALL_TIMEOUT_MS = 60_000; // 60s per analysis step

async function callOneAPI(
  messages: { role: string; content: any }[],
  retries = 2,
): Promise<string> {
  let lastErr: any;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      if (attempt > 0) {
        const delay = attempt === 1 ? 4000 : 8000;
        console.log(`[oneapi] retry ${attempt} in ${delay / 1000}s…`);
        await sleep(delay);
      }

      const res = await withTimeout(
        fetch(`${ONEAPI_BASE}/v1/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${ONEAPI_KEY}`,
          },
          body: JSON.stringify({
            model: MODEL,
            messages,
            max_tokens: 4096,
            temperature: 0.3,
          }),
        }),
        CALL_TIMEOUT_MS,
        'callOneAPI',
      );

      if (!res.ok) {
        const body = await res.text();
        const err = new Error(`HTTP ${res.status}: ${body.substring(0, 200)}`);
        (err as any).status = res.status;
        throw err;
      }

      const data = await res.json();
      return data.choices?.[0]?.message?.content ?? '';
    } catch (err: any) {
      lastErr = err;
      const status = err?.status ?? 0;
      const msg = String(err?.message || '');
      if (status === 401 || status === 403 || status === 404) break;
      if (attempt >= retries) break;
      console.warn(`[oneapi] attempt ${attempt + 1} failed: ${msg.substring(0, 80)}`);
    }
  }
  throw lastErr;
}

// ── public interface ──────────────────────────────────────────────────────────

/**
 * Run a single analysis step.
 * @param videoBase64  Base64-encoded video bytes (empty string for 'comments' type)
 * @param mimeType     e.g. 'video/mp4'
 * @param analysisType One of the PROMPTS keys
 * @param extraText    Optional extra text appended to the prompt
 */
export async function analyzeVideo(
  videoBase64: string,
  mimeType: string,
  analysisType: keyof typeof PROMPTS,
  extraText?: string,
) {
  const promptText = extraText
    ? `${PROMPTS[analysisType]}\n\n评论内容：\n${extraText}`
    : PROMPTS[analysisType];

  let messages: { role: string; content: any }[];

  if (analysisType === 'comments' || !videoBase64) {
    messages = [{ role: 'user', content: promptText }];
  } else {
    messages = [
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: { url: `data:${mimeType};base64,${videoBase64}` },
          },
          { type: 'text', text: promptText },
        ],
      },
    ];
  }

  console.log(`[oneapi] ${analysisType} → ${MODEL}`);
  const text = await callOneAPI(messages);
  return parseGeminiJson(text);
}

/**
 * Run full analysis from a raw video Buffer (local / small-file path).
 */
export async function runFullAnalysis(videoBuffer: Buffer, mimeType: string, fileName: string) {
  const videoBase64 = videoBuffer.toString('base64');
  return _runAllSteps(videoBase64, mimeType, fileName);
}

/**
 * Run full analysis from a public URL (Vercel Blob path).
 * Downloads the video server-side, converts to base64, then runs all steps.
 */
export async function runFullAnalysisFromUrl(url: string, mimeType: string, fileName: string) {
  console.log(`[oneapi] Fetching video from URL: ${url}`);

  const videoRes = await withTimeout(
    fetch(url),
    120_000, // 2-min download timeout for large files
    'fetchVideoFromUrl',
  );

  if (!videoRes.ok) {
    throw new Error(`Failed to download video from Blob: HTTP ${videoRes.status}`);
  }

  const arrayBuffer = await videoRes.arrayBuffer();
  const videoBuffer = Buffer.from(arrayBuffer);
  const sizeMB = (videoBuffer.byteLength / 1024 / 1024).toFixed(2);
  console.log(`[oneapi] Video downloaded: ${sizeMB} MB, converting to base64…`);

  const videoBase64 = videoBuffer.toString('base64');
  console.log(`[oneapi] base64 ready (${(videoBase64.length / 1024 / 1024).toFixed(2)} MB encoded), starting analysis…`);

  return _runAllSteps(videoBase64, mimeType, fileName);
}

/** Internal: run all 4 analysis steps sequentially */
async function _runAllSteps(videoBase64: string, mimeType: string, fileName: string) {
  console.log('[oneapi] Running strategy analysis…');
  const strategy = await analyzeVideo(videoBase64, mimeType, 'strategy');

  console.log('[oneapi] Running scenes analysis…');
  const scenes = await analyzeVideo(videoBase64, mimeType, 'scenes');

  console.log('[oneapi] Running prompts analysis…');
  const prompts = await analyzeVideo(videoBase64, mimeType, 'prompts');

  console.log('[oneapi] Running script analysis…');
  const script = await analyzeVideo(videoBase64, mimeType, 'script');

  return {
    strategy,
    scenes: Array.isArray(scenes.scenes) ? scenes.scenes : (scenes.scenes ?? scenes),
    prompts,
    script,
    videoInfo: { fileName, model: MODEL },
  };
}
