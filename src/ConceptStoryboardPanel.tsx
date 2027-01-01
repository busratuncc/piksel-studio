import { useState } from 'react'
import { Clapperboard, LoaderCircle, Plus } from 'lucide-react'
import { api } from './api'
import type { SavedCreativeBrief } from './api'
import type { ConceptBranch } from './creativeUtils'
import { appendConceptScenes, conceptStoryboardDraft } from './conceptStoryboard'
import type { StoryboardScene } from './storyboard'
import './conceptStoryboard.css'

type Draft = Omit<StoryboardScene, 'id'>
type Source = { brief: SavedCreativeBrief; branch: ConceptBranch }

export function ConceptStoryboardPanel({ projectId, scenes, onAppend, en }: {
  projectId: string; scenes: StoryboardScene[]; onAppend: (scenes: StoryboardScene[], firstId: string) => void; en: boolean
}) {
  const [sources, setSources] = useState<Source[] | null>(null)
  const [sourceId, setSourceId] = useState('')
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [added, setAdded] = useState(false)
  const load = async () => {
    setLoading(true); setError(''); setAdded(false)
    try {
      const briefs = (await api.getCreativeBriefs()).filter(brief => brief.brandMemory?.projectId === projectId)
      const groups = await Promise.all(briefs.map(async brief => (await api.getConceptBranches(brief.id))
        .filter(branch => branch.selected).map(branch => ({ brief, branch }))))
      setSources(groups.flat()); setSourceId(''); setDrafts([])
    } catch { setError(en ? 'Could not load concepts.' : 'Konseptler yüklenemedi.') } finally { setLoading(false) }
  }
  const choose = (id: string) => {
    setSourceId(id); setAdded(false); setError('')
    const source = sources?.find(item => item.branch.id === id)
    setDrafts(source ? conceptStoryboardDraft(source.branch, source.brief.brandMemory, en) : [])
  }
  const update = (index: number, patch: Partial<Draft>) => setDrafts(current => current.map((item, i) => i === index ? { ...item, ...patch } : item))
  const append = () => {
    const result = appendConceptScenes(scenes, drafts, () => crypto.randomUUID())
    if (!result.ok) { setError(result.error); return }
    onAppend(result.scenes, result.firstId); setDrafts([]); setSourceId(''); setAdded(true); setError('')
  }
  return <details className="panel concept-storyboard">
    <summary><span><Clapperboard size={17}/></span><span><b>{en ? 'Concept to storyboard' : 'Konseptten storyboard’a'}</b>
      <small>{en ? 'Turn a selected direction into an editable three-scene draft.' : 'Seçilen yaratıcı yönden düzenlenebilir üç sahnelik taslak oluştur.'}</small></span></summary>
    <button type="button" className="button button-quiet" disabled={loading} onClick={() => void load()}>
      {loading && <LoaderCircle size={14} className="spin"/>}{sources ? (en ? 'Refresh concepts' : 'Konseptleri yenile') : (en ? 'Load selected concepts' : 'Seçilen konseptleri getir')}</button>
    {error && <p role="alert">{error}</p>}
    {sources?.length === 0 && <p>{en ? 'No selected concepts linked to this project yet.' : 'Bu projeye bağlı seçilmiş konsept henüz yok.'}</p>}
    {!!sources?.length && <label>{en ? 'Source concept' : 'Kaynak konsept'}<select value={sourceId} onChange={event => choose(event.target.value)}>
      <option value="">{en ? 'Choose a concept' : 'Konsept seç'}</option>
      {sources.map(({ branch, brief }) => <option key={branch.id} value={branch.id}>{brief.brand} · {branch.title}</option>)}
    </select></label>}
    {drafts.map((draft, index) => <fieldset key={index}><legend>{en ? 'Scene' : 'Sahne'} {index + 1}</legend>
      <label>{en ? 'Title' : 'Başlık'}<input maxLength={100} value={draft.title} onChange={event => update(index, { title: event.target.value })}/></label>
      <label>{en ? 'Visual direction' : 'Görsel yön'}<textarea maxLength={500} value={draft.visual} onChange={event => update(index, { visual: event.target.value })}/></label>
      <label>{en ? 'Narration' : 'Anlatım'}<textarea maxLength={500} value={draft.narration} onChange={event => update(index, { narration: event.target.value })}/></label>
      <label>{en ? 'Seconds' : 'Saniye'}<input type="number" min={1} max={120} value={draft.seconds} onChange={event => update(index, { seconds: Number(event.target.value) })}/></label>
    </fieldset>)}
    {drafts.length > 0 && <button type="button" className="button button-primary" disabled={scenes.length + drafts.length > 40} onClick={append}>
      <Plus size={14}/>{en ? 'Append to draft' : 'Taslağın sonuna ekle'}</button>}
    {drafts.length > 0 && scenes.length + drafts.length > 40 && <p>{en ? 'The 40-scene limit would be exceeded.' : '40 sahne sınırı aşılacak.'}</p>}
    {added && <p role="status">{en ? 'Scenes added to the draft. Save the storyboard to keep them.' : 'Sahneler taslağa eklendi. Kalıcı olması için storyboard’u kaydet.'}</p>}
  </details>
}
