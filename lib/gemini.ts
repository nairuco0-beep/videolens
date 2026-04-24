import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

// Use only flash-lite to keep things fast; fall back to flash only if 404
const MODELS_TO_TRY = ['gemini-2.0-flash-lite', 'gemini-2.0-flash'];

// Sleep helper
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

// Promise-race timeout helper — rejects if ms elapsed
function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms / 1000}s`)), ms);
    promise.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); },
    );
  });
}

// Wait for file to be processed by Gemini (max 60s)
async function waitForFileActive(fileName: string): Promise<any> {
  let file = await ai.files.get({ name: fileName });
  let polls = 0;
  while (file.state === 'PROCESSING' && polls < 20) {
    await sleep(3000);
    file = await ai.files.get({ name: fileName });
    polls++;
  }
  if (file.state !== 'ACTIVE') {
    throw new Error(`File ${fileName} failed processing: ${file.state}`);
  }
  return file;
}

// Upload video to Gemini and wait for processing
export async function uploadVideoToGemini(videoBuffer: Buffer, mimeType: string, displayName: string) {
  const file = await ai.files.upload({
    file: new Blob([new Uint8Array(videoBuffer)], { type: mimeType }),
    config: { displayName, mimeType },
  });
  if (!file.name) throw new Error('File upload returned no name');
  const activeFile = await waitForFileActive(file.name);
  return activeFile;
}

// Structured prompts for each analysis type
const PROMPTS = {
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

// Parse JSON from Gemini response (handles markdown code blocks)
function parseGeminiJson(text: string): any {
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
  const jsonStr = (jsonMatch[1] || text).trim();
  try {
    return JSON.parse(jsonStr);
  } catch {
    // Try to find a JSON object or array in the text
    const objMatch = text.match(/\{[\s\S]*\}/) || text.match(/\[[\s\S]*\]/);
    if (objMatch) {
      try { return JSON.parse(objMatch[0]); } catch {}
    }
    return { rawText: text, parseError: true };
  }
}

// Per-call timeout for Gemini generateContent (25 seconds)
const GENERATE_TIMEOUT_MS = 25_000;

// Run a specific analysis on an uploaded video — with retry & timeout
export async function analyzeVideo(
  fileUri: string,
  fileMimeType: string,
  analysisType: keyof typeof PROMPTS,
  extraText?: string
) {
  const contents: any[] = [
    {
      role: 'user',
      parts: [
        { fileData: { fileUri, mimeType: fileMimeType } },
        { text: extraText ? `${PROMPTS[analysisType]}\n\n评论内容：\n${extraText}` : PROMPTS[analysisType] },
      ],
    },
  ];

  // Comments don't need the video file
  if (analysisType === 'comments') {
    contents[0].parts = [
      { text: extraText ? `${PROMPTS[analysisType]}\n\n评论内容：\n${extraText}` : PROMPTS[analysisType] },
    ];
  }

  let lastError: any;
  for (const model of MODELS_TO_TRY) {
    // Only 2 attempts per model — keep total time short
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        console.log(`[gemini] ${analysisType} → ${model} attempt ${attempt + 1}`);
        const response = await withTimeout(
          ai.models.generateContent({ model, contents }),
          GENERATE_TIMEOUT_MS,
          `${analysisType}/${model}`
        );
        return parseGeminiJson(response.text || '');
      } catch (err: any) {
        lastError = err;
        const msg = String(err?.message || '');
        const is503 = msg.includes('503') || msg.includes('overloaded') || msg.includes('UNAVAILABLE');
        const is429 = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
        const is404 = msg.includes('404') || msg.includes('not found') || msg.includes('NOT_FOUND');
        const isTimeout = msg.includes('timed out');

        if (is404) {
          console.warn(`[gemini] ${model} 404, trying next model`);
          break;
        }
        if (isTimeout) {
          console.warn(`[gemini] ${model} timed out, trying next model`);
          break; // don't retry same model on timeout, try next
        }
        if (is503 && attempt === 0) {
          console.warn(`[gemini] ${model} overloaded, quick retry in 3s`);
          await sleep(3000);
          continue;
        }
        if (is429 && attempt === 0) {
          console.warn(`[gemini] ${model} rate limited, retry in 5s`);
          await sleep(5000);
          continue;
        }
        console.warn(`[gemini] ${model} failed: ${msg.substring(0, 80)}, trying next model`);
        break;
      }
    }
  }
  throw lastError;
}


// Run full analysis pipeline (sequential to manage quota)
export async function runFullAnalysis(videoBuffer: Buffer, mimeType: string, fileName: string) {
  const file = await uploadVideoToGemini(videoBuffer, mimeType, fileName);
  const uri = file.uri!;
  const mime = file.mimeType || mimeType;

  console.log('[gemini] Running strategy analysis...');
  const strategy = await analyzeVideo(uri, mime, 'strategy');

  console.log('[gemini] Running scenes analysis...');
  const scenes = await analyzeVideo(uri, mime, 'scenes');

  console.log('[gemini] Running prompts analysis...');
  const prompts = await analyzeVideo(uri, mime, 'prompts');

  console.log('[gemini] Running script analysis...');
  const script = await analyzeVideo(uri, mime, 'script');

  return {
    strategy,
    scenes: Array.isArray(scenes.scenes) ? scenes.scenes : (scenes.scenes || scenes),
    prompts,
    script,
    videoInfo: { fileName, geminiFileUri: uri, geminiFileMimeType: mime },
  };
}

export { PROMPTS };
