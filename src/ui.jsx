import React, { useState, useEffect } from 'react'
import { SquareTerminal, X } from 'lucide-react'
import { fileType } from './utils.js'

export const label = {
  running: '运行中',
  queued: '排队中',
  cancelled: '已取消',
  error: '运行失败',
  done: '已完成',
}
export function Logo({ id }) {
  if (id === 'claude')
    return (
      <svg width="23" height="23" viewBox="0 0 24 24">
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d="M11 12 10 1 12.7 0.5 13 12"
            fill="#d87551"
            transform={'rotate(' + i * 30 + ' 12 12)'}
          />
        ))}
      </svg>
    )
  if (id !== 'codex') return <SquareTerminal />
  return (
    <svg
      width="23"
      height="23"
      viewBox="-12 -12 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinejoin="round"
    >
      {Array.from({ length: 6 }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + i * 60 + ')'}
          d="M-3.4 1.96V-5.1Q1-8.5 4.2-7.3C8.7-6.2 9.8-1.4 7.6 1.8"
        />
      ))}
    </svg>
  )
}
export function Modal({ title, close, children, large = false }) {
  useEffect(() => {
    const escape = (e) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [close])
  return (
    <div
      className="backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={'modal ' + (large ? 'large' : '')}
      >
        <header>
          <h2>{title}</h2>
          <button className="icon" title="关闭" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </div>
  )
}
function TextAnswer({ src, title }) {
  const [value, set] = useState('载入中…')
  useEffect(() => {
    const controller = new AbortController()
    fetch(src, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw Error('答卷读取失败')
        return res.text()
      })
      .then(set)
      .catch((err) => {
        if (!controller.signal.aborted) set(err.message)
      })
    return () => controller.abort()
  }, [src])
  return (
    <pre className="answer" aria-label={title}>
      {value}
    </pre>
  )
}
export function View({ src, title }) {
  if (src && /\.(py|md)$/.test(src)) return <TextAnswer src={src} title={title} />
  if (!src) return null
  if (src.startsWith('/scene') || src.endsWith('.html'))
    return <iframe title={title} sandbox="allow-scripts" src={src} />
  return fileType(src) === 'video' ? <video controls playsInline src={src} /> : <img alt={title} src={src} />
}
export function srcOf(r) {
  return r.sample ? '/scene.html?style=' + r.sample : '/media/' + r.file
}
export function material(item) {
  return item.sample ? ['/scene.html'] : item.source.files.map((f) => '/media/' + f)
}
