import { useState } from 'react'
import { FlaskConical } from 'lucide-react'
import { creativeConstraints, type CreativeConstraint } from './creativeUtils'
import { buildLabDraft, labPrompts, type LabAnswers, type LabDraft } from './constraintLab'
import './constraintLab.css'

const emptyAnswers = (): LabAnswers => ({ retained: '', action: '', visual: '', rationale: '' })

export function ConstraintLab({ sourceTitle, en, onApply }: {
  sourceTitle: string; en: boolean; onApply: (draft: LabDraft) => void
}) {
  const language = en ? 'en' : 'tr'
  const [open, setOpen] = useState(false)
  const [constraint, setConstraint] = useState<CreativeConstraint>('Tersine çevir')
  const [answers, setAnswers] = useState<LabAnswers>(emptyAnswers)
  const [preview, setPreview] = useState(false)
  const draft = buildLabDraft(constraint, answers, language)
  const update = (key: keyof LabAnswers, value: string) => {
    setAnswers(current => ({ ...current, [key]: value })); setPreview(false)
  }
  const prompt = labPrompts[constraint][language]
  return <section className="constraint-lab">
    <button type="button" className="constraint-lab-toggle" aria-expanded={open} onClick={() => setOpen(value => !value)}>
      <FlaskConical size={15}/> {en ? 'Creative constraint lab' : 'Yaratıcı kısıt laboratuvarı'}
    </button>
    {open && <div className="constraint-lab-body">
      <p>{en ? 'Explore an alternative to' : 'Alternatif üretmek istediğin kaynak'} · <b>{sourceTitle}</b></p>
      <div className="constraint-lab-options" role="group" aria-label={en ? 'Choose a constraint' : 'Kısıt seç'}>
        {creativeConstraints.map(item => <button type="button" key={item} aria-pressed={constraint === item} onClick={() => {
          if (item !== constraint) { setConstraint(item); setAnswers(emptyAnswers()); setPreview(false) }
        }}>{labPrompts[item][language].name}</button>)}
      </div>
      <small>{en ? 'Changing the constraint clears the lab answers.' : 'Kısıtı değiştirmek laboratuvar yanıtlarını temizler.'}</small>
      <label>{en ? 'What stays the same?' : 'Hangi öğe korunacak?'}
        <input value={answers.retained} maxLength={120} onChange={event => update('retained', event.target.value)}/></label>
      <label>{prompt.action}<textarea rows={2} value={answers.action} maxLength={240} onChange={event => update('action', event.target.value)}/></label>
      <label>{prompt.visual}<textarea rows={2} value={answers.visual} maxLength={500} onChange={event => update('visual', event.target.value)}/></label>
      <label>{en ? 'Why is this change useful?' : 'Bu değişiklik neden yararlı?'}
        <textarea rows={2} value={answers.rationale} maxLength={180} onChange={event => update('rationale', event.target.value)}/></label>
      <button type="button" className="button button-quiet" disabled={!draft} onClick={() => setPreview(true)}>
        {en ? 'Preview lab draft' : 'Taslağı önizle'}</button>
      {!draft && <small>{en ? 'Minimum lengths in order are 4, 12, 12 and 8 characters.' : 'Sırayla en az 4, 12, 12 ve 8 karakter gir.'}</small>}
      {preview && draft && <div className="constraint-lab-preview">
        <b>{en ? 'Draft preview' : 'Taslak önizleme'}</b>
        <p>{draft.concept}</p><p>{draft.visual}</p><small>{draft.rationale}</small>
        <button type="button" className="button button-secondary" onClick={() => onApply(draft)}>
          {en ? 'Use in alternative form' : 'Alternatif formuna aktar'}</button>
      </div>}
    </div>}
  </section>
}
