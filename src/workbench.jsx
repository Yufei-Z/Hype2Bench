import React, { useState } from 'react'
import {
  Layers,
  LayoutDashboard,
  ClipboardList,
  Pencil,
  ArrowUpRight,
  Clapperboard,
  Columns3,
  Table2,
  Expand,
  LoaderCircle,
  SquareTerminal,
  ChevronRight,
  RefreshCw,
  Globe,
  AlertCircle,
  ChartNoAxesColumn,
  ArrowRight,
} from 'lucide-react'
import { active, score, format, duration } from './utils.js'
import { label, Logo, View, srcOf, material } from './ui.jsx'

export function Source({ item, open }) {
  const [n, setN] = useState(0),
    files = material(item),
    desc = item.source.text
  return (
    <section className="panel source">
      <header>
        <h2>
          <Clapperboard />
          社媒 Demo
        </h2>
        <button className="bare" onClick={() => open('source')}>
          原帖详情
          <ArrowUpRight />
        </button>
      </header>
      <div className={'media ' + (!files.length ? 'plain' : '')}>
        {files.length ? <View src={files[n]} title="参考成品" /> : <div>{desc}</div>}
        {files.length > 1 && (
          <div className="pages">
            {files.map((f, i) => (
              <button key={f} onClick={() => setN(i)} className={n === i ? 'selected' : ''}>
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="post">
        {item.sample || /\/\/(www\.)?(twitter|x)\.com\//.test(item.source.url) ? (
          <span className="xmark">𝕏</span>
        ) : (
          <Globe />
        )}
        <span>
          {files.length
            ? desc || item.source.url || '本地上传的参考素材'
            : item.source.url || '手动导入的帖子正文'}
        </span>
      </div>
    </section>
  )
}
export function Instructions({ item, open, act }) {
  const [rubric, set] = useState(false),
    t = item.task,
    job = item.extraction
  return (
    <section className="panel rules">
      <header>
        <div className="tabs">
          <button className={!rubric ? 'on' : ''} onClick={() => set(false)}>
            <ClipboardList />
            题目要求
          </button>
          <button className={rubric ? 'on' : ''} onClick={() => set(true)}>
            <ChartNoAxesColumn />
            Rubric {t && <small>{t.rubric.length}</small>}
          </button>
        </div>
        {t && !active(job) && (
          <button className="bare" onClick={() => open('edit')}>
            <Pencil />
            编辑
          </button>
        )}
      </header>
      <div className="scroll">
        {active(job) ? (
          <div className="middle">
            <LoaderCircle className="spin" />
            Codex CLI 正在提取题目和 Rubric<p>原帖和素材已保存，可以先切换到其他题目。</p>
            <button onClick={() => act('cancel', { job: job.id })}>取消提取</button>
          </div>
        ) : (
          <>
            {job && job.state !== 'done' && (
              <div className="error">
                {job.error || label[job.state]}
                <div className="row">
                  <button onClick={() => open('revise')}>修改素材</button>
                  <button onClick={() => act('extract', { id: item.id, model: job.model })}>重新提取</button>
                </div>
              </div>
            )}
            {t &&
              (rubric ? (
                <>
                  <div className="between">
                    <h3>评分细则</h3>
                    <strong className="accent">共 100 分</strong>
                  </div>
                  {t.rubric.map((r, i) => (
                    <div className="criterion" key={i}>
                      <b>{r.name}</b>
                      <b className="accent">{r.weight} 分</b>
                      <p>{r.check}</p>
                    </div>
                  ))}
                </>
              ) : (
                <>
                  <h3>任务描述</h3>
                  <p className="text">{t.prompt}</p>
                  <h3>核心要求</h3>
                  {t.requirements.map((req, i) => (
                    <div className="req" key={i}>
                      <em>{i + 1}</em>
                      {req}
                    </div>
                  ))}
                </>
              ))}
          </>
        )}
      </div>
      <footer>
        <span>
          <SquareTerminal />
          {item.sample ? 'Codex CLI · 示例题目' : format(job?.model || 'Codex CLI') + ' · Codex CLI'}
        </span>
        <button className="bare" disabled={active(job)} onClick={() => open('revise')}>
          <RefreshCw />
          重新提取
        </button>
      </footer>
    </section>
  )
}
export function ModelLabel({ run: r }) {
  return (
    <strong className="model">
      <Logo id={r.client} />
      {format(r.model)}
    </strong>
  )
}
export function Points({ r }) {
  return (
    <span className="points">
      {score(r) ?? '–'}
      <small> / 100</small>
    </span>
  )
}
export function Compare({ item, data, open, act }) {
  const [table, set] = useState(false),
    [filter, choose] = useState('all')
  const real = item.runs.filter((r) => !r.sample)
  const demos = item.runs.filter((r) => r.sample)
  const mixed = real.length > 0 && demos.length > 0
  const list =
    !real.length || filter === 'demo'
      ? demos
      : real.filter((r) => filter === 'all' || Number(filter) === r.version)
  const versions = [...new Set(real.map((r) => r.version))]
  const task = (r) => r.task || data.original
  const retry = (r) =>
    act('run', { id: item.id, version: item.version, entries: [{ client: r.client, model: r.model }] })
  const groups = [...new Set(list.map((r) => r.version))].sort((a, b) => b - a)
  return (
    <section className="compare">
      <header>
        <h2>
          <Columns3 />
          模型对比 <small>{list.length}</small>
        </h2>
        <div className="row">
          {(mixed || versions.length > 1) && (
            <select value={filter} onChange={(e) => choose(e.target.value)}>
              <option value="all">全部实测</option>
              {mixed && <option value="demo">演示记录</option>}
              {versions.map((v) => (
                <option key={v} value={v}>
                  v{v}
                </option>
              ))}
            </select>
          )}
          <div className="toggle">
            <button className={!table ? 'on' : ''} onClick={() => set(false)}>
              <LayoutDashboard />
              并排预览
            </button>
            <button className={table ? 'on' : ''} onClick={() => set(true)}>
              <Table2 />
              评分表
            </button>
          </div>
        </div>
      </header>
      {!list.length ? (
        <div className="empty">
          <Layers />
          <b>还没有模型成品</b>
          <p>选择本地模型运行后，成品会自动出现在这里。</p>
          <button onClick={() => open('run')} disabled={!item.task || active(item.extraction)}>
            选择模型
            <ArrowRight />
          </button>
        </div>
      ) : table ? (
        groups.map((v) => {
          const rows = list.filter((r) => r.version === v).sort((a, b) => (score(b) ?? -1) - (score(a) ?? -1))
          return (
            <div key={v} className="panel table">
              <table>
                <thead>
                  <tr>
                    <th>模型 · v{v}</th>
                    {task(rows[0]).rubric.map((a, i) => (
                      <th key={i}>
                        {a.name} <small>/{a.weight}</small>
                      </th>
                    ))}
                    <th>总分</th>
                    <th>状态</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <ModelLabel run={r} />
                      </td>
                      {task(r).rubric.map((a, i) => (
                        <td key={i}>{r.scores?.[i]?.points ?? '–'}</td>
                      ))}
                      <td>
                        <Points r={r} />
                      </td>
                      <td>{r.sample ? '示例' : active(r.grading) ? '评分中' : label[r.state]}</td>
                      <td>
                        <button
                          className="bare"
                          onClick={() => open('result', r)}
                          disabled={r.state !== 'done'}
                        >
                          详情
                          <ChevronRight />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        })
      ) : (
        <div className={'grid n' + list.length}>
          {list.map((r) => (
            <section key={r.id} className="panel result">
              <header>
                <ModelLabel run={r} />
                {r.sample ? <span className="tag">示例</span> : <small>v{r.version}</small>}
                <div className="spacer" />
                {r.scores && <Points r={r} />}
                <button
                  className="icon"
                  title="查看成品"
                  onClick={() => open('result', r)}
                  disabled={r.state !== 'done'}
                >
                  <Expand />
                </button>
              </header>
              {r.state === 'done' ? (
                <>
                  <div className="preview">
                    <View title={r.model} src={srcOf(r)} />
                  </div>
                  <footer>
                    <span title={r.grading?.error}>
                      {r.sample
                        ? '演示成品'
                        : active(r.grading)
                          ? 'Codex 评分中…'
                          : r.grading?.state === 'error' && !r.scores
                            ? '评分失败'
                            : r.upload === 'error'
                              ? '上传失败'
                              : r.upload === 'sending'
                                ? '上传中…'
                                : (r.upload === 'done' ? '已上传' : '已收录') + ' · ' + duration(r)}
                    </span>
                    <button className="bare" onClick={() => open('result', r)}>
                      {r.scores ? '评分详情' : '预览与评分'}
                      <ChevronRight />
                    </button>
                  </footer>
                </>
              ) : (
                <div className="middle pending">
                  {active(r) ? <LoaderCircle className="spin" /> : <AlertCircle />}
                  {label[r.state]}
                  {r.started ? ' · ' + duration(r) : ''}
                  <p>{r.error}</p>
                  {active(r) ? (
                    <button onClick={() => act('cancel', { job: r.id })}>取消运行</button>
                  ) : (
                    <button disabled={r.version !== item.version} onClick={() => retry(r)}>
                      重新运行
                    </button>
                  )}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
      {list.some((r) => r.sample) && <p className="note">示例成品与分数仅用于演示，不代表模型的实际表现。</p>}
    </section>
  )
}
