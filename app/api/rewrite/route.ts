import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST /api/rewrite
 * Accepts analysis data and a user's product/topic description,
 * returns 3 rewritten script variants in the same viral structure.
 */
export async function POST(request: NextRequest) {
  try {
    if (!process.env.ONEAPI_API_KEY) {
      return NextResponse.json({ error: 'ONEAPI_API_KEY not configured' }, { status: 400 });
    }

    const { analysis, userProduct, userTone } = await request.json();

    if (!userProduct?.trim()) {
      return NextResponse.json({ error: '请提供你的产品或主题描述' }, { status: 400 });
    }

    const s = analysis?.strategy || {};
    const script = analysis?.script || {};

    const structureSummary = [
      s.structure?.flow?.join(' → ') || s.structure?.description || '',
      `钩子：${s.hook?.description || ''}`,
      `情绪曲线：${s.emotionCurve?.stages?.map((st: any) => st.name).join('→') || ''}`,
      `CTA：${s.cta?.description || ''}`,
    ].filter(Boolean).join('\n');

    const originalScript = script.fullText || '（无原始脚本）';

    const toneNote = userTone ? `风格偏好：${userTone}` : '风格：保持原视频的节奏感和感染力';

    const prompt = `你是一位专业的短视频脚本创作专家，擅长分析爆款视频结构并进行仿写改编。

【原视频爆款结构分析】
${structureSummary}

【原视频脚本参考】
${originalScript}

【用户需求】
- 产品/主题：${userProduct}
- ${toneNote}

请基于以上爆款结构，为【${userProduct}】创作3个不同风格的仿写脚本。每个脚本需要：
1. 保留原视频的爆款节奏结构（钩子→痛点→解决方案→CTA）
2. 针对【${userProduct}】进行深度定制
3. 前3秒必须有强吸引力的钩子
4. 语言生动口语化，适合短视频平台

请用以下JSON格式返回（只返回JSON，不要有其他文字）：
{
  "variants": [
    {
      "style": "直击痛点型",
      "description": "用强烈痛点共鸣开场，迅速建立信任",
      "script": "完整脚本内容（包含时间标注）",
      "hook": "钩子句子（第一句话）"
    },
    {
      "style": "场景代入型",
      "description": "用具体生活场景让观众产生强烈代入感",
      "script": "完整脚本内容",
      "hook": "钩子句子"
    },
    {
      "style": "对比反转型",
      "description": "用前后对比制造戏剧张力，强化记忆点",
      "script": "完整脚本内容",
      "hook": "钩子句子"
    }
  ]
}`;

    const baseUrl = process.env.ONEAPI_BASE_URL || 'https://oneapi.itniotech.cn';
    const model = process.env.ONEAPI_MODEL || 'gemini-2.0-flash';

    const res = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.ONEAPI_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.85,
        max_tokens: 3000,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`AI gateway error ${res.status}: ${err.slice(0, 200)}`);
    }

    const data = await res.json();
    const rawContent = data.choices?.[0]?.message?.content || '';

    // Parse JSON — strip possible markdown code fences
    const jsonStr = rawContent.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/, '').trim();
    const parsed = JSON.parse(jsonStr);

    return NextResponse.json(parsed);
  } catch (error: any) {
    console.error('[rewrite] Error:', error);
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: 'AI 返回格式异常，请重试' }, { status: 500 });
    }
    return NextResponse.json({ error: error.message || '生成失败' }, { status: 500 });
  }
}
