'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { mockScriptLibrary } from '@/lib/mock-data';

const categories = ['全部', '产品种草', '效果展示', '生活故事', '3C数码', '美妆', '测评'];

export default function LibraryPage() {
  const [activeCategory, setActiveCategory] = useState('全部');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = mockScriptLibrary.filter(s => {
    const okCat = activeCategory === '全部' || s.category === activeCategory || s.tags.includes(activeCategory);
    const okSearch = !searchQuery || s.title.includes(searchQuery) || s.tags.some(t => t.includes(searchQuery));
    return okCat && okSearch;
  });

  const copy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const stats = [
    { label: '总模板数', value: mockScriptLibrary.length, icon: '📚', color: '#7c5cfc' },
    { label: 'ecovox专属', value: mockScriptLibrary.filter(s => s.tags.includes('ecovox')).length, icon: '📱', color: '#3b82f6' },
    { label: '本周新增', value: 2, icon: '✨', color: '#f59e0b' },
    { label: '平均播放量', value: '2.0M', icon: '🔥', color: '#f43f5e' },
  ];

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', padding: '36px 24px 60px' }}>

      {/* ── PAGE HEADER ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--color-foreground)', marginBottom: '4px' }}>
            <span className="gradient-text">爆款脚本库</span>
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>从爆款视频中提炼的结构化脚本模板，一键套用到你的产品</p>
        </div>
        <button className="btn-primary" style={{ fontSize: '13px', padding: '10px 18px', flexShrink: 0 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          手动添加脚本
        </button>
      </div>

      {/* ── STATS ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px' }}>
        {stats.map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '14px', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: `${s.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}>{s.icon}</div>
            <div>
              <p style={{ fontSize: '20px', fontWeight: 700, color: 'var(--color-foreground)', lineHeight: 1 }}>{s.value}</p>
              <p style={{ fontSize: '11px', color: 'var(--color-muted)', marginTop: '3px' }}>{s.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── SEARCH + FILTER ── */}
      <div style={{ marginBottom: '20px' }}>
        {/* Search bar */}
        <div style={{ position: 'relative', marginBottom: '12px' }}>
          <svg style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted)' }} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" placeholder="搜索脚本模板..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            style={{ width: '100%', height: '42px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '12px', padding: '0 16px 0 42px', fontSize: '13px', color: 'var(--color-foreground)', outline: 'none', boxSizing: 'border-box' }} />
        </div>
        {/* Category pills */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {categories.map(cat => (
            <button key={cat} onClick={() => setActiveCategory(cat)}
              style={{ padding: '6px 16px', borderRadius: '20px', fontSize: '12px', fontWeight: 500, cursor: 'pointer', border: 'none', transition: 'all 0.2s',
                background: activeCategory === cat ? '#7c5cfc' : 'rgba(255,255,255,0.05)',
                color: activeCategory === cat ? '#fff' : 'var(--color-muted)',
                boxShadow: activeCategory === cat ? '0 4px 12px rgba(124,92,252,0.25)' : 'none' }}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* ── RESULTS COUNT ── */}
      <p style={{ fontSize: '12px', color: 'var(--color-muted)', marginBottom: '16px' }}>共 {filtered.length} 个模板</p>

      {/* ── SCRIPT LIST ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <p style={{ fontSize: '32px', marginBottom: '12px' }}>📭</p>
            <p style={{ color: 'var(--color-muted)', fontSize: '14px' }}>没有找到匹配的脚本模板</p>
          </div>
        ) : filtered.map((script, i) => (
          <motion.div key={script.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${expandedId === script.id ? 'rgba(124,92,252,0.3)' : 'rgba(255,255,255,0.07)'}`, borderRadius: '14px', overflow: 'hidden', transition: 'border-color 0.2s' }}>

            {/* Card Row */}
            <div onClick={() => setExpandedId(expandedId === script.id ? null : script.id)}
              style={{ padding: '18px 20px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '16px' }}>

              {/* Left: Icon */}
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(124,92,252,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '20px' }}>
                {script.tags.includes('ecovox') ? '📱' : script.category === '美妆' ? '💄' : script.category === '3C数码' ? '💻' : '🎬'}
              </div>

              {/* Middle: Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '5px' }}>
                  <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-foreground)', margin: 0 }}>{script.title}</h3>
                  {script.tags.includes('ecovox') && (
                    <span style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '6px', background: 'rgba(124,92,252,0.12)', color: '#a78bfa', fontWeight: 600 }}>ecovox</span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '6px', background: 'rgba(255,255,255,0.05)', color: 'var(--color-muted)' }}>{script.category}</span>
                  {script.tags.slice(0, 3).map(t => (
                    <span key={t} style={{ fontSize: '11px', color: 'rgba(255,255,255,0.25)' }}>#{t}</span>
                  ))}
                </div>
              </div>

              {/* Right: Stats + Arrow */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexShrink: 0 }}>
                <div style={{ display: 'flex', gap: '14px', fontSize: '12px', color: 'var(--color-muted)' }}>
                  <span>👁 {script.performance.views}</span>
                  <span>❤️ {script.performance.likes}</span>
                  <span>🔗 {script.performance.shares}</span>
                </div>
                <motion.svg animate={{ rotate: expandedId === script.id ? 180 : 0 }} transition={{ duration: 0.2 }}
                  width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-muted)" strokeWidth="2" style={{ flexShrink: 0 }}>
                  <polyline points="6 9 12 15 18 9"/>
                </motion.svg>
              </div>
            </div>

            {/* Expanded Content */}
            <AnimatePresence>
              {expandedId === script.id && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}
                  style={{ borderTop: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                  <div style={{ padding: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-foreground)' }}>📐 结构：{script.structure}</p>
                      <button onClick={() => copy(script.script, script.id)} className="btn-secondary" style={{ fontSize: '12px', padding: '6px 14px' }}>
                        {copiedId === script.id ? '✓ 已复制' : '📋 复制脚本'}
                      </button>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '10px', padding: '14px 16px', fontSize: '13px', color: 'var(--color-muted)', lineHeight: 1.8, marginBottom: '14px' }}>
                      {script.script}
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn-primary" style={{ fontSize: '12px', padding: '8px 16px' }}>🎯 套用到 ecovox WiFi</button>
                      <button className="btn-secondary" style={{ fontSize: '12px', padding: '8px 16px' }}>✨ AI 改编</button>
                      <button className="btn-secondary" style={{ fontSize: '12px', padding: '8px 16px' }}>🎬 生成视频</button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>

    </div>
  );
}
