import { useState, type FormEvent } from 'react'
import { ClipboardList, LoaderCircle } from 'lucide-react'
import { api, type SavedCreativeBrief } from './api'
import type { BriefCoverageEntry, BriefCriterion, ConceptBranch } from './creativeUtils'
import { briefCoverageCriteria, briefCoverageSignature, summarizeBriefCoverage, validateBriefCoverage } from './briefCoverage'
import { usePreferences } from './preferences'
import { briefRevisionPlan } from './briefRevisionPlan'
import { BriefRevisionPlanPanel } from './BriefRevisionPlanPanel'
import './briefCoverage.css'

const labels: Record<BriefCriterion, [string, string]> = {
  audience: ['Hedef kitle', 'Audience'], challenge: ['İhtiyaç', 'Challenge'], goal: ['Hedef', 'Goal'],
  tone: ['Marka tonu', 'Brand tone'], promise: ['Marka vaadi', 'Brand promise']
}

export function BriefCoveragePanel({ brief, branch, reviewer, onSaved, notify }: {
  brief: SavedCreativeBrief; branch: ConceptBranch; reviewer: string
  onSaved: (branches: ConceptBranch[]) => void
  notify: (message: string, type?: 'success' | 'error') => void
}) {
  const en = usePreferences().language === 'en'
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<Partial<Record<BriefCriterion, { status: BriefCoverageEntry['status'] | ''; evidence: string }>>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const summary = summarizeBriefCoverage(brief, branch, brief.brandMemory)
  const plan = briefRevisionPlan(brief, branch, brief.brandMemory, en)
  const start = () => {
    setDraft(Object.fromEntries((branch.briefCoverage?.entries ?? []).map(entry => [entry.criterion, { status: entry.status, evidence: entry.evidence }])))
    setError(''); setOpen(true)
  }
  const update = (key: BriefCriterion, value: Partial<{ status: BriefCoverageEntry['status'] | ''; evidence: string }>) =>
    setDraft(current => ({ ...current, [key]: { status: current[key]?.status ?? '', evidence: current[key]?.evidence ?? '', ...value } }))
  const save = async (event: FormEvent) => {
    event.preventDefault()
    const entries: BriefCoverageEntry[] = briefCoverageCriteria(brief, brief.brandMemory).flatMap(({ key }) => {
      const item = draft[key]
      return item?.status ? [{ criterion: key, status: item.status, evidence: item.evidence }] : []
    })
    const problem = validateBriefCoverage(entries, brief, brief.brandMemory)
    if (problem) { setError(problem); return }
    setBusy(true); setError('')
    try {
      onSaved(await api.saveBriefCoverage(brief.id, branch.id, reviewer, entries, briefCoverageSignature(brief, branch, brief.brandMemory)))
      setOpen(false); notify(en ? 'Brief review saved.' : 'Brief incelemesi kaydedildi.')
    } catch (reason) { setError(reason instanceof Error ? reason.message : (en ? 'Could not save.' : 'Kaydedilemedi.')) }
    finally { setBusy(false) }
  }
  return <section className="brief-coverage">
    <header><ClipboardList size={14}/><b>{en ? 'Brief coverage' : 'Brief uyumu'}</b></header>
    <p>{summary.stale ? (en ? 'Direction changed. Review again.' : 'Yön değişti. Yeniden incele.') :
      summary.current ? `${summary.aligned}/${summary.criteria.length} ${en ? 'aligned' : 'uyumlu'} · ${summary.needsWork} ${en ? 'to improve' : 'geliştirilmeli'}`
        : (en ? 'Not reviewed yet' : 'Henüz incelenmedi')}</p>
    {branch.briefCoverage && <small>{branch.briefCoverage.reviewer} · {new Date(branch.briefCoverage.reviewedAt).toLocaleDateString(en ? 'en-US' : 'tr-TR')}</small>}
    {!open ? <button type="button" className="concept-select-button" onClick={start}>{en ? 'Review brief' : 'Brief’i incele'}</button> :
      <form onSubmit={event => void save(event)}>
        {summary.stale && <p>{en ? 'Previous notes are shown. Check them against the current direction.' : 'Önceki notlar gösteriliyor. Güncel yönle yeniden karşılaştır.'}</p>}
        {summary.criteria.map(({ key, requirement }) => <fieldset key={key}>
          <legend>{labels[key][en ? 1 : 0]}</legend><p>{requirement}</p>
          <label>{en ? 'Assessment' : 'Değerlendirme'}<select value={draft[key]?.status ?? ''} onChange={event => update(key, { status: event.target.value as BriefCoverageEntry['status'] | '' })}>
            <option value="">{en ? 'Not reviewed' : 'İncelenmedi'}</option>
            <option value="aligned">{en ? 'Aligned' : 'Uyumlu'}</option>
            <option value="needs-work">{en ? 'Needs work' : 'Geliştirilmeli'}</option>
          </select></label>
          {draft[key]?.status && <label>{en ? 'Evidence' : 'Somut dayanak'}<textarea required minLength={8} maxLength={300} rows={2} value={draft[key]?.evidence ?? ''} onChange={event => update(key, { evidence: event.target.value })}/></label>}
        </fieldset>)}
        <small>{en ? 'Saving replaces the shared review for this direction.' : 'Kayıt, bu yönün ortak incelemesini günceller.'}</small>
        {error && <p role="alert">{error}</p>}
        <div><button type="button" className="button button-quiet" disabled={busy} onClick={() => setOpen(false)}>{en ? 'Cancel' : 'Vazgeç'}</button>
          <button className="button button-primary" disabled={busy}>{busy && <LoaderCircle size={13} className="spin"/>}{en ? 'Save review' : 'İncelemeyi kaydet'}</button></div>
      </form>}
    {!open && !!plan?.length && <BriefRevisionPlanPanel key={JSON.stringify([branch.id, branch.briefCoverage?.reviewedAt, branch.briefCoverage?.signature, en])}
      title={branch.title} items={plan} en={en}/>}
  </section>
}

export function BriefCoverageSummary({ brief, branch }: { brief?: SavedCreativeBrief; branch: ConceptBranch }) {
  const en = usePreferences().language === 'en'
  if (!brief) return null
  const summary = summarizeBriefCoverage(brief, branch, brief.brandMemory)
  return <div className="brief-coverage-summary">
    <b>{en ? 'Brief coverage' : 'Brief uyumu'}</b>
    <p>{summary.stale ? (en ? 'Review out of date' : 'İnceleme güncel değil') : !summary.current ? (en ? 'Not reviewed' : 'Henüz incelenmedi')
      : `${summary.aligned}/${summary.criteria.length} ${en ? 'aligned' : 'uyumlu'} · ${summary.needsWork} ${en ? 'to improve' : 'geliştirilmeli'}`}</p>
    {summary.current && branch.briefCoverage?.entries.map(entry => <p key={entry.criterion}>
      <b>{labels[entry.criterion][en ? 1 : 0]} · {entry.status === 'aligned' ? (en ? 'Aligned' : 'Uyumlu') : (en ? 'Needs work' : 'Geliştirilmeli')}</b> — {entry.evidence}
    </p>)}
  </div>
}
