import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createCloudService } from './cloud.mjs'

const backup = { app: 'Piksel Studio', formatVersion: 2, exportedAt: '2027-01-01T10:00:00.000Z', data: Object.fromEntries(['projects','creativeBriefs','conceptBranches','brandMemory','feedback','references','qualityChecks','reviews','projectCharters','decisions','retrospectives','teamCapacities'].map(key => [key, []])) }

async function fixture() {
  const directory = await mkdtemp(join(tmpdir(), 'piksel-cloud-test-'))
  const codes = new Map(); let time = Date.now()
  const handler = createCloudService({ dataFile: join(directory, 'cloud.json'), sendCode: async (email, code) => { codes.set(email, code) }, allowedOrigins: ['https://localhost'], now: () => time })
  const server = createServer(async (req, res) => { if (!await handler(req, res)) { res.writeHead(404); res.end() } })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}/api/cloud/`
  const call = async (path, method = 'GET', body, token, origin) => {
    const response = await fetch(base + path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}), ...(origin ? { origin } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) })
    return { status: response.status, body: await response.json() }
  }
  const login = async email => { const challenge = await call('challenge', 'POST', { email }); assert.equal(challenge.status, 200); const verified = await call('verify', 'POST', { challengeId: challenge.body.challengeId, code: codes.get(email) }); assert.equal(verified.status, 200); return verified.body.token }
  return { call, login, codes, advance: amount => { time += amount }, close: async () => { await new Promise(resolve => server.close(resolve)); await rm(directory, { recursive: true, force: true }) } }
}

test('verified accounts isolate workspaces, reject stale revisions and revoke sessions', async () => {
  const f = await fixture()
  try {
    assert.equal((await f.call('workspace')).status, 401)
    assert.equal((await f.call('challenge', 'POST', { email: 'a@example.test' }, undefined, 'https://untrusted.example')).status, 403)
    const first = await f.login('a@example.test'), second = await f.login('b@example.test')
    assert.deepEqual((await f.call('workspace', 'GET', undefined, first)).body, { revision: 0, backup: null, updatedAt: null })
    assert.equal((await f.call('workspace', 'PUT', { expectedRevision: 0, backup }, first)).body.revision, 1)
    assert.equal((await f.call('workspace', 'PUT', { expectedRevision: 0, backup }, first)).status, 409)
    assert.equal((await f.call('workspace', 'GET', undefined, second)).body.backup, null)
    assert.deepEqual((await f.call('workspace', 'GET', undefined, first)).body.backup, backup)
    const anotherDevice = await f.login('a@example.test')
    assert.equal((await f.call('workspace', 'GET', undefined, anotherDevice)).body.revision, 1)
    assert.equal((await f.call('logout', 'POST', undefined, first)).status, 200)
    assert.equal((await f.call('workspace', 'GET', undefined, first)).status, 401)
    assert.equal((await f.call('workspace', 'GET', undefined, anotherDevice)).status, 200)
  } finally { await f.close() }
})

test('codes expire, cannot be reused and have an attempt limit', async () => {
  const f = await fixture()
  try {
    const challenge = (await f.call('challenge', 'POST', { email: 'a@example.test' })).body.challengeId
    for (let i = 0; i < 5; i++) assert.equal((await f.call('verify', 'POST', { challengeId: challenge, code: 'xxxxxx' })).status, 400)
    assert.equal((await f.call('verify', 'POST', { challengeId: challenge, code: f.codes.get('a@example.test') })).status, 429)
    const fresh = (await f.call('challenge', 'POST', { email: 'a@example.test' })).body.challengeId
    const good = await f.call('verify', 'POST', { challengeId: fresh, code: f.codes.get('a@example.test') })
    assert.equal(good.status, 200)
    assert.equal((await f.call('verify', 'POST', { challengeId: fresh, code: f.codes.get('a@example.test') })).status, 400)
    const expiring = (await f.call('challenge', 'POST', { email: 'b@example.test' })).body.challengeId
    f.advance(600_001)
    assert.equal((await f.call('verify', 'POST', { challengeId: expiring, code: f.codes.get('b@example.test') })).status, 400)
  } finally { await f.close() }
})

test('cloud history retains five prior revisions and restores as a new revision', async () => {
  const f = await fixture()
  try {
    const token = await f.login('history@example.test'), other = await f.login('other@example.test')
    const version = n => ({ ...backup, data: { ...backup.data, projects: [{ id: 'p', name: `Version ${n}`, tasks: [] }] } })
    for (let revision = 0; revision < 7; revision++) {
      assert.equal((await f.call('workspace', 'PUT', { expectedRevision: revision, backup: version(revision + 1) }, token)).status, 200)
    }
    const history = (await f.call('history', 'GET', undefined, token)).body.history
    assert.deepEqual(history.map(item => item.revision), [6, 5, 4, 3, 2])
    assert.equal(history[0].projectCount, 1)
    assert.deepEqual((await f.call('history', 'GET', undefined, other)).body.history, [])
    assert.equal((await f.call('history')).status, 401)
    assert.equal((await f.call('history/restore', 'POST', { expectedRevision: 6, revision: 3 }, token)).status, 409)
    assert.equal((await f.call('history/restore', 'POST', { expectedRevision: 7, revision: 1 }, token)).status, 404)
    assert.equal((await f.call('history/restore', 'POST', { expectedRevision: 7, revision: 3 }, token)).body.revision, 8)
    const current = (await f.call('workspace', 'GET', undefined, token)).body
    assert.equal(current.backup.data.projects[0].name, 'Version 3')
    assert.equal((await f.call('history', 'GET', undefined, token)).body.history[0].revision, 7)
  } finally { await f.close() }
})
