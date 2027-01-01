import { useState, type FormEvent } from 'react'
import { BarChart3, LoaderCircle, Save } from 'lucide-react'
import { api } from './api'
import { assessmentCriteria, summarizeConceptAssessments, type AssessmentCriterion, type AssessmentScores, type ConceptBranch } from './creativeUtils'
import { usePreferences } from './preferences'
import { ConceptSensitivityPanel } from './ConceptSensitivityPanel'
import './conceptScorecard.css'

const labels: Record<AssessmentCriterion, [string, string]> = {
  brandFit: ['Marka uyumu', 'Brand fit'],
  audienceFit: ['Hedef kitle uyumu', 'Audience fit'],
  originality: ['Özgünlük', 'Originality'],
  feasibility: ['Uygulanabilirlik', 'Feasibility'],
}

export function ConceptScorecard({ branches, voterId, onSaved, projectId }: { branches: ConceptBranch[]; voterId: string; onSaved: (branches: ConceptBranch[]) => void; projectId?: string }) {
  const { language } = usePreferences(); const tr = language === 'tr'
  const [editing, setEditing] = useState('')
  const [scores, setScores] = useState<Partial<AssessmentScores>>({})
  const [note, setNote] = useState(''); const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(''); const [error, setError] = useState('')
  const ordered = [...branches].sort((a, b) => a.angle.localeCompare(b.angle, 'tr'))
  const label = (key: AssessmentCriterion) => labels[key][tr ? 0 : 1]
  const edit = (branch: ConceptBranch) => {
    const previous = branch.assessments?.find(item => item.reviewer === voterId)
    setEditing(branch.id); setScores(previous?.scores ?? {}); setNote(previous?.note ?? ''); setStatus(''); setError('')
  }
  const save = async (event: FormEvent) => {
    event.preventDefault()
    const branch = branches.find(item => item.id === editing)
    if (!branch || assessmentCriteria.some(key => !scores[key])) return
    setBusy(true); setError('')
    try {
      onSaved(await api.assessConceptBranch(branch.briefId, branch.id, voterId, scores as AssessmentScores, note))
      setEditing(''); setStatus(tr ? 'Değerlendirme kaydedildi.' : 'Assessment saved.')
    } catch { setError(tr ? 'Değerlendirme kaydedilemedi. Tekrar dene.' : 'Could not save the assessment. Try again.') }
    finally { setBusy(false) }
  }
  return <section className="concept-scorecard" aria-label={tr ? 'Konsept karşılaştırması' : 'Concept comparison'}>
    <div className="scorecard-heading"><span><BarChart3 size={17}/></span><div><h4>{tr ? 'Konsept karşılaştırması' : 'Concept comparison'}</h4><p>{tr ? 'Her yönü dört ölçütte 1–5 arasında değerlendir. Puanlar eşit ağırlıklıdır.' : 'Rate each direction from 1–5 on four equally weighted criteria.'}</p></div></div>
    <div className="scorecard-grid">{ordered.map(branch => {
      const summary = summarizeConceptAssessments(branch.assessments)
      const own = branch.assessments?.some(item => item.reviewer === voterId)
      return <article key={branch.id} className="scorecard-item"><div className="scorecard-item-head"><b>{branch.title}</b><strong>{summary ? `${summary.overall.toFixed(1)} / 5` : '—'}</strong></div>
        <small>{summary ? `${summary.count} ${tr ? 'değerlendirme' : 'assessments'}` : tr ? 'Henüz değerlendirme yok' : 'No assessments yet'}</small>
        <dl>{assessmentCriteria.map(key => <div key={key}><dt>{label(key)}</dt><dd>{summary ? summary.averages[key].toFixed(1) : '—'}</dd></div>)}</dl>
        <button type="button" className="button button-quiet" disabled={busy} onClick={() => edit(branch)}>{own ? tr ? 'Puanımı düzenle' : 'Edit my rating' : tr ? 'Değerlendir' : 'Evaluate'}</button>
      </article>
    })}</div>
    {branches.length > 1 && <ConceptSensitivityPanel branches={branches} projectId={projectId}/>}
    {editing && <form className="scorecard-form" onSubmit={event => void save(event)}><b>{tr ? 'Değerlendirilen yön' : 'Direction'} · {branches.find(item => item.id === editing)?.title}</b>
      <div className="scorecard-fields">{assessmentCriteria.map(key => <label key={key}>{label(key)}<select required value={scores[key] ?? ''} onChange={event => setScores(current => ({ ...current, [key]: Number(event.target.value) }))}><option value="">{tr ? 'Puan seç' : 'Choose score'}</option>{[1, 2, 3, 4, 5].map(value => <option key={value} value={value}>{value}</option>)}</select></label>)}</div>
      <label>{tr ? 'Gerekçe (isteğe bağlı)' : 'Rationale (optional)'}<textarea maxLength={300} rows={2} value={note} onChange={event => setNote(event.target.value)} placeholder={tr ? 'Puanını etkileyen gözlemi yaz…' : 'Describe the observation behind your rating…'}/></label>
      {error && <p role="alert">{error}</p>}<div className="scorecard-actions"><button type="button" className="button button-quiet" disabled={busy} onClick={() => setEditing('')}>{tr ? 'Vazgeç' : 'Cancel'}</button><button className="button button-primary" disabled={busy}>{busy ? <LoaderCircle className="spin" size={14}/> : <Save size={14}/>} {tr ? 'Puanları kaydet' : 'Save ratings'}</button></div>
    </form>}
    {status && <p role="status">{status}</p>}
    <p className="scorecard-note">{tr ? 'Puanlar karar vermeyi destekler. Seçilen yönü ve karar gerekçesini fikir kartlarından kaydedebilirsin.' : 'Ratings support the decision. Choose a direction and record the rationale on the concept cards.'}</p>
  </section>
}
