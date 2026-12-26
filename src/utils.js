export async function api(route, body) {
  const res = await fetch(
    '/api/' + route,
    body
      ? {
          method: 'POST',
          headers: { 'X-Hype2Bench': '1', 'Content-Type': 'application/json' },
          body: body instanceof Blob ? body : JSON.stringify(body),
        }
      : {},
  )
  const data = await res.json()
  if (!res.ok) throw Error(data.error || '请求失败')
  return data
}
export const active = (x) => ['running', 'queued'].includes(x?.state)
export const score = (r) => r.scores?.reduce((a, b) => a + b.points, 0)
export const date = (t) =>
  new Date(t)
    .toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
    .replaceAll('/', '-')
export const format = (model) =>
  model.replace(/^gpt-([\d.]+)-(.)(.*)$/i, (_, v, c, s) => 'GPT-' + v + ' ' + c.toUpperCase() + s)
export const duration = (r) => Math.max(0, Math.floor(((r.ended || Date.now()) - r.started) / 1000)) + ' 秒'
export const fileType = (id) =>
  /mp4|webm|mov/.test(id.split('.').pop()) ? 'video' : id.endsWith('.html') ? 'html' : 'image'
export function download(obj, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }))
  a.download = name + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
async function frames(videoFile) {
  const v = document.createElement('video'),
    url = URL.createObjectURL(videoFile)
  v.muted = true
  v.playsInline = true
  v.preload = 'auto'
  function wait(event) {
    return new Promise((resolve, reject) => {
      const fail = () => {
        clearTimeout(timer)
        reject(Error('视频解码失败，请改用 MP4 或上传关键帧图片'))
      }
      const timer = setTimeout(fail, 15000)
      v.onerror = fail
      v['on' + event] = () => {
        clearTimeout(timer)
        resolve()
      }
    })
  }
  try {
    const ready = wait('loadeddata')
    v.src = url
    await ready
    if (v.duration === Infinity) {
      const seek = wait('seeked')
      v.currentTime = 1e8
      await seek
    }
    if (!Number.isFinite(v.duration) || !v.duration) throw Error('无法读取视频时长，请改用 MP4')
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d')
    const scale = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight))
    canvas.width = v.videoWidth * scale
    canvas.height = v.videoHeight * scale
    const images = []
    for (let i = 0; i < 6; i++) {
      const seek = wait('seeked')
      v.currentTime = (v.duration * (i + 0.35)) / 6
      await seek
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
      images.push(await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.85)))
    }
    return images
  } finally {
    v.removeAttribute('src')
    v.load()
    URL.revokeObjectURL(url)
  }
}
export async function upload(files) {
  const source = { files: [], frames: [] }
  const save = async (blob, ext) => (await api('file?ext=' + ext, blob)).file
  for (const f of files) {
    const ext = f.name.toLowerCase().split('.').pop().replace('jpeg', 'jpg')
    if (fileType(f.name.toLowerCase()) === 'video') {
      if (f.size > 120e6) throw Error('单个视频最多 120 MB')
      for (const img of await frames(f)) source.frames.push(await save(img, 'jpg'))
    }
    source.files.push(await save(f, ext))
  }
  return source
}
