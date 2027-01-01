import { useState, type FormEvent } from 'react'
import { GitFork, LoaderCircle } from 'lucide-react'
import { api } from './api'
import { creativeConstraints, type ConceptBranch, type CreativeConstraint } from './creativeUtils'
import { constraintPrompts, validateConceptFork } from './conceptFork'
import { usePreferences } from './preferences'
import { ConstraintLab } from './CreativeConstraintWorkbench'
import type { LabDraft } from './constraintLab'
import { ConceptChangeComparison } from './ConceptChangeComparison'
import './conceptFork.css'

const english: Record<CreativeConstraint, string> = {
  'Tersine çevir': 'Reverse the assumption',
  'Tek öğeye indir': 'Reduce to one element',
  'Katılım ekle': 'Add participation',
  'Bağlamı değiştir': 'Change the setting',
}

export function ConceptLineage({ branch, branches }: { branch: ConceptBranch; branches: ConceptBranch[] }) {
  const en = usePreferences().language === 'en'
  if (!branch.fork) return null
  const parent = branches.find(item => item.id === branch.fork?.parentId)
  return <aside className="concept-lineage">
    <b>{en ? 'Alternative from' : 'Kaynak yön'} · {parent?.title ?? (en ? 'Source unavailable' : 'Kaynak bulunamadı')}</b>
    <p>{en ? english[branch.fork.constraint] : branch.fork.constraint} · {branch.fork.rationale}</p>
    {parent && parent.id !== branch.id && <ConceptChangeComparison parent={parent} branch={branch} en={en}/>}
  </aside>
}

export function ConceptForkForm({ branch, branches, onSaved, notify }: {
  branch: ConceptBranch; branches: ConceptBranch[]; onSaved: (branches: ConceptBranch[]) => void
  notify: (message: string, type?: 'success' | 'error') => void
}) {
  const en = usePreferences().language === 'en'
  const [open, setOpen] = useState(false)
  const [constraint, setConstraint] = useState<CreativeConstraint>('Tersine çevir')
  const [title, setTitle] = useState('')
  const [concept, setConcept] = useState('')
  const [visual, setVisual] = useState('')
  const [rationale, setRationale] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const applyLab = (draft: LabDraft) => {
    const edited = (concept !== branch.concept && !!concept) || (visual !== branch.visual && !!visual) || !!rationale
    if (edited && !window.confirm(en ? 'Replace the edited concept, visual direction and rationale with the lab draft?' : 'Düzenlediğin konsept, görsel yön ve gerekçe laboratuvar taslağıyla değiştirilsin mi?')) return
    setConstraint(draft.constraint); setConcept(draft.concept); setVisual(draft.visual); setRationale(draft.rationale); setError('')
  }
  const start = () => {
    setTitle(''); setConcept(branch.concept); setVisual(branch.visual); setRationale('')
    setConstraint('Tersine çevir'); setError(''); setOpen(true)
  }
  const save = async (event: FormEvent) => {
    event.preventDefault()
    const draft = { title, concept, visual, constraint, rationale }
    const problem = validateConceptFork(branch, draft, branches)
    if (problem) { setError(problem); return }
    setBusy(true); setError('')
    try {
      onSaved(await api.forkConceptBranch(branch.briefId, branch.id, draft))
      setOpen(false); notify(en ? 'Alternative direction created.' : 'Alternatif yön oluşturuldu.')
    } catch (reason) { setError(reason instanceof Error ? reason.message : (en ? 'Could not create direction.' : 'Yön oluşturulamadı.')) }
    finally { setBusy(false) }
  }
  if (!open) return <button type="button" className="concept-fork-open" onClick={start}><GitFork size={13}/> {en ? 'Create alternative' : 'Alternatif yön aç'}</button>
  return <form className="concept-fork-form" onSubmit={event => void save(event)}>
    <b>{en ? 'New direction from this concept' : 'Bu konseptten yeni yön'}</b>
    <ConstraintLab sourceTitle={branch.title} en={en} onApply={applyLab}/>
    <label>{en ? 'Creative constraint' : 'Yaratıcı kısıt'}<select value={constraint} onChange={event => setConstraint(event.target.value as CreativeConstraint)}>
      {creativeConstraints.map(item => <option key={item} value={item}>{en ? english[item] : item}</option>)}
    </select></label>
    <p>{constraintPrompts[constraint][en ? 1 : 0]}</p>
    <label>{en ? 'Direction title' : 'Yeni yönün başlığı'}<input required minLength={4} maxLength={100} value={title} onChange={event => setTitle(event.target.value)}/></label>
    <label>{en ? 'Concept' : 'Konsept'}<textarea required minLength={12} maxLength={600} rows={4} value={concept} onChange={event => setConcept(event.target.value)}/></label>
    <label>{en ? 'Visual direction' : 'Görsel yön'}<textarea required minLength={12} maxLength={600} rows={3} value={visual} onChange={event => setVisual(event.target.value)}/></label>
    <label>{en ? 'What changed and why?' : 'Ne değişti, neden?'}<textarea required minLength={8} maxLength={220} rows={2} value={rationale} onChange={event => setRationale(event.target.value)}/></label>
    <p>{en ? 'The original direction and its votes stay intact. The alternative starts without votes.' : 'Kaynak yön ve oyları korunur. Alternatif yön oysuz başlar.'}</p>
    {error && <p role="alert">{error}</p>}
    <div><button type="button" className="button button-quiet" disabled={busy} onClick={() => setOpen(false)}>{en ? 'Cancel' : 'Vazgeç'}</button>
      <button className="button button-primary" disabled={busy}>{busy && <LoaderCircle size={13} className="spin"/>}{en ? 'Create alternative' : 'Alternatifi kaydet'}</button></div>
  </form>
}
