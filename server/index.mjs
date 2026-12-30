import { createServer } from 'node:http'
import { randomInt, randomBytes, createHash, timingSafeEqual } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { createCloudService } from './cloud.mjs'

const port = Number(process.env.PORT || 8787)
const apiKey = process.env.RESEND_API_KEY
const from = process.env.MAIL_FROM
const challenges = new Map()
const requests = new Map()
const ttlMs = 10 * 60 * 1000
const maxAttempts = 5
const cloud = createCloudService({
  dataFile: process.env.CLOUD_DATA_FILE || fileURLToPath(new URL('./data/cloud.json', import.meta.url)),
  allowedOrigins: (process.env.CLOUD_ALLOWED_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean),
  sendCode: async (email, code) => {
    if (!apiKey || !from) throw new Error('mail_not_configured')
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from, to: [email], subject: 'Piksel Studio bulut doğrulama kodun', text: `Bulut doğrulama kodun: ${code}\n\nKod 10 dakika geçerlidir. Bu isteği sen yapmadıysan e-postayı yok sayabilirsin.` }),
    })
    if (!response.ok) throw new Error('mail_delivery_failed')
  },
})

const json = (res, status, body) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(body))
}
const digest = (code, salt) => createHash('sha256').update(`${salt}:${code}`).digest()
async function body(req) {
  let value = ''
  for await (const chunk of req) { value += chunk; if (value.length > 4096) throw new Error('request_too_large') }
  return JSON.parse(value || '{}')
}
function rateLimited(email, ip) {
  const now = Date.now()
  const key = `${ip}:${email}`
  const recent = (requests.get(key) || []).filter(time => now - time < 15 * 60 * 1000)
  if (recent.length >= 5) return true
  recent.push(now); requests.set(key, recent)
  return false
}

const server = createServer(async (req, res) => {
  if (await cloud(req, res)) return
  if (req.method === 'GET' && req.url === '/api/health') return json(res, 200, { ok: true, mailConfigured: Boolean(apiKey && from) })
  if (req.method !== 'POST') return json(res, 404, { error: 'not_found' })
  try {
    const data = await body(req)
    const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : ''
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(res, 400, { error: 'Geçerli bir e-posta adresi yaz.' })
    if (req.url === '/api/auth/request-login-code') {
      if (!apiKey || !from) return json(res, 503, { error: 'E-posta doğrulama servisi sunucuda yapılandırılmamış.' })
      const ip = req.socket.remoteAddress || 'unknown'
      if (rateLimited(email, ip)) return json(res, 429, { error: 'Çok fazla kod istendi. 15 dakika sonra tekrar dene.' })
      const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
      const salt = randomBytes(16).toString('hex')
      challenges.set(email, { salt, hash: digest(code, salt), expiresAt: Date.now() + ttlMs, attempts: 0 })
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from, to: [email], subject: 'Piksel Studio giriş doğrulama kodun', text: `Piksel Studio'ya giriş kodun: ${code}\n\nKod 10 dakika geçerlidir. Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin.`, html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#282923"><h2>Piksel Studio</h2><p>Girişini tamamlamak için doğrulama kodunu kullan:</p><p style="font-size:32px;font-weight:700;letter-spacing:8px;background:#f3f4ed;padding:18px;border-radius:10px">${code}</p><p>Bu kod 10 dakika geçerlidir. Bu isteği sen yapmadıysan e-postayı yok sayabilirsin.</p></div>` })
      })
      if (!response.ok) { challenges.delete(email); return json(res, 502, { error: 'Doğrulama e-postası gönderilemedi. Gönderici domainini ve Resend ayarlarını kontrol et.' }) }
      return json(res, 200, { ok: true, expiresInSeconds: 600 })
    }
    if (req.url === '/api/auth/verify-login-code') {
      const entry = challenges.get(email)
      const code = typeof data.code === 'string' ? data.code : ''
      if (!entry || entry.expiresAt < Date.now()) { challenges.delete(email); return json(res, 400, { error: 'Kodun süresi dolmuş. Yeni kod iste.' }) }
      if (!/^\d{6}$/.test(code)) return json(res, 400, { error: '6 haneli kodu gir.' })
      entry.attempts += 1
      const candidate = digest(code, entry.salt)
      if (entry.attempts > maxAttempts) { challenges.delete(email); return json(res, 429, { error: 'Deneme sınırı aşıldı. Yeni kod iste.' }) }
      if (!timingSafeEqual(entry.hash, candidate)) return json(res, 400, { error: 'Kod eşleşmedi. Tekrar kontrol et.' })
      challenges.delete(email)
      return json(res, 200, { ok: true })
    }
    return json(res, 404, { error: 'not_found' })
  } catch {
    return json(res, 400, { error: 'İstek işlenemedi.' })
  }
})

server.listen(port, '127.0.0.1', () => console.log(`Piksel Studio auth mail service listening on ${port}`))
