export type ReferenceCategory = 'Renk' | 'Tipografi' | 'Kompozisyon' | 'Doku' | 'Hareket'

export type ReferenceDraft = {
  projectId: string
  title: string
  imageUrl: string
  sourceUrl: string
  category: ReferenceCategory
  reason: string
  tags: string[]
}

export type ReferenceItem = ReferenceDraft & { id: string; createdAt: string }

function isWebUrl(value: string): boolean {
  try { const url = new URL(value); return url.protocol === 'https:' || url.protocol === 'http:' }
  catch { return false }
}

export function validateReference(draft: ReferenceDraft): string | null {
  if (draft.title.trim().length < 3) return 'Referansa en az 3 karakterlik bir ad ver.'
  if (draft.title.trim().length > 80) return 'Referans adı en fazla 80 karakter olabilir.'
  if (!isWebUrl(draft.imageUrl.trim())) return 'Görsel bağlantısı http:// veya https:// ile başlamalı.'
  if (draft.sourceUrl.trim() && !isWebUrl(draft.sourceUrl.trim())) return 'Kaynak bağlantısını http:// veya https:// biçiminde gir.'
  if (draft.reason.trim().length < 10) return 'Bu referansın neden seçildiğini en az 10 karakterle açıkla.'
  if (draft.reason.trim().length > 180) return 'Açıklama en fazla 180 karakter olabilir.'
  return null
}
