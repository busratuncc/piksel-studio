import { useMemo, useState } from 'react'
import { compareForkFields, type DiffPart } from './conceptChangeDiff'
import type { ConceptBranch } from './creativeUtils'
import './conceptChangeComparison.css'

function Highlight({ parts }: { parts: DiffPart[] }) {
  return <>{parts.map((part, index) => part.kind === 'removed' ? <del key={index}>{part.text}</del>
    : part.kind === 'added' ? <ins key={index}>{part.text}</ins> : <span key={index}>{part.text}</span>)}</>
}

export function ConceptChangeComparison({ parent, branch, en }: { parent: ConceptBranch; branch: ConceptBranch; en: boolean }) {
  const [open, setOpen] = useState(false)
  const fields = useMemo(() => open ? compareForkFields(parent, branch) : [], [open, parent, branch])
  const labels = { title: en ? 'Title' : 'Başlık', concept: en ? 'Concept' : 'Konsept', visual: en ? 'Visual direction' : 'Görsel yön' }
  return <details className="concept-change-comparison" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{en ? 'Compare with source' : 'Kaynakla değişiklikleri karşılaştır'}</summary>
    {open && <>
      <p>{en ? 'Compares the current source and alternative texts. Underlined additions and crossed-out removals show text changes.' : 'Kaynağın ve alternatifin güncel metinlerini karşılaştırır. Eklenen ve çıkarılan ifadeler işaretlenir.'}</p>
      {fields.map(({ field, before, after, diff }) => <section key={field} className="concept-change-field">
        <b>{labels[field]} · {diff && !diff.changed ? (en ? 'Unchanged' : 'Değişmedi') : (en ? 'Compared' : 'Karşılaştırma')}</b>
        <div className="concept-change-columns">
          <div><small>{en ? 'Current source' : 'Güncel kaynak'}</small><p>{diff ? <Highlight parts={diff.previous}/> : before}</p></div>
          <div><small>{en ? 'Alternative' : 'Alternatif'}</small><p>{diff ? <Highlight parts={diff.current}/> : after}</p></div>
        </div>
        {!diff && <small>{en ? 'Text is too long for highlighting.' : 'Metin vurgulama için fazla uzun.'}</small>}
      </section>)}
      <small>{en ? 'The source may have changed since the alternative was created.' : 'Kaynak, alternatif oluşturulduktan sonra değişmiş olabilir.'}</small>
    </>}
  </details>
}
