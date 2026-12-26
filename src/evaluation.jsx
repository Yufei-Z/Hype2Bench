import React, { useState } from 'react'
import { Plus, Download, Play, LoaderCircle, Check, Trash2 } from 'lucide-react'
import { active, format } from './utils.js'
import { Logo, Modal, View, srcOf } from './ui.jsx'
import { Points } from './workbench.jsx'
import { spec } from '../shared/tasks.js'
import { ModelSelect, KindSelect } from './source.jsx'

export function Editor({ item, close, act }) {
  const [t, set] = useState(item.task)
  const field = (key) => ({ value: t[key], onChange: (e) => set({ ...t, [key]: e.target.value }) })
  const update = (key, i, value) =>
    set({ ...t, [key]: t[key].flatMap((v, j) => (i !== j ? [v] : value === null ? [] : [value])) })
  const total = t.rubric.reduce((n, r) => n + r.weight, 0)
  return (
    <Modal title="编辑题目与 Rubric" close={close}>
      <div className="body form">
        <KindSelect value={t.kind || 'frontend'} set={(kind) => set({ ...t, kind })} />
        <label>题目名称</label>
        <input {...field('title')} />
        <label>任务描述</label>
        <textarea rows="4" {...field('prompt')} />
        <label>核心要求</label>
        {t.requirements.map((v, i) => (
          <div key={i} className="row">
            <textarea rows="2" value={v} onChange={(e) => update('requirements', i, e.target.value)} />
            <button className="icon" onClick={() => update('requirements', i, null)}>
              <Trash2 />
            </button>
          </div>
        ))}
        <button className="bare" onClick={() => set({ ...t, requirements: [...t.requirements, ''] })}>
          <Plus />
          增加要求
        </button>
        <label>参考成品描述</label>
        <textarea rows="3" {...field('reference')} />
        <label>Rubric · {total} / 100 分</label>
        {t.rubric.map((r, i) => (
          <div className="criterion" key={i}>
            <div className="row">
              <input
                placeholder="评分维度"
                value={r.name}
                onChange={(e) => update('rubric', i, { ...r, name: e.target.value })}
              />
              <input
                aria-label="分值"
                type="number"
                value={r.weight}
                onChange={(e) => update('rubric', i, { ...r, weight: Number(e.target.value) })}
              />
              分
              <button className="icon" onClick={() => update('rubric', i, null)}>
                <Trash2 />
              </button>
            </div>
            <textarea
              rows="2"
              placeholder="验收标准"
              value={r.check}
              onChange={(e) => update('rubric', i, { ...r, check: e.target.value })}
            />
          </div>
        ))}
        <button
          className="bare"
          onClick={() => set({ ...t, rubric: [...t.rubric, { name: '', weight: 0, check: '' }] })}
        >
          <Plus />
          增加评分项
        </button>
      </div>
      <footer>
        <span>共 {total} / 100 分</span>
        <button onClick={close}>取消</button>
        <button
          className="primary"
          disabled={total !== 100}
          onClick={async () => {
            if (await act('edit', { id: item.id, version: item.version, task: t })) close()
          }}
        >
          保存为 v{item.version + 1}
        </button>
      </footer>
    </Modal>
  )
}
export function Run({ item, close, data, act }) {
  const [entries, choose] = useState([]),
    [auto, set] = useState(false),
    [judge, select] = useState(data.clients[0].models[0]),
    [busy, wait] = useState(false)
  return (
    <Modal title="运行模型" close={close}>
      <div className="body form">
        <p>
          {item.task.title} · v{item.version}　仅发送题干和核心要求，生成{spec(item.task.kind).format}。
        </p>
        {data.clients
          .filter((c) => c.installed)
          .map((c) => (
            <div key={c.id}>
              <h3 className="model">
                <Logo id={c.id} />
                {c.name}
              </h3>
              <div className="modelGrid">
                {c.models.map((model) => {
                  const has = entries.find((r) => r.client === c.id && r.model === model)
                  return (
                    <button
                      key={model}
                      title={model}
                      className={has ? 'chosen' : ''}
                      onClick={() =>
                        choose(has ? entries.filter((r) => r !== has) : [...entries, { client: c.id, model }])
                      }
                    >
                      <span>{format(model)}</span>
                      {has && <Check />}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        <div className="between">
          <label className="row">
            <input
              type="checkbox"
              checked={auto}
              onChange={(e) => set(e.target.checked)}
              disabled={!data.clients[0].installed}
            />
            完成后用 Codex 初评
          </label>
          {auto && <ModelSelect data={data} value={judge} set={select} />}
        </div>
        <p className="note">
          同时运行最多 2 个任务，使用各客户端的登录额度。
          {data.upload ? '成品将自动上传至已配置的外部接收端。' : '成品将自动收录至本地对比页。'}
        </p>
      </div>
      <footer>
        <span>已选 {entries.length} 个模型</span>
        <button onClick={close}>取消</button>
        <button
          className="primary"
          disabled={!entries.length || busy || entries.length > 12}
          onClick={async () => {
            wait(true)
            if (
              await act('run', { id: item.id, version: item.version, entries, judge: auto ? judge : null })
            ) {
              close()
              document.querySelector('.compare')?.scrollIntoView({ behavior: 'smooth' })
            }
            wait(false)
          }}
        >
          <Play />
          开始运行
        </button>
      </footer>
    </Modal>
  )
}
export function Result({ r, item, data, close, act }) {
  const t = r.task || data.original
  const [form, set] = useState(null),
    [model, select] = useState(data.clients[0].models[0])
  const body = { run: r.id, id: item.id }
  const change = (i, obj) => set(form.map((v, j) => (i === j ? { ...v, ...obj } : v)))
  return (
    <Modal title={format(r.model) + ' · 成品与评分'} close={close} large>
      <div className="body">
        <div className="viewer">
          <View src={srcOf(r)} title="放大预览" />
        </div>
        <div className="between wrap">
          <b>
            {t.title} · v{r.version}
          </b>
          <div className="row">
            <a className="btn" download href={'/download/' + (r.file || r.id)}>
              <Download />
              下载 {spec(t.kind).ext.toUpperCase()}
            </a>
            {r.upload === 'error' && <button onClick={() => act('upload', body)}>重试上传</button>}
          </div>
        </div>
        <div className="between wrap">
          <h3>
            Rubric 评分　
            <Points r={{ scores: form || r.scores }} />
          </h3>
          <div className="row">
            {!r.sample &&
              !form &&
              (active(r.grading) ? (
                <button onClick={() => act('cancel', { job: r.grading.id })}>
                  <LoaderCircle className="spin" />
                  取消评分
                </button>
              ) : (
                <>
                  <ModelSelect data={data} value={model} set={select} />
                  <button
                    disabled={!data.clients[0].installed}
                    onClick={() => act('grade', { ...body, model })}
                  >
                    Codex 初评
                  </button>
                </>
              ))}
            {form ? (
              <>
                <button onClick={() => set(null)}>取消</button>
                <button
                  className="primary"
                  onClick={async () => {
                    if (await act('score', { ...body, scores: form })) set(null)
                  }}
                >
                  保存评分
                </button>
              </>
            ) : (
              <button
                disabled={active(r.grading)}
                onClick={() => set(r.scores || t.rubric.map(() => ({ points: 0, reason: '' })))}
              >
                手动评分
              </button>
            )}
          </div>
        </div>
        <p className="note">
          {r.judge === 'manual'
            ? '已人工评分'
            : r.sample
              ? '内置演示分数'
              : r.judge
                ? '评分模型 ' + r.judge + ' · 仅审阅答卷，请复核结果。'
                : 'Codex 初评只分析答卷，不执行代码或复现实验。'}{' '}
          重新评分将覆盖当前分数。
        </p>
        {r.grading?.error && <div className="error">{r.grading.error}</div>}
        {t.rubric.map((a, i) => (
          <div className="criterion" key={i}>
            <b>{a.name}</b>
            <b className="accent">
              {form ? (
                <input
                  type="number"
                  value={form[i].points}
                  onChange={(e) => change(i, { points: Number(e.target.value) })}
                />
              ) : (
                (r.scores?.[i].points ?? '–')
              )}{' '}
              / {a.weight}
            </b>
            <p>{a.check}</p>
            {form ? (
              <textarea
                rows="2"
                placeholder="评分理由"
                value={form[i].reason}
                onChange={(e) => change(i, { reason: e.target.value })}
              />
            ) : (
              <p>{r.scores?.[i].reason}</p>
            )}
          </div>
        ))}
      </div>
    </Modal>
  )
}
