import { useState, type FormEvent } from 'react'
import { GitCompareArrows, LoaderCircle } from 'lucide-react'
import { api, type SavedCreativeBrief } from './api'
import { compareBriefInputs, validateBriefRevision, type BriefField } from './briefRevisions'
import type { CreativeBriefInput, CreativeGoal, CreativeTone } from './creativeUtils'
import { usePreferences } from './preferences'
import './briefRevisions.css'

const labels: Record<BriefField, [string, string]> = {
  brand: ['Marka', 'Brand'], audience: ['Hedef kitle', 'Audience'], challenge: ['İhtiyaç', 'Challenge'],
  tone: ['Ton', 'Tone'], goal: ['Hedef', 'Goal']
}
const tones: CreativeTone[] = ['Cesur', 'Sakin', 'Oyuncu', 'Premium']
const goals: CreativeGoal[] = ['Farkındalık', 'Etkileşim', 'Dönüşüm', 'Topluluk']

export function BriefRevisionTools({ brief, briefs, onSaved, notify }: {
  brief: SavedCreativeBrief; briefs: SavedCreativeBrief[]; onSaved: (brief: SavedCreativeBrief) => void
  notify: (message: string, type?: 'success' | 'error') => void
}) {
  const en = usePreferences().language === 'en'
  const [draft, setDraft] = useState<CreativeBriefInput>({
    brand: brief.brand, audience: brief.audience, challenge: brief.challenge, tone: brief.tone, goal: brief.goal
  })
  const [note, setNote] = useState('')
  const [compareId, setCompareId] = useState(brief.revision?.parentId ?? brief.id)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const root = brief.revision?.rootId ?? brief.id
  const versions = briefs.filter(item => item.id === root || item.revision?.rootId === root)
    .sort((a, b) => (a.revision?.number ?? 1) - (b.revision?.number ?? 1))
  const comparison = versions.find(item => item.id === compareId) ?? brief
  const changes = compareBriefInputs(comparison, brief)
  const draftChanges = compareBriefInputs(brief, draft)
  const update = <K extends BriefField>(key: K, value: CreativeBriefInput[K]) => setDraft(current => ({ ...current, [key]: value }))
  const save = async (event: FormEvent) => {
    event.preventDefault()
    const problem = validateBriefRevision(brief, draft, note)
    if (problem) { setError(problem); return }
    setBusy(true); setError('')
    try {
      const next = await api.createBriefRevision(brief.id, draft, note)
      onSaved(next); setNote(''); notify(en ? 'New brief version saved.' : 'Yeni brief sürümü kaydedildi.')
    } catch (reason) { setError(reason instanceof Error ? reason.message : (en ? 'Could not save version.' : 'Sürüm kaydedilemedi.')) }
    finally { setBusy(false) }
  }
  return <details className="brief-revisions">
    <summary><GitCompareArrows size={13}/> {en ? 'Versions and revisions' : 'Sürümler ve revizyon'}</summary>
    {brief.revision && <p>{en ? 'Revision note' : 'Revizyon gerekçesi'} · {brief.revision.note}</p>}
    {versions.length > 1 && <div className="brief-version-compare">
      <label>{en ? 'Compare this version with' : 'Bu sürümü karşılaştır'}<select value={compareId} onChange={event => setCompareId(event.target.value)}>
        {versions.map(item => <option key={item.id} value={item.id}>v{item.revision?.number ?? 1} · {item.brand}</option>)}
      </select></label>
      {changes.length ? changes.map(change => <div key={change.key}><b>{labels[change.key][en ? 1 : 0]}</b><span>{change.before} → {change.after}</span></div>)
        : <p>{en ? 'No field differences.' : 'Alan farkı yok.'}</p>}
    </div>}
    <form onSubmit={event => void save(event)}>
      <b>{en ? 'Create a new version' : 'Yeni sürüm oluştur'}</b>
      <label>{labels.brand[en ? 1 : 0]}<input required minLength={2} maxLength={60} value={draft.brand} onChange={event => update('brand', event.target.value)}/></label>
      <label>{labels.audience[en ? 1 : 0]}<input required minLength={3} maxLength={100} value={draft.audience} onChange={event => update('audience', event.target.value)}/></label>
      <label>{labels.challenge[en ? 1 : 0]}<textarea required minLength={8} maxLength={220} rows={3} value={draft.challenge} onChange={event => update('challenge', event.target.value)}/></label>
      <label>{labels.tone[en ? 1 : 0]}<select value={draft.tone} onChange={event => update('tone', event.target.value as CreativeTone)}>{tones.map(value => <option key={value}>{value}</option>)}</select></label>
      <label>{labels.goal[en ? 1 : 0]}<select value={draft.goal} onChange={event => update('goal', event.target.value as CreativeGoal)}>{goals.map(value => <option key={value}>{value}</option>)}</select></label>
      <label>{en ? 'Reason for revision' : 'Değişiklik gerekçesi'}<textarea required minLength={8} maxLength={220} rows={2} value={note} onChange={event => setNote(event.target.value)}/></label>
      <small>{draftChanges.length} {en ? 'fields changed. The previous version and its concepts remain intact.' : 'alan değişti. Önceki sürüm ve konseptleri korunur.'}</small>
      {error && <p role="alert">{error}</p>}
      <button className="button button-primary" disabled={busy || !draftChanges.length}>{busy && <LoaderCircle className="spin" size={13}/>} {en ? 'Save new version' : 'Yeni sürümü kaydet'}</button>
    </form>
  </details>
}
