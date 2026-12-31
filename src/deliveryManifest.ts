export type DeliveryAsset = { path: string; bytes: number; sha256: string }
export type DeliveryManifest = { format: 'piksel-delivery'; version: 1; label: string; createdAt: string; assets: DeliveryAsset[] }
export const maxDeliveryFiles = 200
export const maxDeliveryFileBytes = 100 * 1024 * 1024

export function validAssetPath(path: string) {
  return !!path && path.length <= 500 && !/[\\\u0000-\u001f\u007f]/u.test(path) &&
    !path.startsWith('/') && !/^[a-z]:/i.test(path) && path.split('/').every(part => !!part && part !== '.' && part !== '..')
}

export function validateDeliveryManifest(value: unknown): value is DeliveryManifest {
  if (!value || typeof value !== 'object') return false
  const m = value as Partial<DeliveryManifest>
  if (m.format !== 'piksel-delivery' || m.version !== 1 || typeof m.label !== 'string' || !m.label.trim() || m.label.length > 100 ||
    typeof m.createdAt !== 'string' || !Number.isFinite(Date.parse(m.createdAt)) || !Array.isArray(m.assets) || !m.assets.length || m.assets.length > maxDeliveryFiles) return false
  const paths = new Set<string>()
  for (const asset of m.assets) {
    if (!asset || typeof asset.path !== 'string' || !validAssetPath(asset.path) || paths.has(asset.path) ||
      !Number.isSafeInteger(asset.bytes) || asset.bytes < 0 || asset.bytes > maxDeliveryFileBytes ||
      typeof asset.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(asset.sha256)) return false
    paths.add(asset.path)
  }
  return true
}

export function manifestSignature(manifest?: DeliveryManifest) {
  return manifest ? JSON.stringify([manifest.label, manifest.createdAt, manifest.assets.map(a => [a.path, a.bytes, a.sha256])]) : ''
}

export async function hashDeliveryFiles(files: File[], digest: (data: ArrayBuffer) => Promise<ArrayBuffer> = data => {
  if (!globalThis.crypto?.subtle) throw new Error('SHA-256 için HTTPS veya localhost gerekli.')
  return crypto.subtle.digest('SHA-256', data)
}): Promise<DeliveryAsset[]> {
  if (!files.length || files.length > maxDeliveryFiles) throw new Error('1–200 dosya seçmelisin.')
  const paths = files.map(file => file.webkitRelativePath || file.name)
  if (paths.some(path => !validAssetPath(path)) || new Set(paths).size !== paths.length) throw new Error('Dosya yolları geçersiz veya tekrarlanıyor. Klasör seçimini kullanabilirsin.')
  if (files.some(file => file.size > maxDeliveryFileBytes)) throw new Error('Her dosya en fazla 100 MB olabilir.')
  const assets: DeliveryAsset[] = []
  for (let i = 0; i < files.length; i++) {
    const hash = await digest(await files[i].arrayBuffer())
    const sha256 = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
    assets.push({ path: paths[i], bytes: files[i].size, sha256 })
  }
  return assets.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
}

export function compareDeliveryAssets(reference: DeliveryAsset[], current: DeliveryAsset[]) {
  const expected = new Map(reference.map(asset => [asset.path, asset]))
  const actual = new Map(current.map(asset => [asset.path, asset]))
  const rows: Array<{ path: string; status: 'same' | 'changed' | 'missing' | 'extra' }> = []
  for (const asset of reference) {
    const found = actual.get(asset.path)
    rows.push({ path: asset.path, status: !found ? 'missing' : found.bytes === asset.bytes && found.sha256 === asset.sha256 ? 'same' : 'changed' })
  }
  for (const asset of current) if (!expected.has(asset.path)) rows.push({ path: asset.path, status: 'extra' })
  return rows
}
