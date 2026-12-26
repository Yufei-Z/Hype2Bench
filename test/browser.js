import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const page = await browser.newPage({ viewport: { width: 1280, height: 850 } })
page.setDefaultTimeout(6000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const url = 'http://127.0.0.1:' + (process.env.PORT || 4317) + '/'
const click = async (text) => page.getByText(text, { exact: true }).first().click()
try {
  await page.goto(url + '#BF-001')
  await page.locator('.compare').waitFor()
  await page.frameLocator('.source iframe').locator('#play').click()
  await page.waitForTimeout(1300)
  assert.notEqual(await page.frameLocator('.source iframe').locator('#time').textContent(), '0:00 / 0:24')
  await click('运行模型')
  await page.locator('.modelGrid button').first().click()
  assert.equal(await page.locator('.modelGrid .chosen').count(), 1)
  await page.keyboard.press('Escape')
  await page.locator('.tabs button').last().click()
  await click('评分表')
  await click('详情')
  await click('手动评分')
  await page.keyboard.press('Escape')
  await click('题库')
  await click('山谷暮色极简播放进度条')
  await page.waitForURL('**/#BF-002')
  await page.waitForSelector('.result iframe[src^="/media/"]')
  await page.waitForTimeout(500)
  for (let i = 0; i < 2; i++) {
    const frame = page.frameLocator('.result iframe').nth(i)
    await frame.getByRole('button', { name: '播放', exact: true }).click()
    await page.waitForTimeout(1250)
    await frame.getByRole('button', { name: '暂停' }).click()
    const box = await frame.getByRole('slider').boundingBox()
    await page.mouse.click(box.x + box.width / 2 + 1, box.y + box.height / 2)
    assert.match(await frame.locator('body').innerText(), /0:12/)
  }
  await click('新建题目')
  const raw = await page.evaluate(async () => {
    const c = document.createElement('canvas')
    c.width = 160
    c.height = 90
    const rec = new MediaRecorder(c.captureStream(15), { mimeType: 'video/webm' })
    const parts = []
    rec.ondataavailable = (e) => parts.push(e.data)
    const stopped = new Promise((resolve) => (rec.onstop = resolve))
    rec.start()
    for (let i = 0; i < 12; i++) {
      const ctx = c.getContext('2d')
      ctx.fillStyle = 'rgb(' + i * 20 + ',80,150)'
      ctx.fillRect(0, 0, 160, 90)
      await new Promise((r) => setTimeout(r, 85))
    }
    rec.stop()
    await stopped
    return Array.from(new Uint8Array(await new Blob(parts).arrayBuffer()))
  })
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'demo.webm', mimeType: 'video/webm', buffer: Buffer.from(raw) })
  let uploads = 0,
    source
  await page.route('**/api/file?*', async (route) => {
    uploads++
    await route.fulfill({ json: { file: 'file' + uploads } })
  })
  await page.route('**/api/create', async (route) => {
    source = route.request().postDataJSON().source
    await route.fulfill({ json: { id: 'BF-001' } })
  })
  await click('提取题目与 Rubric')
  await page.locator('.modal').waitFor({ state: 'hidden', timeout: 19000 })
  assert.equal(uploads, 7)
  assert.equal(source.frames.length, 6)
  await page.setViewportSize({ width: 390, height: 844 })
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390)
  assert.deepEqual(errors, [])
  console.log('浏览器验证通过，含视频抽帧与两个真实成品的交互')
} finally {
  await browser.close()
}
