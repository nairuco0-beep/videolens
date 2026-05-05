import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * POST /api/export
 * Accepts an analysis result JSON and returns a formatted Markdown report
 * as a downloadable .md file.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { fileName, fileSize, analyzedAt, analysis } = body;

    const s = analysis?.strategy || {};
    const scenes: any[] = Array.isArray(analysis?.scenes) ? analysis.scenes : [];
    const prompts = analysis?.prompts || {};
    const script = analysis?.script || {};

    const sizeMB = fileSize ? `${(fileSize / 1024 / 1024).toFixed(2)} MB` : '未知';
    const date = analyzedAt ? new Date(analyzedAt).toLocaleString('zh-CN') : new Date().toLocaleString('zh-CN');

    const lines: string[] = [
      `# 爆款视频分析报告`,
      ``,
      `> **文件名：** ${fileName || '未知'}  `,
      `> **大小：** ${sizeMB}  `,
      `> **分析时间：** ${date}`,
      ``,
      `---`,
      ``,
      `## 一、营销策略分析`,
      ``,
    ];

    // Structure
    if (s.structure) {
      lines.push(`### 视频结构`);
      const flow = s.structure.flow?.join(' → ') || s.structure.description || '';
      if (flow) lines.push(flow);
      lines.push('');
    }

    // Audience
    if (s.audience?.description) {
      lines.push(`### 目标受众`);
      lines.push(s.audience.description);
      lines.push('');
    }

    // Selling points
    if (s.sellingPoints) {
      lines.push(`### 核心卖点`);
      const pts = Array.isArray(s.sellingPoints.points)
        ? s.sellingPoints.points.map((p: string) => `- ${p}`).join('\n')
        : s.sellingPoints.description || '';
      lines.push(pts);
      lines.push('');
    }

    // Hook
    if (s.hook?.description) {
      lines.push(`### 前三秒钩子`);
      lines.push(s.hook.description);
      lines.push('');
    }

    // Emotion curve
    if (s.emotionCurve?.stages?.length) {
      lines.push(`### 情绪曲线`);
      lines.push(s.emotionCurve.stages.map((st: any) => `**${st.name || st.emoji}** (${st.timeRange || ''}): ${st.description || ''}`).join('\n\n'));
      lines.push('');
    }

    // CTA
    if (s.cta?.description) {
      lines.push(`### 行动号召 (CTA)`);
      lines.push(s.cta.description);
      if (s.cta.effectiveness) lines.push(`\n> 有效性评分：**${s.cta.effectiveness}%**`);
      lines.push('');
    }

    // Scenes
    if (scenes.length > 0) {
      lines.push(`---`);
      lines.push(``);
      lines.push(`## 二、分镜拆解（${scenes.length} 个镜头）`);
      lines.push('');
      scenes.forEach((sc: any, i: number) => {
        const start = formatTime(sc.startTime || 0);
        const end = formatTime(sc.endTime || 0);
        lines.push(`### Scene ${i + 1}  \`${start} - ${end}\``);
        if (sc.shotType) lines.push(`- **镜头类型：** ${sc.shotType}`);
        if (sc.cameraMovement) lines.push(`- **运镜：** ${sc.cameraMovement}`);
        if (sc.description) lines.push(`- **描述：** ${sc.description}`);
        if (sc.psychologyHint) lines.push(`- **心理暗示：** ${sc.psychologyHint}`);
        lines.push('');
      });
    }

    // Prompts
    if (prompts.overallPrompt || prompts.scenePrompts?.length) {
      lines.push(`---`);
      lines.push(``);
      lines.push(`## 三、AI 提示词（可用于 Sora / Kling / MiniMax）`);
      lines.push('');
      if (prompts.overallPrompt) {
        lines.push(`### 整体风格提示词`);
        lines.push('```');
        lines.push(prompts.overallPrompt);
        lines.push('```');
        lines.push('');
      }
      if (Array.isArray(prompts.scenePrompts)) {
        lines.push(`### 分镜提示词`);
        prompts.scenePrompts.forEach((sp: any, i: number) => {
          lines.push(`**Scene ${i + 1}** \`${sp.timeRange || ''}\``);
          lines.push('```');
          lines.push(sp.prompt || '');
          lines.push('```');
          lines.push('');
        });
      }
    }

    // Script
    if (script.fullText || script.segments?.length) {
      lines.push(`---`);
      lines.push(``);
      lines.push(`## 四、语音脚本`);
      lines.push('');
      if (script.fullText) {
        lines.push(`### 完整脚本`);
        lines.push(`> ${script.fullText}`);
        lines.push('');
      }
      if (Array.isArray(script.segments)) {
        lines.push(`### 结构化分段`);
        script.segments.forEach((seg: any) => {
          const start = formatTime(seg.startTime || 0);
          const end = formatTime(seg.endTime || 0);
          lines.push(`**${seg.emoji || ''} ${seg.typeLabel || ''}** \`${start}-${end}\``);
          lines.push(seg.text || '');
          lines.push('');
        });
      }
      if (Array.isArray(script.adaptations)) {
        lines.push(`### 改编建议`);
        script.adaptations.forEach((a: any) => {
          lines.push(`- **${a.title}：** ${a.description}`);
        });
        lines.push('');
      }
    }

    lines.push(`---`);
    lines.push(`*由 VideoLens AI 爆款素材制造机自动生成*`);

    const markdown = lines.join('\n');
    const safeFileName = (fileName || 'analysis').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]/g, '_');

    return new NextResponse(markdown, {
      status: 200,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': `attachment; filename="${safeFileName}_分析报告.md"`,
      },
    });
  } catch (error: any) {
    console.error('[export] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

function formatTime(s: number) {
  return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, '0')}`;
}
