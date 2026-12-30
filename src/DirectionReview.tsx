import { useState, type FormEvent } from 'react'
import { Fingerprint, LoaderCircle, Pencil, Save } from 'lucide-react'
import { api } from './api'
import { compareConceptDirections, validateConceptRefinement } from './conceptDistinctiveness'
import type { ConceptBranch, CreativeBriefInput, BrandMemoryInput } from './creativeUtils'
import { usePreferences } from './preferences'
import './conceptDistinctiveness.css'

export function ConceptDistinctiveness({ branches, brief, memory }: { branches: ConceptBranch[]; brief: CreativeBriefInput; memory?: BrandMemoryInput }) {
  const en = usePreferences().language === 'en'
  const pairs = compareConceptDirections(branches, brief, memory)
  return <section className="distinctiveness-panel">
    <header><span><Fingerprint size={19}/></span><div><h4>{en ? 'Direction overlap' : 'Konsept ayrışması'}</h4>
      <p>{en ? 'Compare shared words in concepts and visual directions.' : 'Konsept ve görsel yönlerde ortak kullanılan sözcükleri karşılaştır.'}</p></div></header>
    <div className="distinctiveness-pairs">{pairs.map(({ left, right, concept, visual }) => <details key={`${left.id}:${right.id}`}>
      <summary><b>{left.title} / {right.title}</b><span>{concept.high || visual.high ? (en ? 'Review overlap' : 'Örtüşmeyi incele') : (en ? 'Compare' : 'Karşılaştır')}</span></summary>
      {([['concept', concept], ['visual', visual]] as const).map(([kind, result]) => <div className="distinctiveness-result" key={kind}>
        <strong>{kind === 'concept' ? (en ? 'Concept' : 'Konsept') : (en ? 'Visual direction' : 'Görsel yön')}</strong>
        <p>{result.overlap === null ? (en ? 'Too few distinct words to compare.' : 'Karşılaştırmak için yeterli farklı sözcük yok.') :
          `${Math.round(result.overlap * 100)}% ${en ? 'word overlap' : 'sözcük örtüşmesi'}`}</p>
        {result.shared.length > 0 && <p><b>{en ? 'Shared' : 'Ortak'}</b> · {result.shared.join(', ')}</p>}
        {result.uniqueA.length > 0 && <p><b>{left.title}</b> · {result.uniqueA.join(', ')}</p>}
        {result.uniqueB.length > 0 && <p><b>{right.title}</b> · {result.uniqueB.join(', ')}</p>}
        {result.high && <p className="distinctiveness-tip">{en ? 'Try changing the central action, setting, or visual composition of one direction.' : 'Yönlerden birinin temel eylemini, ortamını veya görsel düzenini değiştirmeyi dene.'}</p>}
      </div>)}
    </details>)}</div>
    <p className="distinctiveness-note">{en ? 'This compares exact words after excluding common and brief-specific terms. It cannot establish originality or detect semantic similarity.' : 'Ortak ve brief’e özgü sözcükler ayıklanarak birebir sözcük örtüşmesi hesaplanır. Bu ölçüm özgünlüğü kanıtlamaz ve anlam benzerliğini saptamaz.'}</p>
  </section>
}

export function ConceptRefinement({ branch, onSaved, notify }: { branch: ConceptBranch; onSaved: (branches: ConceptBranch[]) => void; notify: (message: string, type?: 'success' | 'error') => void }) {
  const en = usePreferences().language === 'en'
  const [editing, setEditing] = useState(false)
  const [concept, setConcept] = useState('')
  const [visual, setVisual] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const save = async (event: FormEvent) => {
    event.preventDefault()
    const problem = validateConceptRefinement({ title: branch.title, concept, visual })
    if (problem) { setError(problem); return }
    setBusy(true); setError('')
    try {
      onSaved(await api.refineConceptBranch(branch.briefId, branch.id, { concept, visual }))
      setEditing(false); notify(en ? 'Direction updated.' : 'Konsept yönü güncellendi.')
    } catch (reason) { setError(reason instanceof Error ? reason.message : (en ? 'Could not save.' : 'Kaydedilemedi.')) }
    finally { setBusy(false) }
  }
  if (!editing) return <button type="button" className="concept-select-button" onClick={() => {
    setConcept(branch.concept); setVisual(branch.visual); setError(''); setEditing(true)
  }}><Pencil size={13}/> {en ? 'Refine direction' : 'Yönü geliştir'}</button>
  return <form className="concept-refinement-form" onSubmit={event => void save(event)}>
    <label>{en ? 'Concept' : 'Konsept'}<textarea required minLength={12} maxLength={600} rows={4} value={concept} onChange={event => setConcept(event.target.value)}/></label>
    <label>{en ? 'Visual direction' : 'Görsel yön'}<textarea required minLength={12} maxLength={600} rows={3} value={visual} onChange={event => setVisual(event.target.value)}/></label>
    <p>{en ? 'Changing this direction clears its votes, ratings and selection. Review it again after saving.' : 'Bu yönü değiştirmek oylarını, puanlarını ve seçimini sıfırlar. Kaydettikten sonra yeniden değerlendirin.'}</p>
    {error && <p role="alert">{error}</p>}
    <div><button type="button" className="button button-quiet" disabled={busy} onClick={() => setEditing(false)}>{en ? 'Cancel' : 'Vazgeç'}</button>
      <button className="button button-primary" disabled={busy}>{busy ? <LoaderCircle size={13} className="spin"/> : <Save size={13}/>} {en ? 'Save' : 'Kaydet'}</button></div>
  </form>
}
