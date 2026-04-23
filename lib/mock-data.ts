// ============================================
// VideoLens - 模拟数据（用于 UI 开发和演示）
// ============================================

import { AnalysisResult, ScriptTemplate, AccountMetric, CommentData } from '@/types';

export const mockAnalysis: AnalysisResult = {
  videoInfo: {
    id: 'demo-001',
    fileName: 'skincare_ad_viral.mp4',
    fileSize: 6.35 * 1024 * 1024,
    format: 'MP4',
    duration: 25,
    width: 1080,
    height: 1920,
    uploadedAt: new Date().toISOString(),
    videoUrl: '',
  },
  strategy: {
    structure: {
      label: '经典四段式',
      flow: ['痛点引入', '解决方案展示', '产品演示', '行动号召'],
    },
    audience: {
      ageRange: '25-40岁',
      gender: '女性为主',
      interests: ['护肤', '美妆', '健康生活'],
      description: '25-40岁关注护肤的年轻女性',
    },
    sellingPoints: {
      points: ['天然成分', '快速见效', '性价比高'],
      summary: '主打天然植物成分和快速见效的护肤体验',
    },
    hook: {
      type: '悬念式',
      technique: '疑问开场',
      description: '前三秒使用悬念式开场制造好奇',
    },
    emotionCurve: {
      stages: [
        { name: '好奇', emoji: '🤔' },
        { name: '共鸣', emoji: '😢' },
        { name: '期待', emoji: '✨' },
        { name: '信任', emoji: '🤝' },
        { name: '紧迫', emoji: '🔥' },
      ],
      description: '好奇 → 共鸣 → 期待 → 信任 → 紧迫',
    },
    cta: {
      type: '限时优惠',
      effectiveness: 85,
      description: '限时优惠活动，引导立即购买',
    },
  },
  scenes: [
    {
      id: 1,
      startTime: 0,
      endTime: 3,
      thumbnailUrl: '',
      shotType: '特写',
      cameraMovement: '固定',
      description: '人物面部特写，展示皮肤问题，文字叠加"Sensitive?"',
      psychologyHint: '引发共鸣，让有相同问题的观众产生代入感',
      textOverlay: 'Sensitive?',
    },
    {
      id: 2,
      startTime: 3,
      endTime: 8,
      thumbnailUrl: '',
      shotType: '中景',
      cameraMovement: '缓推',
      description: '展示皮肤泛红、干燥等问题的近距离画面',
      psychologyHint: '放大痛点，加深观众对问题的感知',
    },
    {
      id: 3,
      startTime: 8,
      endTime: 15,
      thumbnailUrl: '',
      shotType: '中景',
      cameraMovement: '平移',
      description: '产品出现，展示质地和成分信息',
      psychologyHint: '提供解决方案，建立产品与问题的关联',
      textOverlay: 'SPF 50+ PA++',
    },
    {
      id: 4,
      startTime: 15,
      endTime: 20,
      thumbnailUrl: '',
      shotType: '特写',
      cameraMovement: '固定',
      description: '产品使用前后对比，展示效果',
      psychologyHint: '视觉证据增强信任感',
    },
    {
      id: 5,
      startTime: 20,
      endTime: 25,
      thumbnailUrl: '',
      shotType: '中景',
      cameraMovement: '固定',
      description: '结束画面，展示购买信息和限时优惠',
      psychologyHint: '制造紧迫感，促进立即行动',
      textOverlay: 'Link in bio 🔗',
    },
  ],
  prompts: {
    overallPrompt:
      'A vertical short video advertisement for a skincare sunscreen product. The video follows a problem-solution narrative structure. Shot in a bright, minimalist indoor setting with soft natural lighting. The subject is a young woman in her late 20s with fair skin. The video transitions from showing skin sensitivity issues to demonstrating the product application, ending with a call-to-action. Style: clean, modern beauty content with warm color grading. Aspect ratio 9:16.',
    styleDescription:
      '明亮简约的室内场景，柔和自然光线，温暖色调，现代美妆风格',
    scenePrompts: [
      {
        sceneId: 1,
        timeRange: '0:00-0:03',
        prompt:
          'Close-up shot of a young woman touching her face with a concerned expression, looking at camera. Indoor setting with soft natural light from a window. Text overlay reads "Sensitive?" in bold white font. Warm color grading, shallow depth of field. 9:16 vertical format.',
      },
      {
        sceneId: 2,
        timeRange: '0:03-0:08',
        prompt:
          'Medium close-up slowly pushing in on the woman\'s face showing visible skin redness and dryness. Soft focus background, natural lighting. The expression shifts from concern to frustration. Cinematic beauty lighting style.',
      },
      {
        sceneId: 3,
        timeRange: '0:08-0:15',
        prompt:
          'Product reveal shot - a hand elegantly holding a sunscreen tube against a clean white background. Camera pans to show the product label with SPF 50+ PA++ text. Smooth, commercial-grade product photography style with soft shadows.',
      },
      {
        sceneId: 4,
        timeRange: '0:15-0:20',
        prompt:
          'Split-screen before/after comparison. Left side shows irritated skin, right side shows smooth, glowing skin after product application. Clean transition effect. Professional beauty product demonstration style.',
      },
      {
        sceneId: 5,
        timeRange: '0:20-0:25',
        prompt:
          'Final shot - the woman smiling confidently, holding the product. Text overlay "Link in bio" with a subtle sparkle animation. Warm, inviting atmosphere. Call-to-action end screen style.',
      },
    ],
  },
  script: {
    fullText:
      'Is your skin easily irritated by the sun? This plant-powered formula with broad spectrum SPF 50 plus and PA++ shields your skin while calming redness and dryness. Lightweight, non-greasy, and enriched with green bean and oat extracts. Click the link below to get yours today!',
    segments: [
      {
        id: 1,
        startTime: 0,
        endTime: 5,
        text: 'Is your skin easily irritated by the sun?',
        type: 'hook',
        typeLabel: '开头钩子',
        emoji: '🎣',
        color: '#f43f5e',
      },
      {
        id: 2,
        startTime: 5,
        endTime: 10,
        text: 'This plant-powered formula with broad spectrum protection...',
        type: 'pain_point',
        typeLabel: '痛点共鸣',
        emoji: '😫',
        color: '#f59e0b',
      },
      {
        id: 3,
        startTime: 10,
        endTime: 20,
        text: 'SPF 50 plus and PA++ shields your skin while calming redness and dryness. Lightweight, non-greasy, enriched with green bean and oat extracts.',
        type: 'solution',
        typeLabel: '解决方案',
        emoji: '💡',
        color: '#10b981',
      },
      {
        id: 4,
        startTime: 20,
        endTime: 25,
        text: 'Click the link below to get yours today!',
        type: 'cta',
        typeLabel: '行动号召',
        emoji: '⚡',
        color: '#8b5cf6',
      },
    ],
    adaptations: [
      {
        title: '版本 A - 强调痛点',
        variant: 'pain',
        description: '将痛点部分延长，增加更多共鸣场景，适合情感类产品',
      },
      {
        title: '版本 B - 突出效果',
        variant: 'effect',
        description: '强化产品展示部分，添加前后对比，适合功效型产品',
      },
      {
        title: '版本 C - ecovox WiFi 专属',
        variant: 'ecovox',
        description: '改编为 ecovox 随身WiFi 脚本：将护肤痛点替换为网络连接痛点，突出随身WiFi 的便携性和信号稳定性',
      },
    ],
  },
};

export const mockComments: CommentData = {
  hotQuestions: [
    { question: '在哪里买？', count: 156 },
    { question: '敏感肌可以用吗？', count: 89 },
    { question: '防晒指数够吗？', count: 67 },
    { question: '会不会假白？', count: 54 },
    { question: '孕妇能用吗？', count: 43 },
    { question: '和XX品牌比怎么样？', count: 38 },
    { question: '有没有酒精？', count: 31 },
    { question: '油皮适合吗？', count: 28 },
  ],
  sentiment: {
    positive: 68,
    neutral: 22,
    negative: 10,
  },
  painPoints: [
    '用户最关心产品是否适合敏感肌肤',
    '防晒效果和持久度是核心关注点',
    '价格和性价比是购买决策关键因素',
    '成分安全性（酒精、香精）引发讨论',
    '与竞品的对比是常见话题',
  ],
  contentIdeas: [
    '🎬 拍一条"敏感肌实测7天"系列视频，回应最热问题',
    '🎬 做一个成分表解读视频，打消安全性顾虑',
    '🎬 拍摄户外一整天的防晒持久度测试',
    '🎬 与竞品进行公开对比测试，展示差异化优势',
  ],
  engagementScore: 82,
};

export const mockScriptLibrary: ScriptTemplate[] = [
  {
    id: 'tpl-001',
    title: '悬念开场 + 产品解决方案',
    category: '产品种草',
    tags: ['3C数码', '悬念', '痛点'],
    structure: '钩子(3s) → 痛点(5s) → 方案(10s) → CTA(5s)',
    hookType: '疑问式',
    script: '你还在为[痛点]烦恼吗？试试这个[产品]，[核心卖点1]、[核心卖点2]，现在下单还有[优惠]！',
    performance: { views: '2.3M', likes: '156K', shares: '23K' },
    createdAt: '2026-04-18',
  },
  {
    id: 'tpl-002',
    title: '对比展示 + 效果震撼',
    category: '效果展示',
    tags: ['美妆', '对比', '效果'],
    structure: '对比前(5s) → 使用过程(8s) → 对比后(5s) → CTA(5s)',
    hookType: '视觉冲击',
    script: '看看用[产品]之前和之后的区别！[展示过程]，效果是不是很惊人？点击下方链接立即购买！',
    performance: { views: '1.8M', likes: '98K', shares: '15K' },
    createdAt: '2026-04-15',
  },
  {
    id: 'tpl-003',
    title: '故事叙述 + 情感共鸣',
    category: '生活故事',
    tags: ['生活', '故事', '情感'],
    structure: '场景带入(5s) → 故事展开(10s) → 产品出现(5s) → CTA(5s)',
    hookType: '场景式',
    script: '上周旅行的时候，[遇到问题]，还好我带了[产品]，[解决过程]。强烈推荐给[目标人群]！',
    performance: { views: '3.1M', likes: '210K', shares: '45K' },
    createdAt: '2026-04-12',
  },
  {
    id: 'tpl-004',
    title: 'ecovox WiFi - 旅行必备',
    category: '3C数码',
    tags: ['ecovox', '随身WiFi', '旅行'],
    structure: '痛点场景(3s) → 产品亮相(5s) → 功能展示(10s) → CTA(5s)',
    hookType: '场景痛点',
    script: '出国旅行没网络？ ecovox随身WiFi，一键连接全球网络，信号稳定不掉线，电池续航超长。限时优惠，点击下方链接！',
    performance: { views: '890K', likes: '56K', shares: '12K' },
    createdAt: '2026-04-10',
  },
];

export const mockAccountData: AccountMetric[] = [
  { date: '04/07', views: 12500, likes: 890, comments: 156, shares: 45, followers: 23400, revenue: 320 },
  { date: '04/08', views: 18200, likes: 1230, comments: 203, shares: 67, followers: 23560, revenue: 450 },
  { date: '04/09', views: 9800, likes: 670, comments: 98, shares: 23, followers: 23590, revenue: 180 },
  { date: '04/10', views: 45600, likes: 3400, comments: 567, shares: 234, followers: 24100, revenue: 1200 },
  { date: '04/11', views: 32100, likes: 2100, comments: 345, shares: 156, followers: 24450, revenue: 890 },
  { date: '04/12', views: 28700, likes: 1890, comments: 278, shares: 123, followers: 24680, revenue: 760 },
  { date: '04/13', views: 15400, likes: 1050, comments: 167, shares: 56, followers: 24750, revenue: 390 },
  { date: '04/14', views: 22300, likes: 1560, comments: 234, shares: 89, followers: 24900, revenue: 580 },
  { date: '04/15', views: 67800, likes: 5200, comments: 890, shares: 456, followers: 25800, revenue: 2100 },
  { date: '04/16', views: 41200, likes: 2890, comments: 423, shares: 198, followers: 26100, revenue: 1350 },
  { date: '04/17', views: 35600, likes: 2340, comments: 356, shares: 145, followers: 26350, revenue: 980 },
  { date: '04/18', views: 19800, likes: 1340, comments: 198, shares: 67, followers: 26430, revenue: 520 },
  { date: '04/19', views: 52400, likes: 3890, comments: 612, shares: 287, followers: 27100, revenue: 1680 },
  { date: '04/20', views: 38900, likes: 2670, comments: 389, shares: 167, followers: 27400, revenue: 1100 },
];
