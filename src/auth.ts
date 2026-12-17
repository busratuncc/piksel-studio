export type SignupDraft = { firstName: string; lastName: string; email: string; phone: string; password: string; marketingConsent?: boolean }
export type SessionUser = { name: string; email: string; initials: string }
type StoredAccount = Omit<SignupDraft, 'password'> & { passwordHash: string; passwordSalt: string; createdAt: string; termsAcceptedAt: string; privacyAcceptedAt: string }
const ACCOUNTS_KEY = 'piksel-studio-demo-accounts-v1'

function readAccounts(): StoredAccount[] {
  try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]') as StoredAccount[] } catch { return [] }
}
export function accountExists(email: string) { const normalized = email.trim().toLowerCase(); return normalized === 'ece@piksel.studio' || readAccounts().some(account => account.email.toLowerCase() === normalized) }
export function accountMatchesPhone(email: string, phone: string) { return readAccounts().some(account => account.email.toLowerCase() === email.trim().toLowerCase() && account.phone === phone) }
async function hash(value: string, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(value), 'PBKDF2', false, ['deriveBits'])
  const digest = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, key, 256)
  return { hash: Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join(''), salt: Array.from(salt, byte => byte.toString(16).padStart(2, '0')).join('') }
}
const saltFromHex = (salt: string) => new Uint8Array(salt.match(/.{2}/g)?.map(pair => Number.parseInt(pair, 16)) || [])
function sessionUser(name: string, email: string): SessionUser {
  const parts = name.trim().split(/\s+/)
  return { name, email, initials: `${parts[0]?.[0] || 'P'}${parts[1]?.[0] || ''}`.toUpperCase() }
}
export async function authenticate(email: string, password: string): Promise<SessionUser | null> {
  const normalized = email.trim().toLowerCase()
  if (normalized === 'ece@piksel.studio' && password === 'piksel2026') return sessionUser('Ece Aksoy', normalized)
  const account = readAccounts().find(item => item.email.toLowerCase() === normalized)
  if (!account || (await hash(password, saltFromHex(account.passwordSalt))).hash !== account.passwordHash) return null
  return sessionUser(`${account.firstName} ${account.lastName}`, account.email)
}
export async function createAccount(draft: SignupDraft): Promise<SessionUser> {
  const email = draft.email.trim().toLowerCase()
  if (accountExists(email)) throw new Error('Bu e-posta adresiyle zaten bir demo hesabı var.')
  const password = await hash(draft.password)
  const accounts = readAccounts()
  const now = new Date().toISOString()
  accounts.push({ firstName: draft.firstName, lastName: draft.lastName, email, phone: draft.phone, marketingConsent: draft.marketingConsent, passwordHash: password.hash, passwordSalt: password.salt, createdAt: now, termsAcceptedAt: now, privacyAcceptedAt: now })
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
  return sessionUser(`${draft.firstName.trim()} ${draft.lastName.trim()}`, email)
}
export async function resetAccountPassword(email: string, phone: string, newPassword: string): Promise<boolean> {
  const accounts = readAccounts(); const index = accounts.findIndex(account => account.email.toLowerCase() === email.trim().toLowerCase() && account.phone === phone)
  if (index < 0) return false
  const password = await hash(newPassword)
  accounts[index] = { ...accounts[index], passwordHash: password.hash, passwordSalt: password.salt }
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
  return true
}
export function persistSession(user: SessionUser) {
  sessionStorage.setItem('piksel-studio-session', user.email)
  sessionStorage.setItem('piksel-studio-user', JSON.stringify(user))
}
export function getRegisteredUsers(): SessionUser[] {
  return readAccounts().map(account => sessionUser(`${account.firstName} ${account.lastName}`, account.email))
}
