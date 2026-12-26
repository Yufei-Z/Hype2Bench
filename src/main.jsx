import { spec } from '../shared/tasks.js'
import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard,
  Library,
  Boxes,
  Plus,
  Download,
  Play,
  CalendarDays,
  LoaderCircle,
} from 'lucide-react'
import { api, active, date, download } from './utils.js'
import './style.css'
import { Source, Instructions, Compare } from './workbench.jsx'
import { SourceModal, Create } from './source.jsx'
import { Editor, Run, Result } from './evaluation.jsx'
import { Models, LibraryPage } from './library.jsx'

const iconMap = { work: LayoutDashboard, library: Library, models: Boxes }
function App() {
  const [data, update] = useState(),
    [modal, show] = useState(),
    [notice, notify] = useState(''),
    [route, setRoute] = useState(location.hash.slice(1)),
    timer = useRef(),
    seq = useRef(0)
  function toast(msg) {
    notify(msg)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => notify(''), 5000)
  }
  async function load() {
    const n = ++seq.current
    try {
      const state = await api('state')
      if (seq.current === n) update(state)
    } catch (e) {
      toast(e.message)
    }
  }
  async function act(path, body) {
    try {
      const res = await api(path, body)
      await load()
      return res
    } catch (e) {
      toast(e.message)
    }
  }
  const open = (name, r) => show({ name, id: r?.id }),
    close = () => show(null)
  useEffect(() => {
    load()
    const nav = () => {
      if (location.hash.startsWith('#BF-')) sessionStorage.last = location.hash.slice(1)
      setRoute(location.hash.slice(1))
      close()
      window.scrollTo(0, 0)
    }
    const handle = (e) => {
      if (e.data === 'expand-scene' && e.source === document.querySelector('.source iframe')?.contentWindow)
        open('source')
    }
    if (location.hash.startsWith('#BF-')) sessionStorage.last = location.hash.slice(1)
    window.addEventListener('hashchange', nav)
    window.addEventListener('message', handle)
    return () => {
      window.removeEventListener('hashchange', nav)
      window.removeEventListener('message', handle)
    }
  }, [])
  const running = data?.items.some(
    (i) =>
      active(i.extraction) || i.runs.some((r) => active(r) || active(r.grading) || r.upload === 'sending'),
  )
  useEffect(() => {
    const timer = setInterval(load, running ? 1200 : 12000)
    return () => clearInterval(timer)
  }, [running])
  if (!data) return <div className="middle">{notice || <LoaderCircle className="spin" />}</div>
  const page = ['library', 'models'].includes(route) ? route : 'work',
    item = data.items.find((i) => i.id === route) || data.items[0]
  function go(id) {
    if (id.startsWith('BF-')) sessionStorage.last = id
    location.hash = id
  }
  const props = { data, item, act, close, go, open },
    title = item.task?.title || (active(item.extraction) ? '正在提取题目…' : '待提取题目')
  const dialogs = {
    source: SourceModal,
    run: Run,
    edit: Editor,
    create: Create,
    revise: Create,
    result: Result,
  }
  const Dialog = dialogs[modal?.name]
  return (
    <>
      <nav>
        <div className="container">
          <button className="brand" onClick={() => go('work')}>
            <img src="/mark.svg" />
            Hype2Bench
          </button>
          <div className="navlinks">
            {Object.entries({ work: '工作台', library: '题库', models: '模型管理' }).map(([key, text]) => {
              const Icon = iconMap[key]
              return (
                <button
                  key={key}
                  className={page === key ? 'active' : ''}
                  onClick={() => go(key === 'work' ? sessionStorage.last || data.items[0].id : key)}
                >
                  <Icon />
                  {text}
                </button>
              )
            })}
          </div>
          <div className="spacer" />
          <button className="status" onClick={() => go('models')}>
            <i className={data.clients[0].installed ? '' : 'off'} />
            {data.clients[0].installed ? 'Codex CLI 已检测' : '未检测到 Codex'}
          </button>
          <button className="primary" onClick={() => open('create')}>
            <Plus />
            新建题目
          </button>
        </div>
      </nav>
      <main className="container">
        {page === 'library' ? (
          <LibraryPage {...props} />
        ) : page === 'models' ? (
          <Models {...props} />
        ) : (
          <React.Fragment key={item.id}>
            <div className="heading">
              <div>
                <h1>
                  {title}
                  {item.sample && <span className="badge">示例题</span>}
                </h1>
                <div className="meta">
                  <span>{item.id}</span>
                  {item.task && (
                    <>
                      <i />
                      <span>{spec(item.task.kind).name}</span>
                    </>
                  )}
                  <i />
                  <span>v{item.version}</span>
                  <i />
                  <CalendarDays />
                  {date(item.created)}
                </div>
              </div>
              <div className="row">
                <button
                  disabled={!item.task}
                  onClick={() =>
                    download(
                      {
                        id: item.id,
                        version: item.version,
                        source: { url: item.source.url, text: item.source.text },
                        ...item.task,
                        results: item.runs.filter((r) => !r.sample).map(({ file, ...r }) => r),
                        ...(item.sample ? { demoOnly: item.runs.filter((r) => r.sample) } : {}),
                      },
                      item.id + '-' + title,
                    )
                  }
                >
                  <Download />
                  导出题目
                </button>
                <button
                  disabled={!item.task || active(item.extraction)}
                  className="primary"
                  onClick={() => open('run')}
                >
                  <Play className="play" />
                  运行模型
                </button>
              </div>
            </div>
            <div className="pair">
              <Source {...props} />
              <Instructions {...props} />
            </div>
            <Compare {...props} />
          </React.Fragment>
        )}
      </main>
      {Dialog && (
        <Dialog
          {...props}
          item={modal.name === 'create' ? null : item}
          r={item.runs.find((r) => r.id === modal.id)}
        />
      )}
      {notice && (
        <div role="alert" className="toast">
          {notice}
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
