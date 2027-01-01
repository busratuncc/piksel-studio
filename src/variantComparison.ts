import type { AssetVariant } from './assetStudio'

type Row = { key: string; label: string; left: string; right: string }
export function compareVariantSettings(a: AssetVariant, b: AssetVariant, en = false): Row[] {
  const t = (tr: string, english: string) => en ? english : tr
  const percent = (n: number) => (n * 100).toLocaleString(en ? 'en-US' : 'tr-TR', { maximumFractionDigits: 1 }) + '%'
  const rows: Array<{ key: string; label: string; left: unknown; right: unknown; format?: (value: unknown) => string }> = [
    { key: 'size', label: t('Boyut', 'Size'), left: [a.width, a.height], right: [b.width, b.height], format: v => (v as number[]).join(' × ') + ' px' },
    { key: 'x', label: t('Yatay odak', 'Horizontal focus'), left: a.x, right: b.x, format: v => percent(v as number) },
    { key: 'y', label: t('Dikey odak', 'Vertical focus'), left: a.y, right: b.y, format: v => percent(v as number) },
    { key: 'zoom', label: t('Yakınlaştırma', 'Zoom'), left: a.zoom, right: b.zoom, format: v => String(v) + '×' },
    { key: 'text', label: t('Metin', 'Text'), left: a.overlay?.text.trim() || '', right: b.overlay?.text.trim() || '' },
  ]
  const keys = ['font', 'align', 'position', 'size', 'color', 'panel', 'panelColor'] as const
  const labels = {
    font: t('Yazı tipi', 'Font'), align: t('Yatay hizalama', 'Alignment'), position: t('Metin konumu', 'Text position'),
    size: t('Yazı boyutu', 'Text size'), color: t('Yazı rengi', 'Text color'), panel: t('Metin paneli', 'Text panel'),
    panelColor: t('Özel panel rengi', 'Custom panel color'),
  }
  for (const key of keys) {
    const value = (v: AssetVariant) => !v.overlay?.text.trim() ? '' : key === 'panelColor'
      ? (v.overlay.panel === 'custom' ? v.overlay.panelColor ?? '' : '') : v.overlay[key]
    rows.push({ key, label: labels[key], left: value(a), right: value(b) })
  }
  return rows.filter(row => JSON.stringify(row.left) !== JSON.stringify(row.right)).map(row => ({
    key: row.key, label: row.label,
    left: row.format ? row.format(row.left) : String(row.left || '—'),
    right: row.format ? row.format(row.right) : String(row.right || '—'),
  }))
}
