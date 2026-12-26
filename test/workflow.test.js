import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import http from 'node:http'
import { setTimeout as pause } from 'node:timers/promises'
import { example } from '../server/sample.js'
import { parseAnswer, extractPrompt, parseHtml, validateTask, solvePrompt, modelId } from '../server/cli.js'
import { importURL, safeURL } from '../server/source.js'

test('题目校验与评分隔离', () => {
  const task = example().task
  assert.equal(validateTask(task), task)
  assert(!solvePrompt(task).includes(task.reference))
  assert(!solvePrompt(task).includes(task.rubric[1].check))
  task.rubric[0].weight -= 1
  assert.throws(() => validateTask(task), /100/)
  assert.throws(() => modelId('--help'))
  assert.equal(modelId('vendor/model-v1:fast'), 'vendor/model-v1:fast')
})
test('输出必须是完整 HTML', () => {
  assert.equal(parseHtml('Here\n<html lang="en">1</html>\nend'), '<html lang="en">1</html>')
  assert.throws(() => parseHtml('<html>bad'))
})
test('导入禁止使用本地地址和非网页协议', async () => {
  assert.throws(() => safeURL('javascript:alert(1)'))
  await assert.rejects(importURL('https://127.0.0.1/'), /公网/)
  await assert.rejects(importURL('https://10.1.1.1/'), /公网/)
})
test('出题、模型调用、自动评分、上传、版本快照与取消', { timeout: 20000 }, async (t) => {
  const home = mkdtempSync(join(tmpdir(), 'bf-test-'))
  const uploads = []
  const sink = http.createServer(async (req, res) => {
    let body = ''
    for await (const chunk of req) body += chunk
    uploads.push([req.headers.authorization, JSON.parse(body)])
    res.end()
  })
  sink.listen(0, '127.0.0.1')
  await once(sink, 'listening')
  const socket = http.createServer().listen(0, '127.0.0.1')
  await once(socket, 'listening')
  const port = socket.address().port
  socket.close()
  const entry = join(home, 'fixture.cjs')
  const task = example().task
  writeFileSync(
    entry,
    `const s=require('fs').readFileSync(0,'utf8')
 if(process.env.HYPE2BENCH_UPLOAD_TOKEN)process.exit(1)
 if(process.argv[2]==='slow')setTimeout(()=>{},60000)
 else if(s.includes('你是 benchmark'))console.log(JSON.stringify(${JSON.stringify(task)}))
 else if(s.includes('你是评测员'))console.log(JSON.stringify({scores:Array(5).fill({points:2,reason:'ok'})}))
 else console.log('<html><body>'+process.argv[2]+'</body></html>')`,
  )
  writeFileSync(
    join(home, 'clients.json'),
    JSON.stringify(
      ['codex', 'other'].map((id) => ({
        id,
        name: id,
        bin: process.execPath,
        args: [entry, '{model}'],
        models: ['test', 'slow'],
      })),
    ),
  )
  const child = spawn(process.execPath, ['server/index.js'], {
    env: {
      ...process.env,
      HYPE2BENCH_HOME: home,
      PORT: String(port),
      HYPE2BENCH_UPLOAD_URL: 'http://127.0.0.1:' + sink.address().port,
      HYPE2BENCH_UPLOAD_TOKEN: 'test',
    },
  })
  t.after(() => {
    child.kill()
    sink.close()
    rmSync(home, { recursive: true, force: true })
  })
  await once(child.stdout, 'data')
  const base = 'http://127.0.0.1:' + port
  async function api(route, body, status = 200) {
    const res = await fetch(
      base + '/api/' + route,
      body ? { method: 'POST', headers: { 'x-hype2bench': '1' }, body: JSON.stringify(body) } : {},
    )
    const data = await res.json()
    assert.equal(res.status, status, data.error)
    return data
  }
  async function until(fn) {
    for (let i = 0; i < 100; i++) {
      const item = (await api('state')).items[0]
      if (fn(item)) return item
      await pause(50)
    }
    assert.fail('等待任务超时')
  }
  const { id } = await api('create', { source: { text: 'sample', files: [], frames: [] }, model: 'test' })
  await until((x) => x.extraction.state === 'done')
  const entries = [{ client: 'other', model: 'test' }]
  await api('run', { id, version: 1, entries, judge: 'test' })
  const item = await until((x) => x.runs[0]?.grading?.state === 'done' && x.runs[0].upload === 'done')
  const run = item.runs[0]
  assert.equal(run.scores.length, 5)
  assert.equal(uploads.length, 1)
  assert.equal(uploads[0][0], 'Bearer test')
  assert.equal(uploads[0][1].html, '<html><body>test</body></html>')
  const result = await fetch(base + '/media/' + run.file)
  assert.match(result.headers.get('content-security-policy'), /sandbox allow-scripts/)
  assert.equal(await result.text(), uploads[0][1].html)
  await api('edit', { id, version: 1, task: { ...task, title: 'v2' } })
  await api('run', { id, version: 1, entries }, 400)
  assert.equal((await api('state')).items[0].runs[0].task.title, task.title)
  await api('score', { id, run: run.id, scores: [] }, 400)
  await api('score', { id, run: run.id, scores: run.scores })
  await api('run', { id, version: 2, entries: [{ client: 'other', model: 'slow' }] })
  const slow = await until((x) => x.runs[0].state === 'running')
  await api('cancel', { job: slow.runs[0].id })
  await until((x) => x.runs[0].state === 'cancelled' && x.runs[0].ended)
  for (const [i, kind] of ['science', 'math', 'coding'].entries()) {
    const version = 3 + i
    await api('edit', { id, version: version - 1, task: { ...task, kind } })
    await api('run', { id, version, entries })
    const data = await until((x) => x.runs[0]?.upload === 'done' && x.runs[0].state === 'done')
    const file = data.runs[0].file
    const ext = kind === 'coding' ? 'py' : 'md'
    assert(file.endsWith('.' + ext))
    const response = await fetch(base + '/download/' + file)
    assert.equal(response.headers.get('content-disposition'), 'attachment; filename="solution.' + ext + '"')
    assert.match(response.headers.get('content-type'), /text\/plain/)
    assert.equal(uploads.at(-1)[1].content, await response.text())
  }
})

test('按题型构建提示并接收非网页答卷', () => {
  for (const kind of ['science', 'math', 'general', 'coding']) {
    const t = { title: "温度预测", prompt:"预测下一个测量点", requirements:["给出误差"],kind }
    assert.match(extractPrompt({}, kind), new RegExp('kind 必须是 ' + kind))
    assert(!solvePrompt(t).includes('HTML'))
    assert.equal(parseAnswer('  # 题解  ', kind), '# 题解')
    assert.throws(() => parseAnswer(' ', kind))
  }
  assert.equal(parseAnswer('```python\nprint(42)\n```', 'coding'), 'print(42)')
  assert.throws(() => validateTask({ ...example().task, kind: 'invalid' }))
})
