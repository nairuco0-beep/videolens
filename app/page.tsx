'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

export default function HomePage() {
  const router = useRouter();
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fileName, setFileName] = useState('');
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'analyzing' | 'done' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [analysisStep, setAnalysisStep] = useState(0);
  const [tiktokLink, setTiktokLink] = useState('');

  const steps = ['上传视频', '营销策略', '分镜拆解', 'AI提示词', '语音脚本'];
  const uploadStepLabel = uploadStatus === 'uploading' ? '视频上传中...' :
    uploadStatus === 'analyzing' ? `AI分析中 · ${steps[Math.min(analysisStep + 1, 4)]}` : '';

  const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback(() => setIsDragging(false), []);
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  }, []);
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) handleFile(e.target.files[0]);
  }, []);

  const handleFile = async (file: File) => {
    const valid = ['video/mp4', 'video/quicktime', 'video/webm'];
    if (!valid.includes(file.type)) {
      setErrorMsg('请上传 MP4、MOV 或 WebM 格式'); setUploadStatus('error');
      setTimeout(() => setUploadStatus('idle'), 3000); return;
    }
    if (file.size > 500 * 1024 * 1024) {
      setErrorMsg('视频不能超过 500MB'); setUploadStatus('error');
      setTimeout(() => setUploadStatus('idle'), 3000); return;
    }

    setFileName(file.name); setIsUploading(true); setUploadStatus('uploading');
    setUploadProgress(3); setAnalysisStep(0);

    const blobUrl = URL.createObjectURL(file);

    try {
      // ── STEP 1: Get Gemini API key from server ──
      const keyRes = await fetch('/api/gemini-key');
      if (!keyRes.ok) {
        throw new Error('API Key 未配置，请在 Vercel 环境变量中设置 GEMINI_API_KEY');
      }
      const { apiKey } = await keyRes.json();

      // ── STEP 2: Check if this file was already uploaded to Gemini (skip re-upload) ──
      const cacheKey = `gemini_file_${file.name}_${file.size}`;
      const cachedUri = sessionStorage.getItem(cacheKey);
      let geminiFile: { uri: string; name: string; mimeType: string } | null = null;

      if (cachedUri) {
        try {
          const parsed = JSON.parse(cachedUri);
          // Verify the file still exists on Gemini
          const checkRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/${parsed.name}?key=${apiKey}`
          );
          const checkData = await checkRes.json();
          if (checkData.state === 'ACTIVE') {
            geminiFile = parsed;
            console.log('[upload] Reusing cached Gemini file:', parsed.uri);
            setUploadProgress(70);
          } else {
            // File expired or not active, re-upload
            sessionStorage.removeItem(cacheKey);
            geminiFile = null as any;
          }
        } catch {
          sessionStorage.removeItem(cacheKey);
          geminiFile = null as any;
        }
      }

      // ── STEP 3: Upload to Gemini if needed (with retry on 429) ──
      if (!geminiFile) {
        const fileBuffer = await file.arrayBuffer();
        const fileBytes = new Uint8Array(fileBuffer);
        setUploadProgress(10);

        const boundary = `gem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const encoder = new TextEncoder();
        const metaJson = JSON.stringify({ file: { displayName: file.name } });
        const headerBytes = encoder.encode(
          `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metaJson}\r\n--${boundary}\r\nContent-Type: ${file.type}\r\n\r\n`
        );
        const footerBytes = encoder.encode(`\r\n--${boundary}--`);

        const multipartBody = new Uint8Array(headerBytes.byteLength + fileBytes.byteLength + footerBytes.byteLength);
        multipartBody.set(headerBytes, 0);
        multipartBody.set(fileBytes, headerBytes.byteLength);
        multipartBody.set(footerBytes, headerBytes.byteLength + fileBytes.byteLength);

        // Upload with retry: if 429 → wait 15s and retry once
        const doUpload = () => new Promise<{ uri: string; name: string; mimeType: string }>(
          (resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.upload.onprogress = (e) => {
              if (e.lengthComputable) {
                setUploadProgress(10 + Math.round((e.loaded / e.total) * 50)); // 10→60%
              }
            };
            xhr.onload = () => {
              if (xhr.status === 200) {
                try {
                  const d = JSON.parse(xhr.responseText);
                  if (d.file?.uri) {
                    resolve({ uri: d.file.uri, name: d.file.name, mimeType: d.file.mimeType || file.type });
                  } else {
                    reject(new Error(`Gemini 响应缺少 URI: ${xhr.responseText.substring(0, 120)}`));
                  }
                } catch {
                  reject(new Error(`Gemini 响应解析失败: ${xhr.responseText.substring(0, 80)}`));
                }
              } else {
                let errMsg = '';
                try { errMsg = JSON.parse(xhr.responseText)?.error?.message || ''; } catch {}
                const code = xhr.status;
                if (code === 429) {
                  reject(new Error(`QUOTA_429:${errMsg || 'Rate limit exceeded'}`));
                } else {
                  reject(new Error(errMsg || `Gemini 上传失败 (HTTP ${code})`));
                }
              }
            };
            xhr.onerror = () => reject(new Error('网络错误，请检查网络连接'));
            xhr.open('POST', `https://generativelanguage.googleapis.com/upload/v1beta/files?uploadType=multipart&key=${apiKey}`);
            xhr.setRequestHeader('Content-Type', `multipart/related; boundary=${boundary}`);
            xhr.send(multipartBody.buffer);
          }
        );

        try {
          geminiFile = await doUpload();
        } catch (upErr: any) {
          const upMsg = String(upErr?.message || '');
          if (upMsg.startsWith('QUOTA_429')) {
            // 429 rate limit — wait 15s and retry once
            setUploadProgress(55);
            setErrorMsg('');
            setUploadStatus('uploading');
            console.warn('[upload] 429 quota hit, waiting 15s before retry...');
            await new Promise(r => setTimeout(r, 15000));
            setUploadProgress(8);
            geminiFile = await doUpload(); // retry once — if fails again, throw
          } else {
            throw upErr;
          }
        }

        // Cache the uploaded file URI for reuse
        sessionStorage.setItem(cacheKey, JSON.stringify(geminiFile));
      }

      // ── STEP 4: Wait for Gemini to finish processing the video ──
      let pollCount = 0;
      while (pollCount < 30) {
        const checkRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/${geminiFile.name}?key=${apiKey}`
        );
        const checkData = await checkRes.json();
        if (checkData.state === 'ACTIVE') break;
        if (checkData.state === 'FAILED') throw new Error('Gemini 视频处理失败');
        await new Promise(r => setTimeout(r, 3000));
        setUploadProgress(62 + Math.min(pollCount * 2, 8)); // 62→70%
        pollCount++;
      }

      setUploadProgress(72);
      setUploadStatus('analyzing');

      // ── STEP 5: Ask server to run AI analysis using the Gemini fileUri ──
      const iv = setInterval(() => setAnalysisStep(p => {
        const n = Math.min(p + 1, 4);
        setUploadProgress(72 + n * 6); // 78→96%
        return n;
      }), 4000);

      // 90-second timeout
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 90_000);

      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          fileUri: geminiFile.uri,
          mimeType: geminiFile.mimeType || file.type,
          fileName: file.name,
          fileSize: file.size,
        }),
      });
      clearTimeout(timeout);
      clearInterval(iv);

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        throw new Error(errBody.details || errBody.error || `分析服务错误 ${res.status}`);
      }

      const result = await res.json();
      setUploadProgress(100); setUploadStatus('done');
      sessionStorage.setItem('analysisResult', JSON.stringify(result));
      sessionStorage.setItem('uploadedVideo', JSON.stringify({
        id: result.id, fileName: file.name, fileSize: file.size, videoUrl: blobUrl,
      }));
      setTimeout(() => router.push(`/analyze/${result.id}`), 600);

    } catch (err: any) {
      console.error('Upload/analyze failed:', err);
      const msg = String(err?.message || err?.name || '');
      const isAbort = err?.name === 'AbortError' || msg.includes('abort');
      const isQuota = msg.includes('QUOTA_429') || msg.includes('exceeded') || msg.includes('quota');
      setErrorMsg(
        isAbort ? 'AI 分析超时（>90秒），Gemini模型繁忙，请稍等30秒后重试' :
        isQuota ? 'Gemini API 频率限制，请等待1-2分钟后重试（不要连续点击）' :
        msg.includes('API Key') || msg.includes('未配置') ? 'Gemini API Key 未配置，请联系管理员' :
        msg.includes('网络') ? '网络错误，请检查网络连接后重试' :
        msg.includes('处理失败') ? 'Gemini 视频处理失败，请重试' :
        `分析失败：${msg.substring(0, 80)}`
      );
      setUploadStatus('error');
      sessionStorage.setItem('uploadedVideo', JSON.stringify({ id: 'demo-001', fileName: file.name, fileSize: file.size, videoUrl: blobUrl }));
      sessionStorage.removeItem('analysisResult');
      setTimeout(() => { setUploadStatus('idle'); setIsUploading(false); router.push('/analyze/demo-001'); }, 4000);
    }
  };

  // Feature cards
  const features = [
    {
      color: '#7c5cfc',
      icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/></svg>,
      title: '营销策略分析',
      desc: 'AI 拆解视频结构、受众画像、核心卖点、前3秒钩子、情绪曲线和行动号召',
    },
    {
      color: '#3b82f6',
      icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="2" width="20" height="20" rx="2"/><line x1="2" y1="9" x2="22" y2="9"/><line x1="2" y1="15" x2="22" y2="15"/><line x1="9" y1="2" x2="9" y2="22"/><line x1="15" y1="2" x2="15" y2="22"/></svg>,
      title: '智能分镜拆解',
      desc: '逐帧分析镜头类型、运镜手法、心理暗示，点击跳转对应画面',
    },
    {
      color: '#f59e0b',
      icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
      title: 'AI 提示词逆向',
      desc: '基于视频画面自动生成可直接用在 Sora / Kling / MiniMax 的英文提示词',
    },
    {
      color: '#10b981',
      icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
      title: '语音脚本结构化',
      desc: '语音转文字，分段标注钩子/痛点/方案/CTA，提供多版本改编建议',
    },
    {
      color: '#f43f5e',
      icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
      title: '评论热点分析',
      desc: '粘贴评论一键分析提问热词、情感分布、核心痛点，发现下一条选题',
    },
    {
      color: '#a855f7',
      icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>,
      title: '一键生成视频',
      desc: '直接接入 Sora / Kling / MiniMax API，输入提示词一键复刻爆款视频',
    },
  ];

  return (
    <div style={{ minHeight: 'calc(100vh - 64px)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>

      {/* ── HERO ── */}
      <section style={{ width: '100%', maxWidth: '680px', padding: '56px 24px 0', textAlign: 'center' }}>
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          style={{ fontSize: '42px', fontWeight: 800, lineHeight: 1.2, marginBottom: '12px' }}>
          <span className="gradient-text">爆款视频</span>
          <span style={{ color: 'var(--color-foreground)' }}>&nbsp;一键解码</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
          style={{ color: 'var(--color-muted)', fontSize: '15px', lineHeight: 1.6, marginBottom: '32px' }}>
          上传 TikTok 视频，AI 自动解析营销策略、拆解分镜、逆向生成可用提示词
        </motion.p>

        {/* ── UPLOAD ZONE ── */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <div
            onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
            onClick={() => !isUploading && document.getElementById('file-input')?.click()}
            style={{
              border: `2px dashed ${isDragging ? '#7c5cfc' : 'rgba(124,92,252,0.3)'}`,
              borderRadius: '20px',
              padding: '52px 32px',
              background: isDragging ? 'rgba(124,92,252,0.08)' : 'rgba(124,92,252,0.03)',
              cursor: isUploading ? 'default' : 'pointer',
              transition: 'all 0.25s ease',
              textAlign: 'center',
            }}
          >
            <input type="file" id="file-input" accept="video/mp4,video/quicktime,video/webm" style={{ display: 'none' }} onChange={handleFileInput} />

            <AnimatePresence mode="wait">
              {uploadStatus === 'error' && (
                <motion.div key="err" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <p style={{ color: '#f43f5e', fontSize: '15px', fontWeight: 500 }}>⚠️ {errorMsg}</p>
                </motion.div>
              )}
              {isUploading && (
                <motion.div key="prog" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {/* Circular Progress */}
                  <div style={{ position: 'relative', width: '64px', height: '64px', margin: '0 auto 16px' }}>
                    <svg className="animate-spin-slow" width="64" height="64" viewBox="0 0 64 64">
                      <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(124,92,252,0.12)" strokeWidth="3"/>
                      <circle cx="32" cy="32" r="28" fill="none" stroke="#7c5cfc" strokeWidth="3" strokeLinecap="round"
                        strokeDasharray={`${uploadProgress * 1.76} 176`} transform="rotate(-90 32 32)"
                        style={{ transition: 'stroke-dasharray 0.4s ease' }}/>
                    </svg>
                    <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700, color: 'var(--color-foreground)' }}>
                      {Math.round(uploadProgress)}%
                    </span>
                  </div>
                  <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-foreground)', marginBottom: '4px' }}>{fileName}</p>
                  <p style={{ fontSize: '12px', color: 'var(--color-muted)', marginBottom: '14px' }}>
                    {uploadStatus === 'done' ? '✅ 分析完成' : uploadStatus === 'analyzing' ? `🧠 正在${steps[Math.min(analysisStep, 4)]}...` : '📤 上传中...'}
                  </p>
                  <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap' }}>
                    {steps.map((s, i) => (
                      <span key={i} style={{
                        fontSize: '10px', padding: '3px 10px', borderRadius: '8px',
                        background: i < analysisStep ? 'rgba(16,185,129,0.1)' : i === analysisStep && uploadStatus === 'analyzing' ? 'rgba(124,92,252,0.12)' : 'transparent',
                        color: i < analysisStep ? '#10b981' : i === analysisStep && uploadStatus === 'analyzing' ? '#a78bfa' : 'rgba(255,255,255,0.2)',
                      }}>
                        {i < analysisStep ? '✓' : '○'} {s}
                      </span>
                    ))}
                  </div>
                </motion.div>
              )}
              {!isUploading && uploadStatus !== 'error' && (
                <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                    style={{ width: '56px', height: '56px', margin: '0 auto 18px', borderRadius: '14px', background: 'rgba(124,92,252,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#7c5cfc" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="17 8 12 3 7 8"/>
                      <line x1="12" y1="3" x2="12" y2="15"/>
                    </svg>
                  </motion.div>
                  <p style={{ fontSize: '17px', fontWeight: 600, color: 'var(--color-foreground)', marginBottom: '8px' }}>
                    拖拽视频到这里，或 <span className="gradient-text-static" style={{ cursor: 'pointer' }}>点击上传</span>
                  </p>
                  <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>支持 MP4 / MOV / WebM · 最大 500MB</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* TikTok Link Input */}
          <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
            <input
              type="text" value={tiktokLink} onChange={e => setTiktokLink(e.target.value)}
              placeholder="或粘贴 TikTok 视频链接..."
              style={{
                flex: 1, height: '44px', background: 'rgba(255,255,255,0.03)',
                border: '1px solid var(--color-border)', borderRadius: '12px',
                padding: '0 16px', fontSize: '13px', color: 'var(--color-foreground)',
                outline: 'none',
              }}
            />
            <button className="btn-primary" style={{ height: '44px', padding: '0 20px', fontSize: '14px' }}
              onClick={() => router.push('/analyze/demo-001')}>
              分析
            </button>
          </div>
        </motion.div>
      </section>

      {/* ── FEATURES ── */}
      <section style={{ width: '100%', maxWidth: '960px', padding: '60px 24px 60px' }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <p style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '3px' }}>六大 AI 核心能力</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
          {features.map((f, i) => (
            <motion.div key={i}
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.1 + i * 0.07 }}
              style={{
                background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: '16px', padding: '24px', cursor: 'default',
                transition: 'all 0.25s ease',
              }}
              whileHover={{ y: -3, borderColor: `${f.color}30` }}>
              <div style={{ color: f.color, marginBottom: '14px', opacity: 0.85 }}>{f.icon}</div>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-foreground)', marginBottom: '8px' }}>{f.title}</h3>
              <p style={{ fontSize: '12px', color: 'var(--color-muted)', lineHeight: 1.7 }}>{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
