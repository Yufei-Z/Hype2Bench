import { lookup } from 'node:dns/promises'
import { get } from 'node:https'
import ipaddr from 'ipaddr.js'
import { load } from 'cheerio'

export async function readBody(stream, limit) {
  const chunks = []
  let length = 0
  for await (const chunk of stream) {
    length += chunk.length
    if (length > limit) throw Error('文件或内容超过大小限制')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

export function safeURL(value) {
  const url = new URL(value)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
    throw Error('请提供有效的网页链接')
  return url
}
async function download(url, redirects = 0) {
  if (url.protocol !== 'https:' || url.port || redirects > 3) throw Error('仅支持公开 HTTPS 页面')
  const { address } = await lookup(url.hostname, { family: 4 })
  if (ipaddr.parse(address).range() !== 'unicast') throw Error('仅支持公网地址')
  return new Promise((resolve, reject) => {
    const req = get(
      url,
      {
        family: 4,
        lookup: (_host, _opts, cb) => cb(null, address, 4),
        headers: { 'user-agent': 'Hype2Bench/1.0', accept: 'text/html,application/json' },
        signal: AbortSignal.timeout(10000),
      },
      async (res) => {
        try {
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            res.destroy()
            return resolve(download(safeURL(new URL(res.headers.location, url)), redirects + 1))
          }
          if (res.statusCode !== 200) {
            res.destroy()
            throw Error('页面暂不可用')
          }
          resolve((await readBody(res, 3e6)).toString())
        } catch (e) {
          reject(e)
        }
      },
    )
    req.on('error', reject)
  })
}
export async function importURL(value) {
  const url = safeURL(value)
  if (/^(www\.|mobile\.)?(x|twitter)\.com$/.test(url.hostname) && url.pathname.includes('/status/')) {
    const embed = JSON.parse(
      await download(
        new URL(
          'https://publish.twitter.com/oembed?omit_script=1&url=' +
            encodeURIComponent('https://twitter.com' + url.pathname),
        ),
      ),
    )
    return load(embed.html)('p').text().trim()
  }
  const $ = load(await download(url))
  const desc =
    $('meta[property="og:description"]').attr('content') ||
    $('meta[name="description"]').attr('content') ||
    $('article').first().text()
  return [$('meta[property="og:title"]').attr('content') || $('title').text(), desc]
    .filter(Boolean)
    .join('\n')
    .trim()
    .slice(0, 12000)
}
