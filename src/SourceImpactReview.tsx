import { useState } from 'react'
import { conceptSourceSignature } from './conceptStoryboard'
import { compareSourceFields, sourceReviewGroups } from './sourceReview'
import type { ConceptBranch } from './creativeUtils'
import type { StoryboardScene } from './storyboard'

type Group = ReturnType<typeof sourceReviewGroups>[number]
export type SourceReviewSelection = { ids: string[]; key: string; signature: string }

function ImpactGroup({ group, en, onReview }: { group: Group; en: boolean; onReview: (review: SourceReviewSelection) => void }) {
  const [selected, setSelected] = useState<string[]>([])
  const fields = compareSourceFields(group.source.signature, group.branch)
  const labels = { title: en ? 'Title' : 'Başlık', concept: en ? 'Concept' : 'Konsept', visual: en ? 'Visual direction' : 'Görsel yön' }
  const review = () => {
    const ids = selected.filter(id => group.scenes.some(scene => scene.id === id))
    if (!ids.length || !window.confirm(en ? 'Mark the selected scenes as reviewed? Their content will stay unchanged.' : 'Seçilen sahnelerin kaynağı incelendi olarak işaretlensin mi? Sahne içerikleri korunur.')) return
    onReview({ ids, key: group.key, signature: conceptSourceSignature(group.branch) }); setSelected([])
  }
  return <article className="source-impact-group">
    <b>{group.branch.title}</b>
    {fields ? fields.map(field => <div className="source-impact-field" key={field.field}>
      <b>{labels[field.field]}</b><span>{en ? 'Previous' : 'Önceki'} · {field.before || '—'}</span>
      <span>{en ? 'Current' : 'Güncel'} · {field.after || '—'}</span>
    </div>) : <p>{en ? 'The previous source format could not be compared.' : 'Önceki kaynak biçimi karşılaştırılamadı.'}</p>}
    <div className="source-impact-selection">
      {group.scenes.map(scene => <label key={scene.id}><input type="checkbox" checked={selected.includes(scene.id)}
        onChange={event => { const checked = event.currentTarget.checked; setSelected(current => checked ? [...current, scene.id] : current.filter(id => id !== scene.id)) }}/>{scene.title}</label>)}
    </div>
    <button type="button" className="button button-secondary" disabled={!selected.length} onClick={review}>
      {en ? 'Mark selected sources reviewed' : 'Seçilen kaynakları incelendi işaretle'}</button>
  </article>
}

export function SourceImpactReview({ scenes, branches, en, onReview }: {
  scenes: StoryboardScene[]; branches: ConceptBranch[]; en: boolean; onReview: (review: SourceReviewSelection) => void
}) {
  const groups = sourceReviewGroups(scenes, branches)
  if (!groups.length) return null
  return <section className="source-impact">
    <h3>{en ? 'Source change impact' : 'Kaynak değişikliği etkisi'}</h3>
    <p>{en ? 'Compare source versions and choose the scenes you have reviewed.' : 'Kaynak sürümlerini karşılaştır ve incelediğin sahneleri seç.'}</p>
    {groups.map(group => <ImpactGroup key={group.key} group={group} en={en} onReview={onReview}/>)}
  </section>
}
