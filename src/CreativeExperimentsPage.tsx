import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, FlaskConical, LoaderCircle, Plus, Save } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { api } from './api'
import { compareExperiment, validateExperimentPlan, validateExperimentResult, type ExperimentPlan, type ExperimentResult } from './creativeExperiment'
import { usePreferences } from './preferences'
import { ExperimentUncertaintyPanel } from './ExperimentUncertaintyPanel'
import { ExperimentSampleCalculator } from './ExperimentSampleCalculator'
import type { Project } from './types'
import './creativeExperiments.css'

const blankPlan = (): ExperimentPlan => ({ title: '', hypothesis: '', metric: '', variantA: '', variantB: '', minSample: 30, targetLift: 5, conceptTitle: '' })
const blankResult = (): ExperimentResult => ({ trialsA: 0, successesA: 0, trialsB: 0, successesB: 0, observation: '' })

export function CreativeExperimentsPage({ notify }: { notify: (message: string, type?: 'success' | 'error') => void }) {
  const { id = '' } = useParams(); const { language } = usePreferences(); const tr = language === 'tr'
  const [project, setProject] = useState<Project>(); const [loading, setLoading] = useState(true)
  const [plan, setPlan] = useState<ExperimentPlan>(blankPlan); const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(''); const [result, setResult] = useState<ExperimentResult>(blankResult)
  const [busy, setBusy] = useState(false); const [error, setError] = useState('')
  const [concepts, setConcepts] = useState<string[]>([])
  useEffect(() => {
    let live = true; setLoading(true); setError(''); setCreating(false); setEditing(''); setPlan(blankPlan()); setConcepts([])
    api.getProject(id).then(value => { if (live) setProject(value) }).catch(() => { if (live) { setProject(undefined); setError(tr ? 'Proje yüklenemedi.' : 'Could not load project.') } }).finally(() => { if (live) setLoading(false) })
    void api.getCreativeBriefs().then(async briefs => {
      const groups = await Promise.all(briefs.filter(brief => brief.brandMemory?.projectId === id).map(brief => api.getConceptBranches(brief.id)))
      if (live) setConcepts([...new Set(groups.flat().filter(branch => branch.selected).map(branch => branch.title))])
    }).catch(() => {})
    return () => { live = false }
  }, [id, tr])
  const add = async (event: FormEvent) => {
    event.preventDefault(); setError('')
    const invalid = validateExperimentPlan(plan)
    if (invalid) { setError(tr ? invalid : 'Check all fields, distinct variants, sample size and target difference.'); return }
    setBusy(true)
    try {
      const created = await api.createCreativeExperiment(id, plan)
      setProject(current => current ? { ...current, creativeExperiments: [created, ...(current.creativeExperiments ?? [])] } : current)
      setPlan(blankPlan()); setCreating(false); notify(tr ? 'Yaratıcı deneme planı kaydedildi.' : 'Creative experiment plan saved.')
    } catch { setError(tr ? 'Deneme kaydedilemedi.' : 'Could not save experiment.') } finally { setBusy(false) }
  }
  const saveResult = async (event: FormEvent) => {
    event.preventDefault(); setError('')
    const invalid = validateExperimentResult(result)
    if (invalid) { setError(tr ? invalid : 'Enter valid counts. Successes cannot exceed observations.'); return }
    setBusy(true)
    try {
      const saved = await api.saveCreativeExperimentResult(id, editing, result)
      setProject(current => current ? { ...current, creativeExperiments: (current.creativeExperiments ?? []).map(item => item.id === saved.id ? saved : item) } : current)
      setEditing(''); notify(tr ? 'Deneme sonuçları kaydedildi.' : 'Experiment results saved.')
    } catch { setError(tr ? 'Sonuçlar kaydedilemedi.' : 'Could not save results.') } finally { setBusy(false) }
  }
  if (loading) return <div className="loading-screen"><LoaderCircle className="spin" size={22}/></div>
  if (!project) return <div className="page-content"><Link to="/projects" className="back-link"><ArrowLeft size={16}/>{tr ? 'Projelere dön' : 'Back to projects'}</Link><p role="alert">{error || (tr ? 'Proje bulunamadı.' : 'Project not found.')}</p></div>
  const fields: Array<{ key: 'title' | 'hypothesis' | 'metric' | 'variantA' | 'variantB'; label: string }> = [
    { key: 'title', label: tr ? 'Deneme adı' : 'Experiment name' }, { key: 'hypothesis', label: tr ? 'Hipotez' : 'Hypothesis' },
    { key: 'metric', label: tr ? 'Başarı olayı' : 'Success event' }, { key: 'variantA', label: tr ? 'A varyantı' : 'Variant A' }, { key: 'variantB', label: tr ? 'B varyantı' : 'Variant B' },
  ]
  return <div className="page-content experiment-page"><Link to={`/projects/${id}`} className="back-link"><ArrowLeft size={16}/>{tr ? 'Projeye dön' : 'Back to project'}</Link>
    <div className="page-heading"><div><div className="eyebrow">{project.name}</div><h1>{tr ? 'Yaratıcı denemeler' : 'Creative experiments'}</h1><p>{tr ? 'İki yaratıcı yönü aynı başarı ölçütüyle karşılaştır.' : 'Compare two creative directions using the same success measure.'}</p></div>
      <button className="button button-primary" disabled={busy} onClick={() => { setCreating(!creating); setEditing(''); setError('') }}><Plus size={16}/>{tr ? 'Deneme planla' : 'Plan experiment'}</button></div>
    {error && <p className="experiment-error" role="alert">{error}</p>}
    {creating && <form className="panel experiment-form" onSubmit={event => void add(event)}><h2>{tr ? 'Yeni deneme planı' : 'New experiment plan'}</h2>
      {fields.map(({ key, label }) => <label key={key}>{label}<input required minLength={3} maxLength={300} value={plan[key]} onChange={event => setPlan(current => ({ ...current, [key]: event.target.value }))}/></label>)}
      {concepts.length > 0 && <label>{tr ? 'İlişkili seçilmiş konsept (isteğe bağlı)' : 'Selected concept (optional)'}<select value={plan.conceptTitle} onChange={event => setPlan(current => ({ ...current, conceptTitle: event.target.value }))}><option value="">{tr ? 'Seçme' : 'None'}</option>{concepts.map(title => <option key={title}>{title}</option>)}</select></label>}
      <div className="experiment-fields"><label>{tr ? 'Varyant başına minimum gözlem' : 'Minimum observations per variant'}<input type="number" required min={1} max={100000} step={1} value={plan.minSample} onChange={event => setPlan(current => ({ ...current, minSample: Number(event.target.value), samplePlan: undefined }))}/></label>
      <label>{tr ? 'Hedef fark (yüzde puanı)' : 'Target difference (percentage points)'}<input type="number" required min={0.01} max={100} step="any" value={plan.targetLift} onChange={event => setPlan(current => ({ ...current, targetLift: Number(event.target.value), samplePlan: undefined }))}/></label></div>
      <ExperimentSampleCalculator lift={plan.targetLift} applied={plan.samplePlan} tr={tr} onApply={(samplePlan, minSample) =>
        setPlan(current => ({ ...current, samplePlan, minSample }))}/>
      <button className="button button-primary" disabled={busy}><Save size={15}/>{tr ? 'Planı kaydet' : 'Save plan'}</button></form>}
    <div className="experiment-list">{(project.creativeExperiments ?? []).map(item => <article className="panel experiment-card" key={item.id}>
      <div className="experiment-card-heading"><span><FlaskConical size={18}/></span><div><h2>{item.title}</h2><small>{item.metric} · {item.minSample} {tr ? 'minimum gözlem' : 'minimum observations'}</small></div></div>
      <p>{item.hypothesis}</p>{item.conceptTitle && <small>{tr ? 'İlişkili konsept' : 'Related concept'} · {item.conceptTitle}</small>}
      {item.samplePlan && <small>{tr ? 'Örneklem varsayımları' : 'Sample assumptions'} · A %{item.samplePlan.baselineRate} · {tr ? 'Güç' : 'Power'} %{item.samplePlan.power} · {item.samplePlan.direction === 'increase' ? (tr ? 'Artış' : 'Increase') : (tr ? 'Azalış' : 'Decrease')} · {tr ? 'İki yönlü %5' : 'Two-sided 5%'}</small>}
      <div className="experiment-fields"><div><b>A</b> · {item.variantA}</div><div><b>B</b> · {item.variantB}</div></div>
      {item.result && <ResultSummary plan={item} result={item.result} tr={tr}/>}
      {editing === item.id ? <form className="experiment-form" onSubmit={event => void saveResult(event)}><div className="experiment-fields">{(['trialsA', 'successesA', 'trialsB', 'successesB'] as const).map(key => <label key={key}>{({ trialsA: tr ? 'A gözlem' : 'A observations', successesA: tr ? 'A başarı' : 'A successes', trialsB: tr ? 'B gözlem' : 'B observations', successesB: tr ? 'B başarı' : 'B successes' })[key]}<input type="number" required min={key.startsWith('trials') ? 1 : 0} max={100000000} step={1} value={result[key] || (key.startsWith('trials') ? '' : 0)} onChange={event => setResult(current => ({ ...current, [key]: Number(event.target.value) }))}/></label>)}</div>
      <label>{tr ? 'Gözlem notu' : 'Observation notes'}<textarea maxLength={500} value={result.observation} onChange={event => setResult(current => ({ ...current, observation: event.target.value }))}/></label>
      <div className="experiment-actions"><button type="button" className="button button-quiet" onClick={() => setEditing('')}>{tr ? 'Vazgeç' : 'Cancel'}</button><button className="button button-primary" disabled={busy}>{tr ? 'Sonuçları kaydet' : 'Save results'}</button></div></form> : <button className="button button-secondary" onClick={() => { setEditing(item.id); setCreating(false); setResult(item.result ?? blankResult()); setError('') }}>{item.result ? tr ? 'Sonuçları düzenle' : 'Edit results' : tr ? 'Sonuç gir' : 'Enter results'}</button>}
    </article>)}</div>
    {!creating && !project.creativeExperiments?.length && <div className="panel experiment-card"><FlaskConical size={20}/><p>{tr ? 'İlk denemeni planlayarak bir yaratıcı varsayımı sınayabilirsin.' : 'Plan your first experiment to test a creative assumption.'}</p></div>}
  </div>
}

function ResultSummary({ plan, result, tr }: { plan: ExperimentPlan; result: ExperimentResult; tr: boolean }) {
  const comparison = compareExperiment(plan, result)
  if (!comparison) return null
  const outcomes = tr ? { insufficient: 'Minimum gözlem sayısına henüz ulaşılmadı.', 'b-ahead': 'B varyantı hedef farkı aştı veya karşıladı.', 'a-ahead': 'A varyantı hedef farkı aştı veya karşıladı.', 'below-target': 'Gözlenen fark hedefin altında.' } : { insufficient: 'Minimum sample size has not been reached.', 'b-ahead': 'B meets the target difference.', 'a-ahead': 'A meets the target difference.', 'below-target': 'Observed difference is below target.' }
  return <div className="experiment-result"><b>A %{comparison.rateA.toFixed(1)} · B %{comparison.rateB.toFixed(1)}</b><span>{tr ? 'B − A farkı' : 'B − A difference'} · {comparison.difference > 0 ? '+' : ''}{comparison.difference.toFixed(1)} {tr ? 'yüzde puanı' : 'percentage points'}</span><span>{outcomes[comparison.outcome]}</span><ExperimentUncertaintyPanel plan={plan} result={result} tr={tr}/>{result.observation && <p>{result.observation}</p>}</div>
}
