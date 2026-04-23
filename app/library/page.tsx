'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { mockScriptLibrary } from '@/lib/mock-data';
import type { ScriptTemplate } from '@/types';

const categories = ['全部', '产品种草', '效果展示', '生活故事', '3C数码', '美妆', '测评'];

export default function LibraryPage() {
  const [activeCategory, setActiveCategory] = useState('全部');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredScripts = mockScriptLibrary.filter(s => {
    const matchCategory = activeCategory === '全部' || s.category === activeCategory || s.tags.includes(activeCategory);
    const matchSearch = !searchQuery || s.title.includes(searchQuery) || s.tags.some(t => t.includes(searchQuery)) || s.script.includes(searchQuery);
    return matchCategory && matchSearch;
  });

  const copyScript = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold mb-2">
          <span className="gradient-text">爆款脚本库</span>
        </h1>
        <p className="text-muted">
          从已分析的爆款视频中提炼的结构化脚本模板，可一键套用到你的产品
        </p>
      </motion.div>

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="搜索脚本模板..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-surface border border-border rounded-xl pl-11 pr-4 py-3 text-sm text-foreground placeholder:text-muted/50 focus:outline-none focus:border-accent/50 transition-colors"
          />
        </div>
        <button className="btn-primary">
          + 手动添加脚本
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
              activeCategory === cat
                ? 'bg-accent text-white shadow-lg shadow-accent/25'
                : 'bg-surface text-muted hover:bg-surface-hover hover:text-foreground border border-border'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { label: '总模板数', value: mockScriptLibrary.length, icon: '📚' },
          { label: 'ecovox专属', value: mockScriptLibrary.filter(s => s.tags.includes('ecovox')).length, icon: '📱' },
          { label: '本周新增', value: 2, icon: '✨' },
          { label: '平均播放量', value: '2.0M', icon: '🔥' },
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass-card p-4 text-center"
          >
            <span className="text-xl">{stat.icon}</span>
            <p className="text-xl font-bold text-foreground mt-1">{stat.value}</p>
            <p className="text-xs text-muted">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Script Cards */}
      <div className="space-y-4">
        {filteredScripts.map((script, i) => (
          <motion.div
            key={script.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass-card overflow-hidden"
          >
            {/* Card Header */}
            <div
              className="p-5 cursor-pointer hover:bg-surface-hover/50 transition-colors"
              onClick={() => setExpandedId(expandedId === script.id ? null : script.id)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-foreground">{script.title}</h3>
                    {script.tags.includes('ecovox') && (
                      <span className="badge bg-accent/20 text-accent-light">ecovox</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="badge bg-surface-hover text-muted border border-border">{script.category}</span>
                    {script.tags.map(tag => (
                      <span key={tag} className="text-xs text-muted bg-surface-hover px-2 py-0.5 rounded">
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-muted">
                    📐 结构: {script.structure}
                  </p>
                </div>
                <div className="flex items-center gap-4 flex-shrink-0 ml-4">
                  <div className="text-right">
                    <div className="flex items-center gap-3 text-xs text-muted">
                      <span>👁 {script.performance.views}</span>
                      <span>❤️ {script.performance.likes}</span>
                      <span>🔄 {script.performance.shares}</span>
                    </div>
                    <p className="text-xs text-muted mt-1">{script.createdAt}</p>
                  </div>
                  <motion.svg
                    animate={{ rotate: expandedId === script.id ? 180 : 0 }}
                    width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </motion.svg>
                </div>
              </div>
            </div>

            {/* Expanded Content */}
            {expandedId === script.id && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="border-t border-border"
              >
                <div className="p-5 space-y-4">
                  {/* Script Content */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-semibold text-foreground">📝 脚本内容</h4>
                      <button
                        onClick={() => copyScript(script.script, script.id)}
                        className="btn-secondary text-xs py-1.5 px-3"
                      >
                        {copiedId === script.id ? '✓ 已复制' : '📋 复制'}
                      </button>
                    </div>
                    <div className="bg-surface-hover rounded-xl p-4 text-sm text-muted leading-relaxed">
                      {script.script}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-3">
                    <button className="btn-primary text-sm">
                      🎯 套用到 ecovox WiFi
                    </button>
                    <button className="btn-secondary text-sm">
                      ✨ AI 改编
                    </button>
                    <button className="btn-secondary text-sm">
                      🎬 生成视频
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        ))}

        {filteredScripts.length === 0 && (
          <div className="text-center py-16">
            <p className="text-4xl mb-3">📭</p>
            <p className="text-muted">没有找到匹配的脚本模板</p>
          </div>
        )}
      </div>
    </div>
  );
}
