import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Palette } from 'lucide-react'
import { api } from './api'
import { brandTextOptions, normalizeBrandPalette, overlayUsesBrandColors } from './brandColorMatch'
import type { AssetVariant } from './assetStudio'

export function BrandPalettePanel({ projectId, variants, selected, disabled, en, onApply }: {
  projectId: string; variants: AssetVariant[]; selected: string; disabled: boolean; en: boolean
  onApply: (foreground: string, background: string, all: boolean) => void
}) {
  const [palette, setPalette] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [background, setBackground] = useState('')
  const [foreground, setForeground] = useState('')
  useEffect(() => {
    let live = true
    setLoading(true); setFailed(false); setPalette([])
    api.getBrandMemory(projectId).then(memory => {
      if (!live) return
      const colors = normalizeBrandPalette(memory?.palette ?? [])
      setPalette(colors); setBackground(colors[0] ?? '')
      setForeground(colors.length ? brandTextOptions(colors[0], colors)[0]?.color ?? '' : '')
    }).catch(() => { if (live) setFailed(true) }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [projectId])
  const options = background ? brandTextOptions(background, palette) : []
  const contrast = options.find(option => option.color === foreground)?.contrast ?? 0
  const active = variants.find(variant => variant.id === selected)
  const coverage = active?.overlay ? overlayUsesBrandColors(active.overlay, palette) : null
  const count = variants.filter(variant => variant.overlay).length
  return <section className="panel asset-panel brand-palette-panel">
    <h2><Palette size={17}/> {en ? 'Brand palette' : 'Marka paleti'}</h2>
    {loading ? <p role="status">{en ? 'Loading palette…' : 'Palet yükleniyor…'}</p> : failed
      ? <p role="alert">{en ? 'Brand palette could not be loaded.' : 'Marka paleti yüklenemedi.'}</p>
      : !palette.length ? <p>{en ? 'Add a palette in ' : 'Paleti ' }
        <Link to={'/idea-studio?project=' + encodeURIComponent(projectId)}>{en ? 'Idea Studio' : 'Fikir Atölyesi’nde'}</Link>{en ? ' to use brand colors here.' : ' tanımlayabilirsin.'}</p>
      : <>
        <div className="brand-swatches">{palette.map(color => <button key={color} type="button" disabled={disabled}
          aria-pressed={background === color} onClick={() => { setBackground(color); setForeground(brandTextOptions(color, palette)[0]?.color ?? '') }}>
          <i style={{ backgroundColor: color }}/>{color}</button>)}</div>
        <label className="brand-foreground">{en ? 'Text color' : 'Metin rengi'}
          <select value={foreground} disabled={disabled} onChange={event => setForeground(event.target.value)}>
            {options.map(option => <option key={option.color} value={option.color}>
              {option.color} · {option.contrast.toFixed(2)}:1{option.brand ? '' : (en ? ' · neutral' : ' · nötr')}
            </option>)}
          </select></label>
        <p role="status">{foreground} / {background} · {contrast.toFixed(2)}:1 · {contrast >= 4.5
          ? (en ? 'Meets 4.5:1 for normal text' : 'Normal metin için 4,5:1 eşiğini karşılıyor')
          : (en ? 'Below 4.5:1' : '4,5:1 eşiğinin altında')}</p>
        {coverage && <small>{en ? 'Selected variant uses brand colors' : 'Seçili varyantta marka renkleri'} ·
          {' '}{en ? 'Text' : 'Metin'} {coverage.text ? '✓' : '—'} · {en ? 'Panel' : 'Zemin'} {coverage.panel ? '✓' : '—'}</small>}
        <div className="asset-actions">
          <button className="button button-quiet" disabled={disabled || !active || !foreground || !background}
            onClick={() => onApply(foreground, background, false)}>{en ? 'Apply to selected' : 'Seçili varyanta uygula'}</button>
          <button className="button button-quiet" disabled={disabled || !count || !foreground || !background}
            onClick={() => onApply(foreground, background, true)}>{en ? 'Apply to all text layers' : 'Tüm metin katmanlarına uygula'}</button>
        </div>
      </>}
  </section>
}
