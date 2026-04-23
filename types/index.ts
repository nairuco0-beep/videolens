// ============================================
// VideoLens - TikTok 爆款视频拆解平台 类型定义
// ============================================

export interface VideoInfo {
  id: string;
  fileName: string;
  fileSize: number;
  format: string;
  duration: number;
  width: number;
  height: number;
  uploadedAt: string;
  thumbnailUrl?: string;
  videoUrl: string;
}

export interface MarketingStrategy {
  structure: {
    label: string;
    flow: string[];
  };
  audience: {
    ageRange: string;
    gender: string;
    interests: string[];
    description: string;
  };
  sellingPoints: {
    points: string[];
    summary: string;
  };
  hook: {
    type: string;
    technique: string;
    description: string;
  };
  emotionCurve: {
    stages: { name: string; emoji: string }[];
    description: string;
  };
  cta: {
    type: string;
    effectiveness: number;
    description: string;
  };
}

export interface SceneShot {
  id: number;
  startTime: number;
  endTime: number;
  thumbnailUrl: string;
  shotType: string; // 特写/中景/远景/全景
  cameraMovement: string; // 推/拉/摇/移/固定
  description: string;
  psychologyHint: string;
  textOverlay?: string;
}

export interface AIPrompt {
  overallPrompt: string;
  styleDescription: string;
  scenePrompts: {
    sceneId: number;
    timeRange: string;
    prompt: string;
    negativePrompt?: string;
  }[];
}

export interface TranscriptSegment {
  id: number;
  startTime: number;
  endTime: number;
  text: string;
  type: 'hook' | 'pain_point' | 'solution' | 'product' | 'cta';
  typeLabel: string;
  emoji: string;
  color: string;
}

export interface VoiceScript {
  fullText: string;
  segments: TranscriptSegment[];
  adaptations: {
    title: string;
    description: string;
    variant: string;
  }[];
}

export interface CommentData {
  hotQuestions: { question: string; count: number }[];
  sentiment: { positive: number; neutral: number; negative: number };
  painPoints: string[];
  contentIdeas: string[];
  engagementScore: number;
}

export interface ScriptTemplate {
  id: string;
  title: string;
  category: string;
  tags: string[];
  structure: string;
  hookType: string;
  script: string;
  performance: {
    views: string;
    likes: string;
    shares: string;
  };
  createdAt: string;
  sourceVideo?: string;
}

export interface AccountMetric {
  date: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  followers: number;
  revenue: number;
}

export interface AnalysisResult {
  videoInfo: VideoInfo;
  strategy: MarketingStrategy;
  scenes: SceneShot[];
  prompts: AIPrompt;
  script: VoiceScript;
  comments?: CommentData;
}

export type TabType = 'strategy' | 'scenes' | 'prompts' | 'script' | 'comments';

export type GenerateEngine = 'minimax' | 'kling' | 'sora';
