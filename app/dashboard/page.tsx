'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';

// CSV row type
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

// Demo data for display before CSV import
const demoData: DataRow[] = [
  { date: '2025-04-01', views: 12450, likes: 890, comments: 156, shares: 78, followers: 2340, revenue: 45.2 },
  { date: '2025-04-02', views: 18900, likes: 1340, comments: 234, shares: 112, followers: 2410, revenue: 67.8 },
  { date: '2025-04-03', views: 45600, likes: 3450, comments: 567, shares: 289, followers: 2680, revenue: 156.3 },
  { date: '2025-04-04', views: 23400, likes: 1780, comments: 312, shares: 145, followers: 2750, revenue: 89.4 },
  { date: '2025-04-05', views: 67800, likes: 5230, comments: 890, shares: 456, followers: 3120, revenue: 234.5 },
  { date: '2025-04-06', views: 34500, likes: 2670, comments: 445, shares: 223, followers: 3280, revenue: 123.7 },
  { date: '2025-04-07', views: 89200, likes: 6780, comments: 1230, shares: 678, followers: 3890, revenue: 345.6 },
  { date: '2025-04-08', views: 56700, likes: 4320, comments: 678, shares: 345, followers: 4120, revenue: 198.9 },
  { date: '2025-04-09', views: 43200, likes: 3120, comments: 534, shares: 267, followers: 4350, revenue: 156.7 },
  { date: '2025-04-10', views: 78900, likes: 5890, comments: 987, shares: 534, followers: 4780, revenue: 278.4 },
  { date: '2025-04-11', views: 34500, likes: 2560, comments: 423, shares: 212, followers: 4920, revenue: 134.5 },
  { date: '2025-04-12', views: 98700, likes: 7890, comments: 1456, shares: 789, followers: 5560, revenue: 412.3 },
  { date: '2025-04-13', views: 123400, likes: 9870, comments: 1890, shares: 967, followers: 6340, revenue: 567.8 },
  { date: '2025-04-14', views: 87600, likes: 6540, comments: 1120, shares: 567, followers: 6780, revenue: 345.2 },
];

const metricConfigs = [
  { key: 'views', label: '播放量', color: '#7c5cfc', icon: '👁' },
  { key: 'likes', label: '点赞数', color: '#f43f5e', icon: '❤️' },
  { key: 'comments', label: '评论数', color: '#f59e0b', icon: '💬' },
  { key: 'shares', label: '分享数', color: '#10b981', icon: '🔗' },
  { key: 'followers', label: '粉丝数', color: '#3b82f6', icon: '👥' },
  { key: 'revenue', label: '收入($)', color: '#a855f7', icon: '💰' },
];

export default function DashboardPage() {
  const [data, setData] = useState<DataRow[]>(demoData);
  const [isDemo, setIsDemo] = useState(true);
  const [activeMetric, setActiveMetric] = useState('views');
  const [dragOver, setDragOver] = useState(false);

  // Parse CSV
  const parseCSV = (text: string) => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) return;
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const rows: DataRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      if (values.length >= headers.length) {
        const row: any = {};
        headers.forEach((h, j) => {
          const val = values[j];
          row[h] = isNaN(Number(val)) ? val : Number(val);
        });
        row.date = row.date || row['日期'] || `Day ${i}`;
        row.views = row.views || row['播放量'] || row['观看量'] || 0;
        row.likes = row.likes || row['点赞'] || row['点赞数'] || 0;
        row.comments = row.comments || row['评论'] || row['评论数'] || 0;
        row.shares = row.shares || row['分享'] || row['分享数'] || 0;
        row.followers = row.followers || row['粉丝'] || row['粉丝数'] || 0;
        row.revenue = row.revenue || row['收入'] || 0;
        rows.push(row as DataRow);
      }
    }
    if (rows.length > 0) { setData(rows); setIsDemo(false); }
  };

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => { if (e.target?.result) parseCSV(e.target.result as string); };
    reader.readAsText(file);
  };

  // Calculate metrics
  const metrics = useMemo(() => {
    const latest = data[data.length - 1];
    const prev = data.length > 1 ? data[data.length - 2] : latest;
    return metricConfigs.map(m => {
      const current = Number(latest[m.key]) || 0;
      const previous = Number(prev[m.key]) || 0;
      const change = previous > 0 ? ((current - previous) / previous) * 100 : 0;
      const total = data.reduce((sum, row) => sum + (Number(row[m.key]) || 0), 0);
      return { ...m, current, change, total };
    });
  }, [data]);

  // Simple bar chart data
  const chartData = useMemo(() => {
    const max = Math.max(...data.map(d => Number(d[activeMetric]) || 0));
    return data.map(d => ({
      date: d.date.split('-').slice(1).join('/'),
      value: Number(d[activeMetric]) || 0,
      pct: max > 0 ? ((Number(d[activeMetric]) || 0) / max) * 100 : 0,
    }));
  }, [data, activeMetric]);

  const activeConfig = metricConfigs.find(m => m.key === activeMetric)!;

  // AI Insights
  const insights = [
    { icon: '📈', title: '最佳发布时间', desc: '周三和周日的播放量最高，建议在这两天集中发布内容' },
    { icon: '🎯', title: '内容类型建议', desc: '产品对比类视频互动率最高，建议增加此类内容占比至40%' },
    { icon: '💡', title: '增长机会', desc: '近7天粉丝增速加快，建议趁势推出系列内容巩固涨粉趋势' },
    { icon: '⚡', title: '变现优化', desc: '单均收入$24.5，高于行业均值。可尝试提高发布频率至每日2条' },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-foreground">账号数据看板</h1>
          <p className="text-xs text-muted mt-1">
            {isDemo ? '📊 演示数据 — 上传CSV查看你的真实数据' : `✅ 已导入 ${data.length} 天数据`}
          </p>
        </div>
        <div className="flex gap-2">
          <label className={`btn-primary text-sm cursor-pointer ${dragOver ? 'ring-2 ring-accent' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); if (e.dataTransfer.files[0]) handleFileUpload(e.dataTransfer.files[0]); }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            导入CSV
            <input type="file" accept=".csv" className="hidden" onChange={e => e.target.files?.[0] && handleFileUpload(e.target.files[0])} />
          </label>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {metrics.map((m, i) => (
          <motion.div key={m.key} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className={`metric-card cursor-pointer ${activeMetric === m.key ? 'border-accent/40 shadow-lg shadow-accent/5' : ''}`}
            onClick={() => setActiveMetric(m.key)}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-lg">{m.icon}</span>
              <span className={`text-[10px] font-semibold ${m.change >= 0 ? 'text-success' : 'text-danger'}`}>
                {m.change >= 0 ? '↑' : '↓'} {Math.abs(m.change).toFixed(1)}%
              </span>
            </div>
            <p className="text-xs text-muted">{m.label}</p>
            <p className="text-lg font-bold text-foreground">{m.current >= 1000 ? `${(m.current / 1000).toFixed(1)}K` : m.current.toFixed(m.key === 'revenue' ? 1 : 0)}</p>
          </motion.div>
        ))}
      </div>

      {/* Chart + Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        {/* Bar Chart */}
        <div className="lg:col-span-2 glass-card p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">{activeConfig.icon} {activeConfig.label}趋势</h3>
          <div className="flex items-end gap-1.5 h-48">
            {chartData.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                <span className="text-[9px] text-muted opacity-0 group-hover:opacity-100 transition-opacity">
                  {d.value >= 1000 ? `${(d.value / 1000).toFixed(1)}K` : d.value}
                </span>
                <motion.div initial={{ height: 0 }} animate={{ height: `${d.pct}%` }}
                  transition={{ duration: 0.5, delay: i * 0.03 }}
                  className="w-full rounded-t-md min-h-[4px] transition-colors"
                  style={{ background: activeConfig.color, opacity: 0.7 }}
                  onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
                  onMouseLeave={e => (e.currentTarget.style.opacity = '0.7')} />
                <span className="text-[8px] text-muted/60 -rotate-45 origin-left">{d.date}</span>
              </div>
            ))}
          </div>
        </div>

        {/* AI Insights */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-foreground mb-3">🤖 AI 运营建议</h3>
          <div className="space-y-3">
            {insights.map((insight, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.1 }}
                className="p-3 rounded-lg border border-border hover:border-accent/20 transition-colors">
                <div className="flex items-start gap-2">
                  <span className="text-sm">{insight.icon}</span>
                  <div><p className="text-xs font-semibold text-foreground mb-0.5">{insight.title}</p><p className="text-[11px] text-muted leading-relaxed">{insight.desc}</p></div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-border">
          <h3 className="text-sm font-semibold text-foreground">📋 详细数据</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left p-3 text-muted font-medium">日期</th>
                {metricConfigs.map(m => <th key={m.key} className="text-right p-3 text-muted font-medium">{m.icon} {m.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.slice().reverse().map((row, i) => (
                <tr key={i} className="border-b border-border/50 hover:bg-surface-hover transition-colors">
                  <td className="p-3 text-foreground font-mono">{row.date}</td>
                  {metricConfigs.map(m => (
                    <td key={m.key} className="text-right p-3 text-foreground">
                      {Number(row[m.key]) >= 1000 ? `${(Number(row[m.key]) / 1000).toFixed(1)}K` : Number(row[m.key]).toFixed(m.key === 'revenue' ? 2 : 0)}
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
