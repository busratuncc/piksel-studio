import { useEffect, useRef, useState } from 'react'
import { History, RotateCcw } from 'lucide-react'
import type { AssetVersion } from './assetHistory'
import type { AssetVariant } from './assetStudio'
import { drawAsset } from './assetRender'
import { compareVariantSettings } from './variantComparison'
import { CropImpactMap } from './CropImpactMap'
import './assetHistory.css'

function VersionPreview({ image, variant }: { image: HTMLImageElement; variant: AssetVariant }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => { setFailed(!canvas.current || !drawAsset(canvas.current, image, variant, true)) }, [image, variant])
  return <div className="asset-version-preview"><canvas ref={canvas} role="img" aria-label={variant.name}/>
    {failed && <small>Önizleme oluşturulamadı / Preview unavailable</small>}</div>
}

export function AssetVersionBrowser({ history, variants, selected, source, disabled, en, onRestore }: {
  history: AssetVersion[]; variants: AssetVariant[]; selected: string; source?: { image: HTMLImageElement; hash: string }
  disabled: boolean; en: boolean; onRestore: (targetId: string, archived: AssetVariant) => void
}) {
  const [versionId, setVersionId] = useState('')
  const [variantId, setVariantId] = useState('')
  const [targetId, setTargetId] = useState('')
  const [restored, setRestored] = useState(false)
  const version = history.find(item => item.id === versionId) ?? history[0]
  const archived = version?.recipe.variants.find(item => item.id === variantId) ?? version?.recipe.variants[0]
  const target = variants.find(item => item.id === targetId) ?? variants.find(item => item.id === selected) ?? variants[0]
  if (!version || !archived || !target) return null
  const matching = !!source && source.hash === version.recipe.sourceHash
  const differences = compareVariantSettings(archived, target, en)
  const restore = () => {
    if (!matching || disabled) return
    if (!window.confirm(en ? 'Apply these visual settings to the selected draft variant? Its feedback and review records will be kept.'
      : 'Bu görsel ayarları seçili taslak varyanta uygulansın mı? Geri bildirim ve inceleme kayıtları korunur.')) return
    onRestore(target.id, archived); setRestored(true)
  }
  return <details className="panel asset-version-browser">
    <summary><History size={17}/> {en ? 'Visual version history' : 'Görsel sürüm geçmişi'} · {history.length}</summary>
    <div className="asset-version-body">
      <p>{en ? 'Compare a previous visual setting with a draft variant. Source images are selected locally.' : 'Önceki görsel ayarlarını taslak varyantla karşılaştır. Kaynak görseli cihazından seç.'}</p>
      <div className="asset-version-fields">
        <label>{en ? 'Version' : 'Sürüm'}<select value={version.id} disabled={disabled} onChange={event => {
          setVersionId(event.target.value); setVariantId(''); setRestored(false)
        }}>{history.map((item, index) => <option key={item.id} value={item.id}>
          {index + 1} · {new Date(item.archivedAt).toLocaleString(en ? 'en-US' : 'tr-TR')}</option>)}</select></label>
        <label>{en ? 'Archived variant' : 'Arşiv varyantı'}<select value={archived.id} disabled={disabled} onChange={event => {
          setVariantId(event.target.value); setRestored(false)
        }}>{version.recipe.variants.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>{en ? 'Draft target' : 'Taslak hedefi'}<select value={target.id} disabled={disabled} onChange={event => {
          setTargetId(event.target.value); setRestored(false)
        }}>{variants.map(item => <option key={item.id} value={item.id}>{item.name || item.id}</option>)}</select></label>
      </div>
      {!matching && <p role="status">{en ? 'Choose the matching source image to preview and restore this version.' : 'Bu sürümü önizlemek ve geri yüklemek için eşleşen kaynak görseli seç.'}</p>}
      {matching && source && <>
        <div className="asset-version-previews">
          <article><b>{en ? 'Archived' : 'Arşiv'} · {archived.name}</b><VersionPreview image={source.image} variant={archived}/></article>
          <article><b>{en ? 'Draft' : 'Taslak'} · {target.name}</b><VersionPreview image={source.image} variant={target}/></article>
        </div>
        <CropImpactMap image={source.image} a={archived} b={target} labelA={en ? 'Archived' : 'Arşiv'} labelB={en ? 'Draft' : 'Taslak'} en={en}/>
        <div className="asset-version-diff">{differences.length ? differences.map(row => <div key={row.key}>
          <b>{row.label}</b><span>{en ? 'Archived' : 'Arşiv'} · {row.left}</span><span>{en ? 'Draft' : 'Taslak'} · {row.right}</span>
        </div>) : <p>{en ? 'Visual settings match.' : 'Görsel ayarları aynı.'}</p>}</div>
        <button type="button" className="button button-secondary" disabled={disabled} onClick={restore}>
          <RotateCcw size={14}/> {en ? 'Apply to draft target' : 'Taslak hedefine uygula'}</button>
      </>}
      {restored && <p role="status">{en ? 'Settings applied to the draft. Save the recipe to keep them.' : 'Ayarlar taslağa uygulandı. Kalıcı olması için reçeteyi kaydet.'}</p>}
      <small>{en ? 'Feedback and accessibility records stay with the target and may need review.' : 'Geri bildirim ve erişilebilirlik kayıtları hedefte kalır, yeniden inceleme gerekebilir.'}</small>
    </div>
  </details>
}
