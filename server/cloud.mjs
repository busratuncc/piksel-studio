import { randomBytes, randomInt, createHash, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises'
import { dirname } from 'node:path'

const sections = ['projects', 'creativeBriefs', 'conceptBranches', 'brandMemory', 'feedback', 'references', 'qualityChecks', 'reviews', 'projectCharters', 'decisions', 'retrospectives', 'teamCapacities']
const hash = value => createHash('sha256').update(value).digest('hex')
const record = value => Boolean(value && typeof value === 'object' && !Array.isArray(value))
const validBackup = value => record(value) && value.app === 'Piksel Studio' && value.formatVersion === 2 && typeof value.exportedAt === 'string' && record(value.data) && sections.every(key => Array.isArray(value.data[key]) && value.data[key].every(record)) && value.data.projects.every(project => typeof project.id === 'string' && typeof project.name === 'string' && Array.isArray(project.tasks))
const reply = (res, status, value) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(value)) }
const rememberCurrent = account => {
  if (!account.backup || !account.revision) return
  account.history = [{ revision: account.revision, backup: account.backup, updatedAt: account.updatedAt || null }, ...(account.history || []).filter(item => item.revision !== account.revision)].slice(0, 5)
}

async function readBody(req) {
  const chunks = []; let size = 0
  for await (const chunk of req) { size += chunk.length; if (size > 10 * 1024 * 1024) throw new Error('too_large'); chunks.push(chunk) }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
}

export function createCloudService({ dataFile, sendCode, allowedOrigins = [], now = Date.now }) {
  const challenges = new Map(), attempts = new Map()
  let queue = Promise.resolve()
  const serial = work => { const next = queue.then(work, work); queue = next.catch(() => {}); return next }
  const load = async () => { try { return JSON.parse(await readFile(dataFile, 'utf8')) } catch (error) { if (error.code === 'ENOENT') return { accounts: {}, sessions: {} }; throw error } }
  const persist = async data => { await mkdir(dirname(dataFile), { recursive: true, mode: 0o700 }); const temp = `${dataFile}.${randomBytes(8).toString('hex')}.tmp`; await writeFile(temp, JSON.stringify(data), { mode: 0o600, flag: 'wx' }); await rename(temp, dataFile) }
  const prune = () => { const time = now(); for (const [id, entry] of challenges) if (entry.expiresAt <= time) challenges.delete(id); for (const [key, entry] of attempts) if (entry.until <= time) attempts.delete(key) }
  const limited = key => { const time = now(); const entry = attempts.get(key) || { count: 0, until: time + 15 * 60_000 }; entry.count++; attempts.set(key, entry); return entry.count > 5 }
  const sessionEmail = (req, data) => { const token = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '')?.[1]; if (!token) return null; const session = data.sessions[hash(token)]; return session && session.expiresAt > now() ? session.email : null }

  return async function handle(req, res) {
    const path = new URL(req.url || '/', 'http://localhost').pathname
    if (!path.startsWith('/api/cloud/')) return false
    const origin = req.headers.origin
    let sameOrigin = false
    try { sameOrigin = Boolean(origin && new URL(origin).host === req.headers.host) } catch { /* Invalid origins are rejected. */ }
    if (origin && !sameOrigin && !allowedOrigins.includes(origin)) { reply(res, 403, { error: 'Bu uygulama kaynağına izin verilmedi.' }); return true }
    if (origin) { res.setHeader('access-control-allow-origin', origin); res.setHeader('vary', 'Origin'); res.setHeader('access-control-allow-headers', 'authorization, content-type'); res.setHeader('access-control-allow-methods', 'GET, POST, PUT, OPTIONS') }
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return true }
    try {
      prune()
      if (path === '/api/cloud/challenge' && req.method === 'POST') {
        const input = await readBody(req); const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : ''
        if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { reply(res, 400, { error: 'Geçerli bir e-posta adresi gir.' }); return true }
        const ip = req.socket.remoteAddress || 'unknown'
        if (limited(`ip:${ip}`) || limited(`email:${email}`)) { reply(res, 429, { error: 'Çok fazla kod istendi. 15 dakika sonra tekrar dene.' }); return true }
        const id = randomBytes(24).toString('hex'), code = String(randomInt(1_000_000)).padStart(6, '0')
        await sendCode(email, code)
        challenges.set(id, { email, codeHash: hash(`${id}:${code}`), expiresAt: now() + 600_000, attempts: 0 })
        reply(res, 200, { challengeId: id, expiresInSeconds: 600 }); return true
      }
      if (path === '/api/cloud/verify' && req.method === 'POST') {
        const input = await readBody(req); const id = typeof input.challengeId === 'string' ? input.challengeId : ''; const code = typeof input.code === 'string' ? input.code : ''
        const challenge = challenges.get(id)
        if (!challenge) { reply(res, 400, { error: 'Kod geçersiz veya süresi dolmuş.' }); return true }
        challenge.attempts++
        if (challenge.attempts > 5) { challenges.delete(id); reply(res, 429, { error: 'Deneme sınırı aşıldı. Yeni kod iste.' }); return true }
        if (!/^\d{6}$/.test(code)) { reply(res, 400, { error: 'Kod geçersiz.' }); return true }
        if (!timingSafeEqual(Buffer.from(challenge.codeHash, 'hex'), Buffer.from(hash(`${id}:${code}`), 'hex'))) { reply(res, 400, { error: 'Kod eşleşmedi.' }); return true }
        challenges.delete(id)
        const token = randomBytes(32).toString('hex')
        await serial(async () => { const data = await load(); const time = now(); for (const [key, session] of Object.entries(data.sessions)) if (session.expiresAt <= time) delete data.sessions[key]; const accountKey = hash(challenge.email); if (!data.accounts[accountKey]) data.accounts[accountKey] = { email: challenge.email, revision: 0, backup: null }; data.sessions[hash(token)] = { email: challenge.email, expiresAt: time + 24 * 60 * 60_000 }; await persist(data) })
        reply(res, 200, { token, email: challenge.email, expiresInSeconds: 86400 }); return true
      }
      if (['/api/cloud/workspace', '/api/cloud/logout', '/api/cloud/history', '/api/cloud/history/restore'].includes(path)) {
        const result = await serial(async () => {
          const data = await load(); const email = sessionEmail(req, data)
          if (!email) return [401, { error: 'Bulut oturumu sona erdi. Tekrar doğrula.' }]
          const account = data.accounts[hash(email)]
          if (!account) return [401, { error: 'Bulut hesabı bulunamadı.' }]
          if (path === '/api/cloud/logout' && req.method === 'POST') { const token = req.headers.authorization.slice(7); delete data.sessions[hash(token)]; await persist(data); return [200, { ok: true }] }
          if (path === '/api/cloud/workspace' && req.method === 'GET') return [200, { revision: account.revision, backup: account.backup, updatedAt: account.updatedAt || null }]
          if (path === '/api/cloud/history' && req.method === 'GET') return [200, { history: (account.history || []).map(item => ({ revision: item.revision, updatedAt: item.updatedAt, projectCount: item.backup.data.projects.length })) }]
          if (path === '/api/cloud/history/restore' && req.method === 'POST') {
            const input = await readBody(req)
            if (!Number.isSafeInteger(input.expectedRevision) || !Number.isSafeInteger(input.revision) || input.revision < 1) return [400, { error: 'Sürüm bilgisi geçersiz.' }]
            if (input.expectedRevision !== account.revision) return [409, { error: 'Sunucuda daha yeni bir sürüm var. Önce bulut durumunu yenile.', revision: account.revision }]
            const previous = (account.history || []).find(item => item.revision === input.revision)
            if (!previous) return [404, { error: 'Geçmiş sürüm bulunamadı.' }]
            rememberCurrent(account); account.backup = previous.backup; account.revision++; account.updatedAt = new Date(now()).toISOString(); await persist(data)
            return [200, { revision: account.revision, updatedAt: account.updatedAt }]
          }
          if (path === '/api/cloud/workspace' && req.method === 'PUT') {
            const input = await readBody(req)
            if (!Number.isSafeInteger(input.expectedRevision) || !validBackup(input.backup)) return [400, { error: 'Yedek veya sürüm bilgisi geçersiz.' }]
            if (input.expectedRevision !== account.revision) return [409, { error: 'Sunucuda daha yeni bir sürüm var. Önce bulut durumunu yenile.', revision: account.revision }]
            rememberCurrent(account); account.backup = input.backup; account.revision++; account.updatedAt = new Date(now()).toISOString(); await persist(data)
            return [200, { revision: account.revision, updatedAt: account.updatedAt }]
          }
          return [404, { error: 'İstek bulunamadı.' }]
        })
        reply(res, result[0], result[1]); return true
      }
      reply(res, 404, { error: 'İstek bulunamadı.' }); return true
    } catch (error) {
      reply(res, error?.message === 'too_large' ? 413 : 503, { error: error?.message === 'too_large' ? 'Yedek dosyası çok büyük.' : 'Bulut servisi isteği tamamlayamadı.' }); return true
    }
  }
}
