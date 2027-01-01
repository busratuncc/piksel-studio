import { Accessibility } from 'lucide-react'
import { accessibilityStatus, emptyAccessibility, reviewAccessibility } from './assetAccessibility'
import type { AssetAccessibility, AssetVariant } from './assetStudio'
import './assetAccessibility.css'

export function accessibilityLabel(status: ReturnType<typeof accessibilityStatus>, en: boolean) {
  const labels = {
    missing: en ? 'Missing' : 'Eksik', draft: en ? 'Draft' : 'Taslak',
    stale: en ? 'Needs review' : 'Yeniden incele', reviewed: en ? 'Reviewed' : 'İncelendi',
  }
  return labels[status]
}
export function AssetAccessibilityPanel({ variant, sourceHash, en, onChange }: {
  variant: AssetVariant; sourceHash: string; en: boolean; onChange: (entry: AssetAccessibility) => void
}) {
  const entry = variant.accessibility ?? emptyAccessibility()
  const status = accessibilityStatus(variant, sourceHash)
  const reviewed = reviewAccessibility(variant, sourceHash)
  return <section className="asset-accessibility">
    <h3><Accessibility size={16}/> {en ? 'Image accessibility' : 'Görsel erişilebilirliği'}</h3>
    <p>{en ? 'Describe the final crop and any meaningful text. Review again when the visual changes.' : 'Son kırpmayı ve anlam taşıyan metni açıkla. Görsel değiştiğinde yeniden incele.'}</p>
    <label className="asset-accessibility-check"><input type="checkbox" checked={entry.decorative} onChange={event =>
      onChange({ ...entry, decorative: event.target.checked, signature: '' })}/>{en ? 'Decorative image' : 'Dekoratif görsel'}</label>
    <label>{en ? 'Alternative text' : 'Alternatif metin'}<textarea rows={3} maxLength={300} disabled={entry.decorative}
      value={entry.description} onChange={event => onChange({ ...entry, description: event.target.value, signature: '' })}/></label>
    <small>{entry.decorative ? (en ? 'Decorative images export an empty alt attribute.' : 'Dekoratif görseller boş alt niteliğiyle dışa aktarılır.')
      : (en ? 'Use at least 8 characters for an informative description.' : 'Bilgilendirici açıklama için en az 8 karakter kullan.')}</small>
    <div className="asset-accessibility-actions"><span role="status">{accessibilityLabel(status, en)}</span>
      <button type="button" className="button button-secondary" disabled={!reviewed || status === 'reviewed'} onClick={() => { if (reviewed) onChange(reviewed) }}>
        {en ? 'Mark description reviewed' : 'Açıklamayı incelendi işaretle'}</button></div>
  </section>
}
