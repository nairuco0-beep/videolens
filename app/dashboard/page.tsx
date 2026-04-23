'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';

interface DataRow {
  date: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  followers: number;
  revenue: number;
  [key: string]: string | number;
}

const demoData: DataRow[] = [
  { date: '04/01', views: 12450, likes: 890, comments: 156, shares: 78, followers: 2340, revenue: 45.2 },
  { date: '04/02', views: 18900, likes: 1340, comments: 234, shares: 112, followers: 2410, revenue: 67.8 },
  { date: '04/03', views: 45600, likes: 3450, comments: 567, shares: 289, followers: 2680, revenue: 156.3 },
  { date: '04/04', views: 23400, likes: 1780, comments: 312, shares: 145, followers: 2750, revenue: 89.4 },
  { date: '04/05', views: 67800, likes: 5230, comments: 890, shares: 456, followers: 3120, revenue: 234.5 },
  { date: '04/06', views: 34500, likes: 2670, comments: 445, shares: 223, followers: 3280, revenue: 123.7 },
  { date: '04/07', views: 89200, likes: 6780, comments: 1230, shares: 678, followers: 3890, revenue: 345.6 },
  { date: '04/08', views: 56700, likes: 4320, comments: 678, shares: 345, followers: 4120, revenue: 198.9 },
  { date: '04/09', views: 43200, likes: 3120, comments: 534, shares: 267, followers: 4350, revenue: 156.7 },
  { date: '04/10', views: 78900, likes: 5890, comments: 987, shares: 534, followers: 4780, revenue: 278.4 },
  { date: '04/11', views: 34500, likes: 2560, comments: 423, shares: 212, followers: 4920, revenue: 134.5 },
  { date: '04/12', views: 98700, likes: 7890, comments: 1456, shares: 789, followers: 5560, revenue: 412.3 },
  { date: '04/13', views: 123400, likes: 9870, comments: 1890, shares: 967, followers: 6340, revenue: 567.8 },
  { date: '04/14', views: 87600, likes: 6540, comments: 1120, shares: 567, followers: 6780, revenue: 345.2 },
];

const metrics = [
  { key: 'views',     label: '播放量', color: '#7c5cfc', icon: '👁'  },
  { key: 'likes',     label: '点赞数', color: '#f43f5e', icon: '❤️'  },
  { key: 'comments',  label: '评论数', color: '#f59e0b', icon: '💬'  },
  { key: 'shares',    label: '分享数', color: '#10b981', icon: '🔗'  },
  { key: 'followers', label: '粉丝数', color: '#3b82f6', icon: '👥'  },
  { key: 'revenue',   label: '收入($)', color: '#a855f7', icon: '💰' },
];

const insights = [
  { icon: '📈', title: '最佳发布时间', desc: '周三和周日播放量最高，建议集中在这两天发布' },
  { icon: '🎯', title: '内容类型建议', desc: '产品对比类视频互动率最高，建议增加至40%占比' },
  { icon: '💡', title: '增长机会', desc: '近7天粉丝增速加快，趁势推出系列内容巩固涨粉' },
  { icon: '⚡', title: '变现优化', desc: '单均收入$24.5高于行业均值，可提高发布频率' },
];

const fmt = (v: number, isRevenue = false) =>
  isRevenue ? `$${v.toFixed(1)}` : v >= 10000 ? `${(v / 1000).toFixed(1)}K` : v.toLocaleString();

export default function DashboardPage() {
  const [data, setData] = useState<DataRow[]>(demoData);
  const [isDemo, setIsDemo] = useState(true);
  const [activeKey, setActiveKey] = useState('views');

  const parseCSV = (text: string) => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) return;
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const rows: DataRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const vals = lines[i].split(',').map(v => v.trim());
      const row: any = {};
      headers.forEach((h, j) => { row[h] = isNaN(Number(vals[j])) ? vals[j] : Number(vals[j]); });
      row.date = row.date || row['日期'] || `Day ${i}`;
      row.views = row.views || row['播放量'] || 0;
      row.likes = row.likes || row['点赞'] || 0;
      row.comments = row.comments || row['评论'] || 0;
      row.shares = row.shares || row['分享'] || 0;
      row.followers = row.followers || row['粉丝数'] || 0;
      row.revenue = row.revenue || row['收入'] || 0;
      rows.push(row as DataRow);
    }
    if (rows.length > 0) { setData(rows); setIsDemo(false); }
  };

  const handleFile = (file: File) => {
    const r = new FileReader();
    r.onload = e => { if (e.target?.result) parseCSV(e.target.result as string); };
    r.readAsText(file);
  };

  // Summary cards from latest data
  const summaryCards = useMemo(() => {
    const last = data[data.length - 1];
    const prev = data.length > 1 ? data[data.length - 2] : last;
    return metrics.map(m => {
      const cur = Number(last[m.key]) || 0;
      const pre = Number(prev[m.key]) || 0;
      const chg = pre > 0 ? ((cur - pre) / pre) * 100 : 0;
      const total = data.reduce((s, r) => s + (Number(r[m.key]) || 0), 0);
      return { ...m, cur, chg, total };
    });
  }, [data]);

  // Bar chart
  const chartMax = useMemo(() => Math.max(...data.map(d => Number(d[activeKey]) || 0)), [data, activeKey]);
  const activeMeta = metrics.find(m => m.key === activeKey)!;

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '36px 24px 60px' }}>

      {/* ── PAGE HEADER ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--color-foreground)', marginBottom: '4px' }}>账号数据看板</h1>
          <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
            {isDemo ? '📊 演示数据 — 上传 CSV 文件查看你的真实账号数据' : `✅ 已导入 ${data.length} 天数据`}
          </p>
        </div>
        <label className="btn-primary" style={{ fontSize: '13px', padding: '10px 18px', cursor: 'pointer', flexShrink: 0 }}
          onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          导入 CSV
          <input type="file" accept=".csv" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
        </label>
      </div>

      {/* ── 6 METRIC CARDS ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '12px', marginBottom: '24px' }}>
        {summaryCards.map((m, i) => (
          <motion.div key={m.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            onClick={() => setActiveKey(m.key)}
            style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${activeKey === m.key ? m.color + '50' : 'rgba(255,255,255,0.07)'}`, borderRadius: '14px', padding: '16px', cursor: 'pointer', transition: 'all 0.2s',
              boxShadow: activeKey === m.key ? `0 4px 16px ${m.color}12` : 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span style={{ fontSize: '18px' }}>{m.icon}</span>
              <span style={{ fontSize: '11px', fontWeight: 600, color: m.chg >= 0 ? '#10b981' : '#f43f5e' }}>
                {m.chg >= 0 ? '↑' : '↓'}{Math.abs(m.chg).toFixed(1)}%
              </span>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--color-muted)', marginBottom: '3px' }}>{m.label}</p>
            <p style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-foreground)', lineHeight: 1 }}>
              {fmt(m.cur, m.key === 'revenue')}
            </p>
          </motion.div>
        ))}
      </div>

      {/* ── CHART + AI INSIGHTS ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '16px', marginBottom: '20px' }}>

        {/* Bar Chart */}
        <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-foreground)' }}>{activeMeta.icon} {activeMeta.label}趋势</h3>
            <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>最近 {data.length} 天</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '160px' }}>
            {data.map((d, i) => {
              const v = Number(d[activeKey]) || 0;
              const pct = chartMax > 0 ? (v / chartMax) * 100 : 0;
              return (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', height: '100%', justifyContent: 'flex-end' }}>
                  <motion.div title={String(v)} initial={{ height: 0 }} animate={{ height: `${pct}%` }} transition={{ duration: 0.5, delay: i * 0.03 }}
                    style={{ width: '100%', borderRadius: '4px 4px 0 0', minHeight: '3px', background: activeMeta.color, opacity: 0.75, cursor: 'default', transition: 'opacity 0.15s' }}
                    onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
                    onMouseLeave={e => (e.currentTarget.style.opacity = '0.75')} />
                  <span style={{ fontSize: '9px', color: 'rgba(255,255,255,0.25)', transform: 'rotate(-30deg)', display: 'block', whiteSpace: 'nowrap' }}>{d.date}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* AI Insights */}
        <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '20px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-foreground)', marginBottom: '14px' }}>🤖 AI 运营建议</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {insights.map((ins, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.08 }}
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '10px', padding: '11px 12px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <span style={{ fontSize: '16px', flexShrink: 0 }}>{ins.icon}</span>
                <div>
                  <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-foreground)', marginBottom: '2px' }}>{ins.title}</p>
                  <p style={{ fontSize: '11px', color: 'var(--color-muted)', lineHeight: 1.6 }}>{ins.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* ── DATA TABLE ── */}
      <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-foreground)' }}>📋 明细数据</h3>
          <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>共 {data.length} 条记录</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <th style={{ textAlign: 'left', padding: '10px 16px', color: 'var(--color-muted)', fontWeight: 500 }}>日期</th>
                {metrics.map(m => (
                  <th key={m.key} style={{ textAlign: 'right', padding: '10px 16px', color: m.key === activeKey ? m.color : 'var(--color-muted)', fontWeight: 500, cursor: 'pointer' }} onClick={() => setActiveKey(m.key)}>
                    {m.icon} {m.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.slice().reverse().map((row, i) => (
                <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.15s' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                  <td style={{ padding: '10px 16px', color: 'var(--color-muted)', fontFamily: 'monospace' }}>{row.date}</td>
                  {metrics.map(m => (
                    <td key={m.key} style={{ textAlign: 'right', padding: '10px 16px', color: m.key === activeKey ? 'var(--color-foreground)' : 'rgba(255,255,255,0.55)', fontWeight: m.key === activeKey ? 600 : 400 }}>
                      {fmt(Number(row[m.key]), m.key === 'revenue')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
