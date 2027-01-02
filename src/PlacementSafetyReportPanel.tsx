import { useMemo } from 'react'
import { Download, ListChecks } from 'lucide-react'
import { validVariantSize, type AssetVariant, type SubjectRegion } from './assetStudio'
import { browserOverlayLayout } from './assetTypography'
import { assessPlacementSafety, placementSafetyReport, type SafetyIssue } from './placementSafetyReport'
import './placementSafetyReport.css'

export function PlacementSafetyReportPanel({ image, hash, variants, subject, en, onSelect }: {
  image: HTMLImageElement; hash: string; variants: AssetVariant[]; subject?: SubjectRegion; en: boolean
  onSelect: (id: string) => void
}) {
  const report = useMemo(() => placementSafetyReport(hash, image.naturalWidth, image.naturalHeight, variants.map(variant => {
    const layout = variant.overlay?.text.trim() && validVariantSize(variant.width, variant.height)
      ? browserOverlayLayout(variant.overlay, variant.width, variant.height) : null
    const box = layout?.fits ? { x: layout.boxX, y: layout.boxY, width: layout.boxWidth, height: layout.boxHeight } : null
    return assessPlacementSafety(image.naturalWidth, image.naturalHeight, variant, subject, box)
  })), [image, hash, variants, subject])
  const issues: Record<SafetyIssue, string> = en ? {
    invalid: 'Invalid settings', 'text-layout': 'Text could not be measured', 'text-outside': 'Text outside guide',
    'subject-cropped': 'Subject cropped', 'subject-outside': 'Visible subject outside guide',
  } : {
    invalid: 'Geçersiz ayarlar', 'text-layout': 'Metin ölçülemedi', 'text-outside': 'Metin kılavuz dışında',
    'subject-cropped': 'Konu kırpılmış', 'subject-outside': 'Görünür konu kılavuz dışında',
  }
  const status = en ? { ready: 'Within guide', attention: 'Needs attention', unmeasured: 'No marked content' }
    : { ready: 'Kılavuz içinde', attention: 'İncelenmeli', unmeasured: 'İşaretli içerik yok' }
  const percent = (value: number | null) => value === null ? '—' : (value * 100).toLocaleString(en ? 'en-US' : 'tr-TR', { maximumFractionDigits: 1 }) + '%'
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a'); link.href = url; link.download = 'piksel-placement-safety-report.json'; link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <section className="panel placement-report">
    <div className="placement-report-head"><div><h2><ListChecks size={18}/> {en ? 'Placement review report' : 'Yerleşim kontrol raporu'}</h2>
      <p>{en ? 'Compare the current draft across all output variants.' : 'Tüm çıktı varyantlarının mevcut taslağını karşılaştır.'}</p></div>
      <button type="button" className="button button-secondary" onClick={download}><Download size={15}/> JSON</button></div>
    <div className="placement-report-summary" role="status">
      <span>{status.ready} · {report.summary.ready}</span><span>{status.attention} · {report.summary.attention}</span>
      <span>{status.unmeasured} · {report.summary.unmeasured}</span>
    </div>
    <div className="placement-report-list">{report.outputs.map(output => <div className="placement-report-row" key={output.id}>
      <button type="button" className="button button-quiet" onClick={() => onSelect(output.id)}>{output.name} · {output.width}×{output.height}</button>
      <b data-status={output.status}>{status[output.status]}</b>
      <small>{en ? 'Text inside' : 'Metin içeride'} {percent(output.textInside)} · {en ? 'Subject visible' : 'Konu görünür'} {percent(output.subjectVisible)} · {en ? 'Visible subject inside' : 'Görünür konu içeride'} {percent(output.visibleSubjectInside)}</small>
      {!!output.issues.length && <small>{output.issues.map(issue => issues[issue]).join(' · ')}</small>}
    </div>)}</div>
    <small>{en ? 'The report uses the current draft and marked subject. Percentages describe bounding rectangles. A dash means no measurement is available.'
      : 'Rapor mevcut taslağı ve işaretli konuyu kullanır. Yüzdeler sınır dikdörtgenlerini ölçer. Çizgi, ölçüm bulunmadığını gösterir.'}</small>
  </section>
}
