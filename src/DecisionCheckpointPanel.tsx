import { useState } from 'react'
import { CheckCircle2, ClipboardCheck, RefreshCw } from 'lucide-react'
import { api } from './api'
import { captureDecisionEvidence, compareDecisionCheckpoint } from './decisionCheckpoint'
import type { ConceptBranch } from './creativeUtils'
import type { Project, ProjectDecision } from './types'
import { usePreferences } from './preferences'
import './decisionCheckpoint.css'

const fieldNames: Record<string, string[][]> = {
  decision: [['Başlık', 'Title'], ['Tür', 'Type'], ['Gerekçe', 'Context'], ['Etki', 'Impact'], ['Sorumlu', 'Owner']],
  concept: [['Başlık', 'Title'], ['Konsept', 'Concept'], ['Görsel dil', 'Visual direction'], ['Seçildi', 'Selected'], ['Gerekçe', 'Reason']],
  assessment: [['Değerlendirme sayısı', 'Assessment count'], ['Marka uyumu', 'Brand fit'], ['Kitle uyumu', 'Audience fit'], ['Özgünlük', 'Originality'], ['Uygulanabilirlik', 'Feasibility']],
  experiment: [['Başlık', 'Title'], ['Hipotez', 'Hypothesis'], ['Ölçüt', 'Metric'], ['A', 'A'], ['B', 'B'], ['Minimum gözlem', 'Minimum sample'], ['Hedef fark', 'Target difference'], ['Konsept', 'Concept'], ['Sonuç', 'Result']],
  task: [['Başlık', 'Title'], ['Açıklama', 'Description'], ['Durum', 'Status'], ['Teslim', 'Due'], ['Sorumlu', 'Owner']],
}

function displayValue(value: unknown, en: boolean): string {
  if (value === undefined || value === null || value === '') return '—'
  if (Array.isArray(value)) return value.map(item => displayValue(item, en)).join(' / ')
  if (typeof value === 'boolean') return value ? (en ? 'Yes' : 'Evet') : (en ? 'No' : 'Hayır')
  if (typeof value === 'number') return value.toLocaleString(en ? 'en-US' : 'tr-TR', { maximumFractionDigits: 2 })
  return typeof value === 'string' ? value : JSON.stringify(value) ?? '—'
}

export function DecisionCheckpointPanel({ item, project, branches, onSaved, onRefresh, notify }: {
  item: ProjectDecision; project: Project; branches: ConceptBranch[]
  onSaved: (items: ProjectDecision[]) => void
  onRefresh: () => Promise<void>
  notify: (message: string, type?: 'success' | 'error') => void
}) {
  const en = usePreferences().language === 'en'
  const [busy, setBusy] = useState(false)
  const current = captureDecisionEvidence(item, project, branches)
  const comparison = compareDecisionCheckpoint(item.evidenceCheckpoint, current)
  const status = comparison.status === 'current' ? (en ? 'Reviewed · current' : 'İncelendi · güncel')
    : comparison.status === 'changed' ? (en ? 'Evidence changed' : 'Dayanaklar değişti') : (en ? 'Not reviewed yet' : 'Henüz incelenmedi')
  const review = async () => {
    setBusy(true)
    try {
      onSaved(await api.reviewProjectDecisionEvidence(project.id, item.id, current.signature))
      notify(en ? 'Review checkpoint saved.' : 'İnceleme kaydı oluşturuldu.')
    } catch (error) {
      notify(error instanceof Error ? error.message : (en ? 'Review could not be saved.' : 'İnceleme kaydedilemedi.'), 'error')
      await onRefresh()
    } finally { setBusy(false) }
  }
  const refresh = async () => {
    setBusy(true)
    try { await onRefresh() } finally { setBusy(false) }
  }
  return <section className={`decision-checkpoint ${comparison.status}`}>
    <header><ClipboardCheck size={15}/><b>{en ? 'Evidence review' : 'Dayanak incelemesi'}</b><span>{status}</span></header>
    {item.evidenceCheckpoint && <small>{en ? 'Last reviewed' : 'Son inceleme'} · {new Date(item.evidenceCheckpoint.reviewedAt).toLocaleDateString(en ? 'en-US' : 'tr-TR')}</small>}
    {comparison.changes.length > 0 && <ul>{comparison.changes.map((change, index) => <li key={index}>
      {en ? ({ added: 'Added', removed: 'Removed', changed: 'Changed' })[change.kind] : ({ added: 'Eklendi', removed: 'Kaldırıldı', changed: 'Değişti' })[change.kind]} · {change.label}
    </li>)}</ul>}
    {comparison.details.some(detail => detail.fields.length > 0) && <details className="checkpoint-diff">
      <summary>{en ? 'Compare previous and current values' : 'Önceki ve güncel değerleri karşılaştır'}</summary>
      {comparison.details.filter(detail => detail.fields.length > 0).map(detail => <div className="checkpoint-entry" key={detail.key}>
        <b>{detail.label}{detail.key.startsWith('assessment:') ? ` · ${en ? 'Ratings' : 'Puanlar'}` : ''}</b>
        {detail.fields.map(field => <div className="checkpoint-field-diff" key={field.index}>
          <b>{fieldNames[detail.key.split(':')[0]]?.[field.index]?.[en ? 1 : 0] ?? field.index + 1}</b>
          <span>{en ? 'Reviewed' : 'İncelenen'} · {displayValue(field.before, en)}</span>
          <span>{en ? 'Current' : 'Güncel'} · {displayValue(field.after, en)}</span>
        </div>)}
      </div>)}
    </details>}
    {current.missing.length > 0 && <p>{en ? 'Some linked records are missing. Repair the links before reviewing.' : 'Bazı bağlı kayıtlar bulunamadı. İncelemeden önce bağlantıları düzelt.'}</p>}
    <details><summary>{en ? 'Inspect current evidence' : 'Güncel dayanakları incele'}</summary>
      {current.entries.map(entry => {
        const kind = entry.key.split(':')[0]
        const fields = JSON.parse(entry.content) as unknown[]
        return <div className="checkpoint-entry" key={entry.key}><b>{entry.label}</b><dl>{fields.map((value, index) => value !== undefined && value !== null && value !== '' && <div key={index}>
          <dt>{fieldNames[kind]?.[index]?.[en ? 1 : 0] ?? index}</dt><dd>{displayValue(value, en)}</dd>
        </div>)}</dl></div>
      })}
    </details>
    <div className="decision-card-actions">
      <button type="button" disabled={busy} onClick={() => void refresh()}><RefreshCw size={12}/>{en ? 'Refresh' : 'Yenile'}</button>
      <button type="button" disabled={busy || !current.sourceCount || current.missing.length > 0 || comparison.status === 'current'} onClick={() => void review()}><CheckCircle2 size={12}/>{en ? 'Mark as reviewed' : 'İnceledim, kaydet'}</button>
    </div>
    {!current.sourceCount && <small>{en ? 'Link at least one source to review.' : 'İncelemek için en az bir dayanak bağla.'}</small>}
  </section>
}
