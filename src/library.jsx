import { spec } from '../shared/tasks.js'
import React, { useState } from 'react'
import { Plus, X, ChevronRight } from 'lucide-react'
import { date } from './utils.js'
import { label, Logo } from './ui.jsx'

export function Models({ data, act }) {
  const [inputs, type] = useState({})
  return (
    <>
      <div className="heading">
        <h1>模型管理</h1>
      </div>
      <p>自动检测本地 CLI。模型 ID 由对应客户端解析，是否可用取决于登录账户。</p>
      <div className="clients">
        {data.clients.map((c) => (
          <section key={c.id} className="panel client">
            <header>
              <h2>
                <Logo id={c.id} />
                {c.name}
              </h2>
              <span className="status">
                <i className={c.installed ? '' : 'off'} />
                {c.installed ? '已检测' : '未安装'}
              </span>
            </header>
            <p>{c.path || '请安装 ' + c.bin + ' 并加入 PATH'}</p>
            <div className="chips">
              {c.models.map((m) => (
                <span key={m} className="tag">
                  {m}
                  {data.extra[c.id]?.includes(m) && (
                    <button
                      className="icon"
                      title="移除模型"
                      onClick={() => act('model', { client: c.id, model: m, remove: true })}
                    >
                      <X />
                    </button>
                  )}
                </span>
              ))}
            </div>
            <form
              className="row"
              onSubmit={async (e) => {
                e.preventDefault()
                if (await act('model', { client: c.id, model: inputs[c.id]?.trim() }))
                  type({ ...inputs, [c.id]: '' })
              }}
            >
              <input
                required
                placeholder="添加模型 ID"
                value={inputs[c.id] || ''}
                onChange={(e) => type({ ...inputs, [c.id]: e.target.value })}
              />
              <button>
                <Plus />
                添加
              </button>
            </form>
          </section>
        ))}
      </div>
      <section className="panel info">
        <h3>添加其他客户端</h3>
        <p>
          编辑项目内的 <code>.hype2bench/clients.json</code>
          ，配置可执行文件、参数和模型列表。客户端从标准输入读取题目，向标准输出返回对应格式的答卷。仅配置你信任的程序。
        </p>
        <pre>
          {JSON.stringify(
            [
              {
                id: 'local',
                name: 'Local CLI',
                bin: '/path/to/cli',
                args: ['--model', '{model}'],
                models: ['my-model'],
              },
            ],
            null,
            2,
          )}
        </pre>
        <h3>成品自动上传</h3>
        <p>
          {data.upload
            ? '已启用外部上传。'
            : '默认保存在本地。配置环境变量 HYPE2BENCH_UPLOAD_URL 后重启服务，即可在运行完成后自动 POST 题目、模型信息和成品。'}
        </p>
      </section>
    </>
  )
}
export function LibraryPage({ data, go, open }) {
  const [q, search] = useState('')
  const rows = data.items.filter((i) =>
    (i.id + ' ' + i.task?.title + ' ' + (i.task ? spec(i.task.kind).name : '') + ' ' + i.source.text)
      .toLowerCase()
      .includes(q.toLowerCase()),
  )
  return (
    <>
      <div className="heading">
        <h1>
          题库 <small>{data.items.length}</small>
        </h1>
        <input placeholder="搜索题号、类型、名称、正文" value={q} onChange={(e) => search(e.target.value)} />
      </div>
      <section className="panel library">
        {rows.map((i) => (
          <button key={i.id} onClick={() => go(i.id)}>
            <span>{i.id}</span>
            <b>{i.task?.title || i.source.text.slice(0, 45) || '提取素材'}</b>
            {i.task && <span className="tag kind">{spec(i.task.kind).name}</span>}
            {i.sample && <span className="tag">示例</span>}
            <div className="spacer" />
            <span>
              {i.extraction && i.extraction.state !== 'done'
                ? label[i.extraction.state]
                : i.runs.filter((r) => r.state === 'done').length + ' 个成品'}
            </span>
            <span>{date(i.created)}</span>
            <ChevronRight />
          </button>
        ))}
        {!rows.length && <p>没有匹配的题目</p>}
      </section>
    </>
  )
}
