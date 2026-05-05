'use client';

import React from 'react';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { mockAnalysis, mockComments } from '@/lib/mock-data';

type TabType = 'strategy' | 'scenes' | 'prompts' | 'script' | 'comments' | 'rewrite';

const tabs: { key: TabType; label: string; icon: React.ReactNode }[] = [
  { key: 'strategy', label: '营销策略', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg> },
  { key: 'scenes', label: '分镜拆解', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="20" rx="2"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/></svg> },
  { key: 'prompts', label: 'AI提示词', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg> },
  { key: 'script', label: '语音脚本', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> },
  { key: 'comments', label: '评论分析', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg> },
  { key: 'rewrite', label: '仿写脚本', icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> },
];

// Strategy card icon components
const StrategyIcon = ({ type }: { type: string }) => {
  const icons: Record<string, React.ReactNode> = {
    structure: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
    audience: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
    sellingPoints: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
    hook: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
    emotion: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
    cta: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  };
  return <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent-light">{icons[type] || icons.structure}</div>;
};

export default function AnalyzePage() {
  const [activeTab, setActiveTab] = useState<TabType>('strategy');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoFileName, setVideoFileName] = useState('');
  const [videoFileSize, setVideoFileSize] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [showEcovoxModal, setShowEcovoxModal] = useState(false);
  const [ecovoxScript, setEcovoxScript] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [analysisData, setAnalysisData] = useState<any>(null);
  const [commentText, setCommentText] = useState('');
  const [isAnalyzingComments, setIsAnalyzingComments] = useState(false);
  const [commentResults, setCommentResults] = useState<any>(null);
  const [isExporting, setIsExporting] = useState(false);
  // Rewrite state
  const [rewriteProduct, setRewriteProduct] = useState('');
  const [rewriteTone, setRewriteTone] = useState('');
  const [isRewriting, setIsRewriting] = useState(false);
  const [rewriteVariants, setRewriteVariants] = useState<any[]>([]);
  const [rewriteError, setRewriteError] = useState('');
  const [expandedVariant, setExpandedVariant] = useState<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const rawResult = useRef<any>(null);

  const data = analysisData || mockAnalysis;
  const comments = commentResults || mockComments;

  // Helper: check if an analysis step failed
  const isStepFailed = (step: any) => step && step._error === true;
  const stepError = (step: any) => step?._errorMsg || 'AI 分析失败';

  // Count partial failures in real analysis
  const partialFailures = analysisData ? [
    analysisData.strategy, analysisData.prompts, analysisData.script
  ].filter(isStepFailed).length : 0;

  useEffect(() => {
    const storedAnalysis = sessionStorage.getItem('analysisResult');
    const storedVideo = sessionStorage.getItem('uploadedVideo');

    if (storedAnalysis) {
      try {
        const result = JSON.parse(storedAnalysis);
        rawResult.current = result; // keep for export
        const src = result.analysis || result;
        if (src.strategy || src.scenes || src.prompts || src.script) {
          setAnalysisData({
            videoInfo: { fileName: result.fileName, fileSize: result.fileSize, duration: 25 },
            strategy: src.strategy,
            scenes: Array.isArray(src.scenes) ? src.scenes : (src.scenes?.scenes || []),
            prompts: src.prompts,
            script: src.script,
          });
        }
      } catch (e) { console.error('Failed to parse analysisResult:', e); }
    }

    if (storedVideo) {
      try {
        const info = JSON.parse(storedVideo);
        // Blob URLs stay valid within the same browser tab across client-side navigation
        setVideoUrl(info.videoUrl || '');
        setVideoFileName(info.fileName || '');
        setVideoFileSize(info.fileSize || 0);
      } catch { 
        setVideoFileName(data.videoInfo.fileName); 
        setVideoFileSize(data.videoInfo.fileSize); 
      }
    } else { 
      setVideoFileName(data.videoInfo.fileName); 
      setVideoFileSize(data.videoInfo.fileSize); 
    }
  }, []);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text); setCopiedId(id); setTimeout(() => setCopiedId(null), 2000);
  };

  const exportReport = async () => {
    setIsExporting(true);
    try {
      const stored = sessionStorage.getItem('analysisResult');
      const result = stored ? JSON.parse(stored) : {};
      const res = await fetch('/api/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result),
      });
      if (!res.ok) throw new Error('导出失败');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const cd = res.headers.get('content-disposition') || '';
      const match = cd.match(/filename="(.+)"/);
      a.download = match?.[1] || '分析报告.md';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Export failed:', e);
    } finally {
      setIsExporting(false);
    }
  };

  const generateRewrite = async () => {
    if (!rewriteProduct.trim()) return;
    setIsRewriting(true);
    setRewriteError('');
    setRewriteVariants([]);
    setExpandedVariant(null);
    try {
      const stored = sessionStorage.getItem('analysisResult');
      const result = stored ? JSON.parse(stored) : {};
      const analysis = result.analysis || result;
      const res = await fetch('/api/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ analysis, userProduct: rewriteProduct, userTone: rewriteTone }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: '生成失败' }));
        throw new Error(err.error);
      }
      const data = await res.json();
      setRewriteVariants(data.variants || []);
    } catch (e: any) {
      setRewriteError(e.message || '生成失败，请重试');
    } finally {
      setIsRewriting(false);
    }
  };

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, '0')}`;

  const togglePlay = () => {
    if (!videoRef.current) return;
    isPlaying ? videoRef.current.pause() : videoRef.current.play();
    setIsPlaying(!isPlaying);
  };

  const seekTo = (time: number) => { if (videoRef.current) { videoRef.current.currentTime = time; setCurrentTime(time); } };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    seekTo(((e.clientX - rect.left) / rect.width) * (duration || data.videoInfo.duration));
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    setVolume(v);
    if (videoRef.current) videoRef.current.volume = v;
  };

  const toggleFullscreen = () => {
    const el = videoRef.current?.parentElement;
    if (el) { document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen(); }
  };

  const analyzeComments = async () => {
    if (!commentText.trim()) return;
    setIsAnalyzingComments(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comments: commentText }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const result = await res.json();
      setCommentResults(result);
    } catch (e) {
      console.error('Comment analysis failed:', e);
    } finally {
      setIsAnalyzingComments(false);
    }
  };

  const generateEcovoxScript = () => {
    setIsGenerating(true); setShowEcovoxModal(true);
    setTimeout(() => {
      setEcovoxScript(
`[开头钩子 0:00-0:03]
🎣 "出国旅行最怕什么？没网络！"

[痛点共鸣 0:03-0:08]
😫 画面: 机场、咖啡厅里焦急地找WiFi，信号微弱加载不出来
旁白: "每次出国都要到处找WiFi，公共网络慢、不安全，漫游费又贵得离谱..."

[产品解决方案 0:08-0:18]
💡 画面: 从口袋掏出 ecovox 随身WiFi，一键开机连接
旁白: "ecovox 随身WiFi，覆盖全球 190+ 国家，插卡即用。4G高速网络，最多连接10台设备。"

[效果展示 0:18-0:22]
✨ 画面: 在异国街头流畅视频通话、导航、直播
旁白: "视频通话不卡顿，导航实时更新，随时随地分享旅行精彩。"

[行动号召 0:22-0:25]
⚡ "新用户限时立减20%！点击下方链接，让你的旅行永不断网！"`);
      setIsGenerating(false);
    }, 2000);
  };

  const strategyCards = [
    { key: 'structure', icon: 'structure', title: '视频结构', badge: '结构', badgeColor: '#7c5cfc', bg: 'bg-gradient-purple',
      content: data.strategy?.structure?.flow?.join(' → ') || data.strategy?.structure?.description || '分析中...' },
    { key: 'audience', icon: 'audience', title: '目标受众', badge: '受众', badgeColor: '#f43f5e', bg: 'bg-gradient-pink',
      content: data.strategy?.audience?.description || '分析中...' },
    { key: 'sellingPoints', icon: 'sellingPoints', title: '核心卖点', badge: '卖点', badgeColor: '#f59e0b', bg: 'bg-gradient-orange',
      content: Array.isArray(data.strategy?.sellingPoints?.points) ? data.strategy.sellingPoints.points.join('、') : data.strategy?.sellingPoints?.description || '分析中...' },
    { key: 'hook', icon: 'hook', title: '前三秒钩子', badge: '钩子', badgeColor: '#f43f5e', bg: 'bg-gradient-pink',
      content: data.strategy?.hook?.description || '分析中...' },
    { key: 'emotion', icon: 'emotion', title: '情绪曲线', badge: '情绪', badgeColor: '#10b981', bg: 'bg-gradient-green',
      content: data.strategy?.emotionCurve?.stages?.map((s: any) => `${s.name || s.emoji}`).join(' → ') || '分析中...' },
    { key: 'cta', icon: 'cta', title: '行动号召', badge: 'CTA', badgeColor: '#3b82f6', bg: 'bg-gradient-blue',
      content: data.strategy?.cta?.description || '分析中...' },
  ];

  return (
    <div style={{ maxWidth: '1140px', margin: '0 auto', padding: '24px 24px 60px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div style={{ minWidth: 0, flex: 1, marginRight: '16px' }}>
          <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-foreground)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '4px' }}>{videoFileName || '分析结果'}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>{videoFileSize > 0 ? `${(videoFileSize / 1024 / 1024).toFixed(2)} MB` : ''}</span>
            {analysisData
              ? <span style={{ fontSize: '11px', color: '#10b981', background: 'rgba(16,185,129,0.1)', padding: '2px 8px', borderRadius: '6px' }}>✓ AI 真实分析</span>
              : <span style={{ fontSize: '11px', color: '#f59e0b', background: 'rgba(245,158,11,0.1)', padding: '2px 8px', borderRadius: '6px' }}>⚠ Demo 演示数据</span>
            }
          </div>
        </div>
        <button
          className="btn-primary"
          style={{ fontSize: '13px', padding: '10px 18px', flexShrink: 0, display: 'flex', alignItems: 'center', gap: '6px', opacity: isExporting ? 0.7 : 1 }}
          onClick={exportReport}
          disabled={isExporting}
        >
          {isExporting
            ? <><motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} style={{ display: 'inline-block' }}>⏳</motion.span> 导出中...</>
            : <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> 导出报告</>}
        </button>
      </div>

      {/* Demo mode banner */}
      {!analysisData && (
        <div style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '12px', padding: '12px 16px', marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <p style={{ fontSize: '12px', color: 'rgba(245,158,11,0.85)', lineHeight: 1.6 }}>
            📊 当前显示演示数据。AI 分析未完成或出错，请返回首页重新上传视频。如果反复失败，请等待1-2分钟后再试（Gemini API 有频率限制）。
          </p>
          <a href="/" style={{ flexShrink: 0, fontSize: '12px', background: '#7c5cfc', color: '#fff', padding: '7px 14px', borderRadius: '8px', cursor: 'pointer', textDecoration: 'none', whiteSpace: 'nowrap' }}>重新上传</a>
        </div>
      )}

      {/* Partial failure banner — real analysis but some steps failed */}
      {analysisData && partialFailures > 0 && (
        <div style={{ background: 'rgba(244,63,94,0.06)', border: '1px solid rgba(244,63,94,0.2)', borderRadius: '12px', padding: '12px 16px', marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <p style={{ fontSize: '12px', color: 'rgba(244,63,94,0.85)', lineHeight: 1.6 }}>
            ⚠️ 部分分析模块失败（{partialFailures} 项），其余内容已正常加载。请切换到失败的 Tab 查看详情，可重新上传视频重试。
          </p>
          <a href="/" style={{ flexShrink: 0, fontSize: '12px', background: '#7c5cfc', color: '#fff', padding: '7px 14px', borderRadius: '8px', cursor: 'pointer', textDecoration: 'none', whiteSpace: 'nowrap' }}>重新上传</a>
        </div>
      )}

      <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
        {/* LEFT: Video Player */}
        <div className="lg:w-[300px] flex-shrink-0">
          <div className="glass-card overflow-hidden" style={{ position: 'sticky', top: '80px' }}>
            {/* Video area — click plays/pauses only via the button below */}
            <div className="aspect-[9/16] bg-black relative" style={{ maxHeight: '60vh' }}>
              {videoUrl ? (
                <video ref={videoRef} src={videoUrl} className="w-full h-full object-contain"
                  onTimeUpdate={() => videoRef.current && setCurrentTime(videoRef.current.currentTime)}
                  onLoadedMetadata={() => videoRef.current && setDuration(videoRef.current.duration)}
                  onEnded={() => setIsPlaying(false)} playsInline
                  onClick={togglePlay} style={{ cursor: 'pointer' }} />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3" style={{ background: 'rgba(0,0,0,0.6)' }}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
                  <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '12px' }}>暂无视频预览</p>
                </div>
              )}
              {/* Center play/pause overlay — shown when paused */}
              {!isPlaying && videoUrl && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: 'rgba(124,92,252,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 20px rgba(124,92,252,0.4)' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="white"><polygon points="6 3 20 12 6 21"/></svg>
                  </div>
                </div>
              )}
            </div>

            {/* Controls bar */}
            <div style={{ padding: '12px 14px 14px' }}>
              {/* Progress bar — tall enough to click easily */}
              <div
                onClick={handleProgressClick}
                style={{ height: '20px', display: 'flex', alignItems: 'center', cursor: 'pointer', marginBottom: '10px' }}
              >
                <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', position: 'relative' }}>
                  <div style={{ height: '100%', borderRadius: '2px', background: '#7c5cfc', width: `${duration ? (currentTime / duration) * 100 : 0}%`, transition: 'width 0.1s linear' }} />
                  {/* Scrubber dot */}
                  <div style={{ position: 'absolute', top: '50%', left: `${duration ? (currentTime / duration) * 100 : 0}%`, transform: 'translate(-50%, -50%)', width: '12px', height: '12px', borderRadius: '50%', background: '#7c5cfc', boxShadow: '0 0 6px rgba(124,92,252,0.6)' }} />
                </div>
              </div>

              {/* Time + Controls row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {/* Play/Pause button */}
                <button
                  onClick={togglePlay}
                  style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(124,92,252,0.15)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a78bfa', flexShrink: 0 }}
                >
                  {isPlaying
                    ? <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>
                    : <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21"/></svg>}
                </button>

                {/* Time */}
                <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', fontFamily: 'monospace', flex: 1 }}>
                  {formatTime(currentTime)} / {formatTime(duration || 0)}
                </span>

                {/* Volume */}
                <input type="range" min="0" max="1" step="0.05" value={volume} onChange={handleVolumeChange}
                  style={{ width: '52px', accentColor: '#7c5cfc', cursor: 'pointer' }} />

                {/* Fullscreen */}
                <button onClick={toggleFullscreen}
                  style={{ width: '28px', height: '28px', borderRadius: '6px', background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.3)', flexShrink: 0 }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Analysis Tabs */}
        <div className="flex-1 min-w-0">
          {/* Tab Bar */}
          <div className="flex gap-1 mb-5 p-1 rounded-2xl overflow-x-auto" style={{ background: 'rgba(255,255,255,0.03)' }}>
            {tabs.map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={`tab-button flex-1 justify-center ${activeTab === tab.key ? 'active' : ''}`}>
                {tab.icon}<span className="ml-1">{tab.label}</span>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>

              {/* ===== TAB: STRATEGY ===== */}
              {activeTab === 'strategy' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {strategyCards.map((card, i) => (
                    <motion.div key={card.key} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                      className={`strategy-card ${card.bg}`}>
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <StrategyIcon type={card.icon} />
                          <h3 className="font-semibold text-foreground">{card.title}</h3>
                        </div>
                        <span className="badge" style={{ background: `${card.badgeColor}18`, color: card.badgeColor }}>{card.badge}</span>
                      </div>
                      <p className="text-sm text-muted leading-relaxed">{card.content}</p>
                      {card.key === 'cta' && data.strategy?.cta?.effectiveness && (
                        <div className="mt-3 flex items-center gap-2">
                          <div className="flex-1 progress-bar"><div className="progress-bar-fill" style={{ width: `${data.strategy.cta.effectiveness}%` }} /></div>
                          <span className="text-xs text-accent-light font-semibold">{data.strategy.cta.effectiveness}%</span>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              )}

              {/* ===== TAB: SCENES ===== */}
              {activeTab === 'scenes' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-sm font-semibold text-foreground">场景分镜 · {(Array.isArray(data.scenes) ? data.scenes : []).length} 个镜头</h2>
                  </div>
                  {(Array.isArray(data.scenes) ? data.scenes : []).map((scene: any, i: number) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}
                      className="scene-item" onClick={() => seekTo(scene.startTime || 0)}>
                      <div className="flex gap-4">
                        <div className="w-16 h-16 rounded-lg bg-accent/5 flex-shrink-0 flex items-center justify-center">
                          <span className="text-lg font-bold text-accent/20">S{i + 1}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                            <span className="text-[11px] text-muted bg-surface-hover px-2 py-0.5 rounded">⏱ {formatTime(scene.startTime || 0)} - {formatTime(scene.endTime || 0)}</span>
                            {scene.shotType && <span className="badge bg-accent/10 text-accent-light">{scene.shotType}</span>}
                            {scene.cameraMovement && <span className="badge bg-success/10 text-success">{scene.cameraMovement}</span>}
                          </div>
                          <p className="text-sm text-foreground/90 mb-1">{scene.description}</p>
                          {scene.psychologyHint && <p className="text-xs text-muted">🧠 {scene.psychologyHint}</p>}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* ===== TAB: AI PROMPTS ===== */}
              {activeTab === 'prompts' && (
                <div className="space-y-6">
                  {/* Error state for prompts step */}
                  {isStepFailed(data.prompts) ? (
                    <div style={{ background: 'rgba(244,63,94,0.06)', border: '1px solid rgba(244,63,94,0.2)', borderRadius: '14px', padding: '20px', textAlign: 'center' }}>
                      <p style={{ fontSize: '20px', marginBottom: '10px' }}>⚠️</p>
                      <p style={{ fontSize: '14px', fontWeight: 600, color: '#f43f5e', marginBottom: '6px' }}>AI 提示词生成失败</p>
                      <p style={{ fontSize: '12px', color: 'rgba(244,63,94,0.7)', marginBottom: '14px', lineHeight: 1.6 }}>
                        {stepError(data.prompts).includes('503') || stepError(data.prompts).includes('overloaded')
                          ? 'Gemini 模型暂时过载，请稍等 30 秒后重新上传视频'
                          : stepError(data.prompts).includes('429') || stepError(data.prompts).includes('RESOURCE_EXHAUSTED')
                          ? 'API 调用频率超限，请等待 1 分钟后重新上传'
                          : `错误详情：${stepError(data.prompts).substring(0, 120)}`}
                      </p>
                      <a href="/" style={{ display: 'inline-block', fontSize: '13px', background: '#7c5cfc', color: '#fff', padding: '8px 20px', borderRadius: '10px', textDecoration: 'none' }}>重新上传视频</a>
                    </div>
                  ) : (
                    <>
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <h2 className="text-sm font-semibold text-foreground">🎨 整体风格提示词</h2>
                          <button onClick={() => copyToClipboard(data.prompts?.overallPrompt || '', 'overall')} className="btn-secondary text-xs">
                            {copiedId === 'overall' ? '✓ 已复制' : '📋 复制'}
                          </button>
                        </div>
                        <div className="prompt-card"><p>{data.prompts?.overallPrompt || '分析中...'}</p></div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <h2 className="text-sm font-semibold text-foreground">🎬 分镜提示词</h2>
                          <button onClick={() => { const all = (data.prompts?.scenePrompts || []).map((p: any) => `[${p.timeRange}]\n${p.prompt}`).join('\n\n'); copyToClipboard(all, 'all'); }}
                            className="btn-secondary text-xs">{copiedId === 'all' ? '✓ 已复制' : '📋 复制全部'}</button>
                        </div>
                        <div className="space-y-3">
                          {(data.prompts?.scenePrompts || []).map((sp: any, i: number) => (
                            <div key={i} className="prompt-card">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-semibold text-accent-light">Scene {i + 1} · {sp.timeRange}</span>
                                <button onClick={() => copyToClipboard(sp.prompt, `sp-${i}`)} className="btn-secondary text-xs py-1 px-2">{copiedId === `sp-${i}` ? '✓' : '📋'}</button>
                              </div>
                              <p>{sp.prompt}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                  {/* AI Video Generation — always shown */}
                  <div className="glass-card p-5 glow-border">
                    <h3 className="font-semibold text-foreground mb-2">🚀 一键生成视频</h3>
                    <p className="text-xs text-muted mb-4">将提示词发送到 AI 视频生成平台</p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <a href="https://hailuoai.com/video" target="_blank" rel="noopener" className="btn-secondary text-xs">MiniMax 海螺AI</a>
                      <a href="https://klingai.com" target="_blank" rel="noopener" className="btn-secondary text-xs">Kling 可灵</a>
                      <a href="https://pika.art" target="_blank" rel="noopener" className="btn-secondary text-xs">Pika</a>
                      <a href="https://sora.com" target="_blank" rel="noopener" className="btn-primary text-xs">✨ Sora</a>
                    </div>
                  </div>
                </div>
              )}

              {/* ===== TAB: SCRIPT ===== */}
              {activeTab === 'script' && (
                <div className="space-y-6">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-sm font-bold text-foreground">完整脚本</h2>
                      <button onClick={() => copyToClipboard(data.script?.fullText || '', 'full')} className="btn-secondary text-xs">
                        {copiedId === 'full' ? '✓ 已复制' : '✏️ 复制全部'}
                      </button>
                    </div>
                    <div className="glass-card p-4"><p className="text-sm text-muted leading-relaxed italic">{data.script?.fullText || '分析中...'}</p></div>
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-foreground mb-3">结构化分段</h2>
                    <div className="space-y-3">
                      {(data.script?.segments || []).map((seg: any, i: number) => (
                        <motion.div key={i} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}
                          className="transcript-segment cursor-pointer" style={{ background: `${seg.color || '#7c5cfc'}08`, borderLeftColor: seg.color || '#7c5cfc' }}
                          onClick={() => seekTo(seg.startTime || 0)}>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-md" style={{ background: `${seg.color}15`, color: seg.color }}>
                              {seg.emoji} {seg.typeLabel}
                            </span>
                            <span className="text-xs text-muted">⏱ {formatTime(seg.startTime || 0)} - {formatTime(seg.endTime || 0)}</span>
                          </div>
                          <p className="text-sm text-foreground/85 leading-relaxed">{seg.text}</p>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-foreground mb-3">🔄 改编建议</h2>
                    <div className="space-y-3">
                      {(data.script?.adaptations || []).map((a: any, i: number) => (
                        <div key={i} className="glass-card p-4">
                          <h4 className="text-sm font-semibold text-accent-light mb-1">{a.title}</h4>
                          <p className="text-xs text-muted mb-2">{a.description}</p>
                          {a.variant === 'ecovox' && <button className="btn-primary text-xs py-1.5 px-3" onClick={generateEcovoxScript}>🎯 生成 ecovox WiFi 脚本</button>}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ===== TAB: COMMENTS ===== */}
              {activeTab === 'comments' && (
                <div className="space-y-5">
                  <div className="glass-card p-4">
                    <h2 className="text-sm font-semibold text-foreground mb-2">📥 粘贴评论内容</h2>
                    <textarea className="w-full h-28 bg-surface-hover border border-border rounded-xl p-3 text-sm text-foreground placeholder:text-muted/30 focus:outline-none focus:border-accent/40 resize-none"
                      placeholder="将 TikTok 视频下方的评论复制粘贴到这里..." value={commentText} onChange={e => setCommentText(e.target.value)} />
                    <button className="btn-primary text-xs mt-2" disabled={isAnalyzingComments || !commentText.trim()} onClick={analyzeComments}>
                      {isAnalyzingComments ? '⏳ AI 分析中...' : '🔍 分析评论'}
                    </button>
                  </div>
                  <div className="glass-card p-5 text-center glow-border">
                    <p className="text-xs text-muted mb-1">互动质量评分</p>
                    <p className="text-3xl font-bold gradient-text">{comments.engagementScore}</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="glass-card p-4">
                      <h3 className="text-sm font-semibold text-foreground mb-3">🔥 提问热词</h3>
                      <div className="space-y-2.5">
                        {(comments.hotQuestions || []).slice(0, 5).map((q: any, i: number) => (
                          <div key={i} className="flex items-center gap-2">
                            <span className={`text-xs font-bold w-4 ${i < 3 ? 'text-warning' : 'text-muted'}`}>{i + 1}</span>
                            <div className="flex-1"><div className="flex justify-between mb-0.5"><span className="text-xs text-foreground">{q.question}</span><span className="text-[10px] text-muted">{q.count}次</span></div>
                            <div className="progress-bar"><div className="progress-bar-fill" style={{ width: `${(q.count / (comments.hotQuestions[0]?.count || 1)) * 100}%` }} /></div></div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="glass-card p-4">
                      <h3 className="text-sm font-semibold text-foreground mb-3">❤️ 情感分布</h3>
                      <div className="space-y-3">
                        {[{ label: '正面', value: comments.sentiment?.positive, color: '#10b981', emoji: '😊' },
                          { label: '中立', value: comments.sentiment?.neutral, color: '#f59e0b', emoji: '😐' },
                          { label: '负面', value: comments.sentiment?.negative, color: '#f43f5e', emoji: '😟' }].map((s, i) => (
                          <div key={i}>
                            <div className="flex justify-between mb-0.5"><span className="text-xs">{s.emoji} {s.label}</span><span className="text-xs font-semibold" style={{ color: s.color }}>{s.value}%</span></div>
                            <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.04)' }}>
                              <motion.div initial={{ width: 0 }} animate={{ width: `${s.value}%` }} transition={{ duration: 0.8, delay: i * 0.15 }} className="h-full rounded-full" style={{ background: s.color }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  {comments.painPoints && (
                    <div className="glass-card p-4">
                      <h3 className="text-sm font-semibold text-foreground mb-2">🎯 核心痛点</h3>
                      <div className="space-y-1.5">{comments.painPoints.map((p: string, i: number) => (
                        <div key={i} className="flex items-start gap-2 text-xs"><span className="w-5 h-5 rounded-full bg-accent/10 text-accent-light flex items-center justify-center text-[10px] font-bold flex-shrink-0">{i + 1}</span><span className="text-muted">{p}</span></div>
                      ))}</div>
                    </div>
                  )}
                </div>
              )}

              {/* ===== TAB: REWRITE ===== */}
              {activeTab === 'rewrite' && (
                <div className="space-y-5">
                  {/* Input panel */}
                  <div className="glass-card p-5">
                    <h2 className="text-sm font-semibold text-foreground mb-1">🔁 仿写脚本生成器</h2>
                    <p className="text-xs text-muted mb-4">基于爆款视频结构，为你的产品生成 3 个风格各异的仿写脚本</p>
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs text-muted block mb-1">你的产品 / 主题 <span style={{ color: '#f43f5e' }}>*</span></label>
                        <input
                          type="text"
                          value={rewriteProduct}
                          onChange={e => setRewriteProduct(e.target.value)}
                          placeholder="例如：ecovox 随身WiFi、美白精华液、考研课程..."
                          className="w-full h-10 bg-surface-hover border border-border rounded-xl px-3 text-sm text-foreground placeholder:text-muted/30 focus:outline-none focus:border-accent/40"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-muted block mb-1">风格偏好（可选）</label>
                        <input
                          type="text"
                          value={rewriteTone}
                          onChange={e => setRewriteTone(e.target.value)}
                          placeholder="例如：轻松幽默、专业权威、温情感人..."
                          className="w-full h-10 bg-surface-hover border border-border rounded-xl px-3 text-sm text-foreground placeholder:text-muted/30 focus:outline-none focus:border-accent/40"
                        />
                      </div>
                      <button
                        className="btn-primary text-sm w-full"
                        disabled={isRewriting || !rewriteProduct.trim()}
                        onClick={generateRewrite}
                        style={{ opacity: isRewriting || !rewriteProduct.trim() ? 0.6 : 1 }}
                      >
                        {isRewriting ? '⏳ AI 生成中...' : '✨ 生成 3 个仿写脚本'}
                      </button>
                    </div>
                  </div>

                  {/* Error */}
                  {rewriteError && (
                    <div style={{ background: 'rgba(244,63,94,0.06)', border: '1px solid rgba(244,63,94,0.2)', borderRadius: '12px', padding: '12px 16px' }}>
                      <p style={{ fontSize: '12px', color: '#f43f5e' }}>⚠️ {rewriteError}</p>
                    </div>
                  )}

                  {/* Loading skeleton */}
                  {isRewriting && (
                    <div className="space-y-3">
                      {[1,2,3].map(i => (
                        <div key={i} className="glass-card p-4" style={{ opacity: 0.5 }}>
                          <div style={{ height: '14px', background: 'rgba(255,255,255,0.06)', borderRadius: '6px', marginBottom: '8px', width: '40%' }} />
                          <div style={{ height: '10px', background: 'rgba(255,255,255,0.04)', borderRadius: '4px', marginBottom: '6px' }} />
                          <div style={{ height: '10px', background: 'rgba(255,255,255,0.04)', borderRadius: '4px', width: '80%' }} />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Results */}
                  {rewriteVariants.length > 0 && (
                    <div className="space-y-3">
                      <p className="text-xs text-muted font-semibold uppercase tracking-widest">生成结果 · {rewriteVariants.length} 个版本</p>
                      {rewriteVariants.map((v: any, i: number) => {
                        const colors = ['#7c5cfc', '#f43f5e', '#10b981'];
                        const col = colors[i % colors.length];
                        const isOpen = expandedVariant === i;
                        return (
                          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                            className="glass-card overflow-hidden"
                            style={{ border: `1px solid ${isOpen ? col + '40' : 'rgba(255,255,255,0.07)'}` }}>
                            {/* Header */}
                            <div
                              className="flex items-center justify-between p-4 cursor-pointer"
                              onClick={() => setExpandedVariant(isOpen ? null : i)}
                            >
                              <div className="flex items-center gap-3">
                                <span style={{ width: '36px', height: '36px', borderRadius: '10px', background: `${col}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: col, fontWeight: 700, fontSize: '14px' }}>V{i + 1}</span>
                                <div>
                                  <p className="text-sm font-semibold text-foreground">{v.style}</p>
                                  <p className="text-xs text-muted">{v.description}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                <button
                                  className="btn-secondary text-xs py-1 px-3"
                                  onClick={e => { e.stopPropagation(); copyToClipboard(v.script || '', `rw-${i}`); }}
                                >{copiedId === `rw-${i}` ? '✓ 已复制' : '📋 复制'}</button>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                                  style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', color: 'var(--color-muted)' }}>
                                  <polyline points="6 9 12 15 18 9"/></svg>
                              </div>
                            </div>
                            {/* Hook preview (always visible) */}
                            {v.hook && (
                              <div style={{ padding: '0 16px 8px', borderTop: `1px solid ${col}15` }}>
                                <p className="text-xs text-muted mt-2">🎣 钩子句：</p>
                                <p style={{ fontSize: '13px', color: col, fontWeight: 600, marginTop: '4px' }}>「{v.hook}」</p>
                              </div>
                            )}
                            {/* Expanded script */}
                            <AnimatePresence>
                              {isOpen && (
                                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}
                                  style={{ overflow: 'hidden' }}>
                                  <pre className="text-sm text-foreground/85 leading-relaxed whitespace-pre-wrap font-sans p-4 pt-2" style={{ background: `${col}06`, margin: '0 8px 8px', borderRadius: '10px' }}>
                                    {v.script}
                                  </pre>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Ecovox Modal */}
      <AnimatePresence>
        {showEcovoxModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-6" onClick={e => e.target === e.currentTarget && setShowEcovoxModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="border border-border rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden shadow-2xl" style={{ background: '#0a0f1e' }}>
              <div className="flex items-center justify-between p-4 border-b border-border">
                <div className="flex items-center gap-2"><span className="text-lg">📱</span><div><h3 className="text-sm font-semibold text-foreground">ecovox 随身WiFi 专属脚本</h3><p className="text-[10px] text-muted">基于爆款结构自动改编</p></div></div>
                <button onClick={() => setShowEcovoxModal(false)} className="text-muted hover:text-foreground"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
              </div>
              <div className="p-4 overflow-y-auto max-h-[55vh]">
                {isGenerating ? (
                  <div className="text-center py-10"><motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#7c5cfc" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg></motion.div><p className="text-sm text-foreground mt-3">AI 正在生成脚本...</p></div>
                ) : (<pre className="text-sm text-foreground/85 leading-relaxed whitespace-pre-wrap font-sans p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)' }}>{ecovoxScript}</pre>)}
              </div>
              {!isGenerating && ecovoxScript && (
                <div className="flex items-center justify-between p-4 border-t border-border">
                  <button onClick={generateEcovoxScript} className="btn-secondary text-xs">🔄 重新生成</button>
                  <div className="flex gap-2">
                    <button onClick={() => copyToClipboard(ecovoxScript, 'ecovox')} className="btn-secondary text-xs">{copiedId === 'ecovox' ? '✓ 已复制' : '📋 复制'}</button>
                    <button className="btn-primary text-xs">🎬 生成视频</button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
