'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const navItems = [
  {
    href: '/',
    label: '上传分析',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="17 8 12 3 7 8"/>
        <line x1="12" y1="3" x2="12" y2="15"/>
      </svg>
    ),
    matchPaths: ['/', '/analyze'],
  },
  {
    href: '/library',
    label: '脚本库',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
      </svg>
    ),
    matchPaths: ['/library'],
  },
  {
    href: '/dashboard',
    label: '数据看板',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 20V10"/>
        <path d="M12 20V4"/>
        <path d="M6 20v-6"/>
      </svg>
    ),
    matchPaths: ['/dashboard'],
  },
];

export default function Navigation() {
  const pathname = usePathname();
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number } | null>(null);

  const isAnalyzePage = pathname.startsWith('/analyze/');

  useEffect(() => {
    if (isAnalyzePage) {
      try {
        const stored = sessionStorage.getItem('uploadedVideo');
        if (stored) {
          const info = JSON.parse(stored);
          setFileInfo({ name: info.fileName, size: info.fileSize });
        }
      } catch {}
    }
  }, [isAnalyzePage]);

  const isActive = (item: typeof navItems[0]) => {
    return item.matchPaths.some(p =>
      p === '/' ? pathname === '/' : pathname.startsWith(p)
    );
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-border" style={{ background: 'rgba(3, 7, 18, 0.85)', backdropFilter: 'blur(20px)' }}>
      <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-accent/25 group-hover:shadow-accent/40 transition-shadow" style={{ background: '#7c5cfc' }}>
            V
          </div>
          <div>
            <span className="font-bold text-lg text-foreground tracking-tight">ViralBreaker</span>
            <span className="text-xs text-muted block -mt-1">爆款解码器</span>
          </div>
        </Link>

        {/* Right Side: Nav Links + File Info */}
        <div className="flex items-center gap-4">
          {isAnalyzePage && fileInfo && (
            <span className="text-xs text-muted">
              {fileInfo.name} · {(fileInfo.size / 1024 / 1024).toFixed(2)} MB
            </span>
          )}
          <div className="flex items-center gap-1">
            {navItems.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link ${isActive(item) ? 'active' : ''}`}
              >
                {item.icon}
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
