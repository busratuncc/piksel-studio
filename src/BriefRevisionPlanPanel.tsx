import { useState } from 'react'
import { ClipboardCopy, Download, ListTodo } from 'lucide-react'
import { briefPlanLabels, briefPlanMarkdown, type BriefPlanItem } from './briefRevisionPlan'
import './briefRevisionPlan.css'

export function BriefRevisionPlanPanel({ title, items, en }: { title: string; items: BriefPlanItem[]; en: boolean }) {
  const [draft, setDraft] = useState(items)
  const [excluded, setExcluded] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const selected = draft.filter(item => !excluded.includes(item.criterion))
  const valid = selected.length > 0 && selected.every(item => item.action.trim().length >= 8)
  const markdown = () => briefPlanMarkdown(title, selected, en)
  const download = () => {
    if (!valid) return
    const url = URL.createObjectURL(new Blob([markdown()], { type: 'text/markdown;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = 'piksel-concept-revision.md'; link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage(en ? 'Plan downloaded.' : 'Plan indirildi.')
  }
  const copy = async () => {
    if (!valid) return
    try {
      await navigator.clipboard.writeText(markdown())
      setMessage(en ? 'Plan copied.' : 'Plan kopyalandı.')
    } catch { setMessage(en ? 'Copy unavailable. Download the plan instead.' : 'Kopyalama kullanılamıyor. Planı indirebilirsin.') }
  }
  return <details className="brief-revision-plan">
    <summary><ListTodo size={14}/> {en ? 'Revision plan' : 'Revizyon planı'} · {items.length}</summary>
    <p>{en ? 'Select and edit actions for the current review. Edits are included in the export.' : 'Güncel inceleme için adımları seç ve düzenle. Düzenlemeler dışa aktarılan plana eklenir.'}</p>
    {draft.map(item => <div className="brief-plan-item" key={item.criterion}>
      <label><input type="checkbox" checked={!excluded.includes(item.criterion)} onChange={event => {
        const checked = event.currentTarget.checked
        setExcluded(current => checked ? current.filter(key => key !== item.criterion) : [...current, item.criterion]); setMessage('')
      }}/><b>{briefPlanLabels[item.criterion][en ? 1 : 0]}</b></label>
      <small>{item.state === 'needs-work' ? (en ? 'Needs work' : 'Geliştirilmeli') : (en ? 'Unreviewed' : 'İncelenmedi')} · {item.requirement}</small>
      {item.evidence && <small>{en ? 'Review evidence' : 'İnceleme dayanağı'} · {item.evidence}</small>}
      <label>{en ? 'Action' : 'Revizyon adımı'}<textarea rows={3} maxLength={300} disabled={excluded.includes(item.criterion)} value={item.action}
        onChange={event => { const action = event.target.value; setDraft(current => current.map(entry => entry.criterion === item.criterion ? { ...entry, action } : entry)); setMessage('') }}/></label>
    </div>)}
    <div className="brief-plan-actions">
      <button type="button" className="button button-secondary" disabled={!valid} onClick={() => void copy()}><ClipboardCopy size={13}/> {en ? 'Copy' : 'Kopyala'}</button>
      <button type="button" className="button button-secondary" disabled={!valid} onClick={download}><Download size={13}/> Markdown</button>
    </div>
    {message && <small role="status">{message}</small>}
    <small>{en ? 'Plan edits are temporary until exported.' : 'Plan düzenlemeleri dışa aktarılana kadar geçicidir.'}</small>
  </details>
}
