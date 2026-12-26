import { kinds } from '../shared/tasks.js'
import React, { useState } from 'react'
import { LoaderCircle, SquareTerminal, X, ImagePlus, ExternalLink } from 'lucide-react'
import { api, format, fileType, upload } from './utils.js'
import { Modal, View, material } from './ui.jsx'

export function SourceModal({ item, close }) {
  const [index, select] = useState(0),
    files = material(item)
  return (
    <Modal title="原帖与参考成品" close={close} large>
      <div className="body">
        {files.length > 0 && (
          <div className="viewer">
            <View src={files[index]} title="社媒成品" />
          </div>
        )}
        {files.length > 1 && (
          <div className="row">
            {files.map((f, i) => (
              <button key={f} className={i === index ? 'primary' : ''} onClick={() => select(i)}>
                素材 {i + 1}
              </button>
            ))}
          </div>
        )}
        <h3>原帖正文</h3>
        <p className="text">{item.source.text || '仅上传素材'}</p>
        {item.source.url && (
          <a href={item.source.url} rel="noreferrer" target="_blank">
            打开原帖 <ExternalLink />
          </a>
        )}
        {item.task && (
          <>
            <h3>参考成品描述</h3>
            <p>{item.task.reference}</p>
          </>
        )}
        {item.source.frames?.length > 0 && (
          <div className="frames">
            {item.source.frames.map((f) => (
              <img key={f} src={'/media/' + f} />
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}
export function KindSelect({ value, set, auto }) {
  return (
    <div className="between">
      <b>题目类型</b>
      <select aria-label="题目类型" value={value} onChange={(e) => set(e.target.value)}>
        {auto && <option value="auto">自动识别</option>}
        {Object.entries(kinds).map(([id, k]) => (
          <option key={id} value={id}>
            {k.name} · {k.ext.toUpperCase()}
          </option>
        ))}
      </select>
    </div>
  )
}
export function ModelSelect({ data, value, set }) {
  return (
    <select value={value} onChange={(e) => set(e.target.value)}>
      {data.clients[0].models.map((m) => (
        <option key={m} value={m}>
          {format(m)}
        </option>
      ))}
    </select>
  )
}
export function Create({ item, data, close, act, go }) {
  const [url, link] = useState(item?.source.url || ''),
    [text, write] = useState(item?.source.text || ''),
    [files, set] = useState([]),
    [busy, setBusy] = useState(''),
    [error, warn] = useState(''),
    [model, select] = useState(data.clients[0].models[0]),
    [kind, change] = useState(item?.task?.kind || item?.source?.kind || 'auto')
  async function submit() {
    let body = text
    if (!text.trim() && !files.length && !item?.source.files.length) {
      if (!url) return warn('请先填写链接、正文或上传参考素材。')
      setBusy('读取中…')
      try {
        body = (await api('import', { url })).text
        write(body)
      } catch (e) {
        setBusy('')
        return warn(e.message)
      }
    }
    setBusy('正在保存素材…')
    warn('')
    try {
      const assets = files.length
        ? await upload(files)
        : { files: item?.source.files || [], frames: item?.source.frames || [] }
      const result = await act(item && !item.sample ? 'extract' : 'create', {
        source: { url, text: body, kind, ...assets },
        model,
        id: item?.id,
      })
      if (result) {
        go(result.id || item.id)
        close()
      }
    } catch (e) {
      warn(e.message)
    } finally {
      setBusy('')
    }
  }
  function add(input) {
    const next = [...files, ...input]
    if (next.length > 6 || next.filter((f) => fileType(f.name) === 'video').length > 1)
      return warn('最多 6 个文件，其中只可包含一个视频')
    set(next)
    warn('')
  }
  return (
    <Modal title={item ? '重新提取题目' : '从社媒 Demo 新建题目'} close={busy ? () => {} : close}>
      <div className="body form">
        <label>
          原帖链接 <span>选填</span>
        </label>
        <div className="row">
          <input
            type="url"
            placeholder="https://x.com/… 或其他公开网页"
            value={url}
            onChange={(e) => link(e.target.value)}
          />
          <button
            disabled={!url || !!busy}
            onClick={async () => {
              setBusy('读取中…')
              warn('')
              try {
                write((await api('import', { url })).text)
              } catch (e) {
                warn(e.message)
              } finally {
                setBusy('')
              }
            }}
          >
            读取正文
          </button>
        </div>
        <KindSelect auto value={kind} set={change} />
        <label>帖子正文</label>
        <textarea
          value={text}
          placeholder="粘贴帖子、实验数据、数学问题或程序说明…"
          rows="4"
          onChange={(e) => write(e.target.value)}
          onPaste={(e) => {
            if (e.clipboardData.files.length) add(e.clipboardData.files)
          }}
        />
        <label>
          参考成品 <span>{item?.source.files.length ? '重新上传将替换原素材' : '选填'}</span>
        </label>
        <label
          className="drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            add(e.dataTransfer.files)
          }}
        >
          <ImagePlus />
          点击或拖入截图、视频、HTML
          <span>JPG / PNG / WebP / MP4 / MOV / WebM / HTML · 视频自动抽取 6 帧</span>
          <input
            hidden
            multiple
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.webm,.html"
            onChange={(e) => {
              add(e.target.files)
              e.target.value = ''
            }}
          />
        </label>
        {files.map((f, i) => (
          <div className="between" key={i}>
            {f.name}
            <button className="icon" onClick={() => set(files.filter((_, j) => j !== i))}>
              <X />
            </button>
          </div>
        ))}
        <div className="between">
          <b>提取模型 · Codex CLI</b>
          <ModelSelect data={data} value={model} set={select} />
        </div>
        <p className="note">
          正文、图片、视频关键帧和 HTML 源码将交给本机 Codex CLI 分析。
          {item?.sample
            ? '将根据示例正文和新素材创建独立题目。'
            : item && '提取成功后创建新版本，保留已有运行记录。'}
        </p>
        {error && <div className="error">{error}</div>}
      </div>
      <footer>
        <button onClick={close} disabled={!!busy}>
          取消
        </button>
        <button className="primary" disabled={!!busy || !data.clients[0].installed} onClick={submit}>
          {busy ? <LoaderCircle className="spin" /> : <SquareTerminal />}
          {busy || (!data.clients[0].installed ? '未检测到 Codex CLI' : '提取题目与 Rubric')}
        </button>
      </footer>
    </Modal>
  )
}
