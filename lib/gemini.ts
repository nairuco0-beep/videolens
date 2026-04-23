import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const MODEL = 'gemini-2.0-flash';

// Wait for file to be processed by Gemini
async function waitForFileActive(fileName: string): Promise<any> {
  let file = await ai.files.get({ name: fileName });
  while (file.state === 'PROCESSING') {
    await new Promise(r => setTimeout(r, 2000));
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
    config: {
      displayName,
      mimeType,
    },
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

  prompts: `你是一位AI视频生成专家。基于这个视频的视觉风格和内容，生成可直接用于Sora或Kling等AI视频生成工具的提示词。返回严格的JSON格式（不要包含markdown代码块标记）：
{
  "overallPrompt": "完整的英文视频风格提示词，包含画面风格、色调、构图、节奏等",
  "scenePrompts": [
    {
      "sceneId": 1,
      "timeRange": "0:00-0:03",
      "prompt": "这个镜头的英文AI生成提示词"
    }
  ]
}
提示词必须用英文，要详细描述视觉元素、光线、色彩、运镜等细节。`,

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

// Run a specific analysis on an uploaded video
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

  // For comments analysis, we don't need the video
  if (analysisType === 'comments') {
    contents[0].parts = [
      { text: extraText ? `${PROMPTS[analysisType]}\n\n评论内容：\n${extraText}` : PROMPTS[analysisType] },
    ];
  }

  const response = await ai.models.generateContent({
    model: MODEL,
    contents,
  });

  const text = response.text || '';
  
  // Parse JSON from response (handle markdown code blocks)
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
  const jsonStr = (jsonMatch[1] || text).trim();
  
  try {
    return JSON.parse(jsonStr);
  } catch {
    // If JSON parsing fails, return the raw text wrapped
    return { rawText: text, parseError: true };
  }
}

// Run full analysis pipeline
export async function runFullAnalysis(videoBuffer: Buffer, mimeType: string, fileName: string) {
  // 1. Upload to Gemini
  const file = await uploadVideoToGemini(videoBuffer, mimeType, fileName);
  
  // 2. Run all analyses in parallel
  const [strategy, scenes, prompts, script] = await Promise.all([
    analyzeVideo(file.uri, file.mimeType, 'strategy'),
    analyzeVideo(file.uri, file.mimeType, 'scenes'),
    analyzeVideo(file.uri, file.mimeType, 'prompts'),
    analyzeVideo(file.uri, file.mimeType, 'script'),
  ]);

  return {
    strategy,
    scenes: scenes.scenes || scenes,
    prompts,
    script,
    videoInfo: {
      fileName,
      geminiFileUri: file.uri,
      geminiFileMimeType: file.mimeType,
    },
  };
}

export { PROMPTS };
