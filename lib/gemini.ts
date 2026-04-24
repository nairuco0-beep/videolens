import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

// @google/genai SDK only supports gemini-2.0+ models
// Try flash-lite first (less prone to overloading), fall back to regular flash
const MODELS_TO_TRY = ['gemini-2.0-flash-lite', 'gemini-2.0-flash'];
const MODEL = MODELS_TO_TRY[0];

// Sleep helper
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

// Wait for file to be processed by Gemini
async function waitForFileActive(fileName: string): Promise<any> {
  let file = await ai.files.get({ name: fileName });
  while (file.state === 'PROCESSING') {
    await sleep(2000);
    file = await ai.files.get({ name: fileName });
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

// Run a specific analysis on an uploaded video — with retry on 503/overloaded errors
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

  // prompts type gets one extra retry since it often hits 503 on first attempt
  const maxAttempts = analysisType === 'prompts' ? 3 : 2;

  let lastError: any;
  for (const model of MODELS_TO_TRY) {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const response = await ai.models.generateContent({ model, contents });
        return parseGeminiJson(response.text || '');
      } catch (err: any) {
        lastError = err;
        const msg = String(err?.message || '');
        const is503 = msg.includes('503') || msg.includes('overloaded') || msg.includes('UNAVAILABLE');
        const is429 = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
        const is404 = msg.includes('404') || msg.includes('not found') || msg.includes('NOT_FOUND');

        if (is404) {
          console.warn(`[gemini] ${model} returned 404, trying next model...`);
          break; // try next model immediately
        }
        if (is503 && attempt < maxAttempts - 1) {
          const wait = (attempt + 1) * 8000; // 8s, 16s
          console.warn(`[gemini] ${model} overloaded, retrying in ${wait / 1000}s...`);
          await sleep(wait);
          continue;
        }
        if (is429 && attempt < maxAttempts - 1) {
          const wait = 30000;
          console.warn(`[gemini] ${model} rate limited, retrying in ${wait / 1000}s...`);
          await sleep(wait);
          continue;
        }
        // Other errors or exhausted retries → try next model
        console.warn(`[gemini] ${model} failed (${msg.substring(0, 60)}), trying next model...`);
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
