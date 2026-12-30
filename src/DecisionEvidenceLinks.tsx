import { useState } from 'react'
import { Link2, LoaderCircle, Pencil, X } from 'lucide-react'
import { api } from './api'
import type { ConceptBranch } from './creativeUtils'
import type { CreativeExperiment } from './creativeExperiment'
import type { ProjectDecision } from './types'
import { usePreferences } from './preferences'

export type EvidenceLinks = { conceptBranchId?: string; experimentIds: string[] }
type Options = { branches: ConceptBranch[]; experiments: CreativeExperiment[] }

export function DecisionEvidencePicker({ branches, experiments, value, onChange }: Options & { value: EvidenceLinks; onChange: (value: EvidenceLinks) => void }) {
  const en = usePreferences().language === 'en'
  return <fieldset className="decision-evidence-picker">
    <legend><Link2 size={13}/> {en ? 'Creative evidence' : 'Yaratıcı dayanaklar'}</legend>
    <p>{en ? 'Optionally link the concept and experiments behind this decision.' : 'İstersen kararı dayandığı konsept ve denemelerle ilişkilendir.'}</p>
    <label className="decision-field"><span>{en ? 'Concept' : 'Konsept'}</span>
      <select value={value.conceptBranchId ?? ''} onChange={event => onChange({ ...value, conceptBranchId: event.target.value || undefined })}>
        <option value="">{en ? 'No concept linked' : 'Konsept bağlanmadı'}</option>
        {branches.map(branch => <option key={branch.id} value={branch.id}>{branch.title}</option>)}
      </select>
    </label>
    {experiments.length > 0 && <div className="decision-evidence-options">
      <span>{en ? 'Experiments' : 'Denemeler'}</span>
      {experiments.map(experiment => <label key={experiment.id}>
        <input type="checkbox" checked={value.experimentIds.includes(experiment.id)} onChange={event => onChange({ ...value, experimentIds: event.target.checked ? [...value.experimentIds, experiment.id] : value.experimentIds.filter(id => id !== experiment.id) })}/>
        {experiment.title}
      </label>)}
    </div>}
  </fieldset>
}

export function DecisionEvidenceEditor({ item, branches, experiments, onSaved, notify }: Options & {
  item: ProjectDecision
  onSaved: (items: ProjectDecision[]) => void
  notify: (message: string, type?: 'success' | 'error') => void
}) {
  const en = usePreferences().language === 'en'
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [value, setValue] = useState<EvidenceLinks>({ experimentIds: [] })
  const labels = [
    ...(item.conceptBranchId ? [branches.find(branch => branch.id === item.conceptBranchId)?.title ?? (en ? 'Concept removed' : 'Konsept kaldırılmış')] : []),
    ...(item.experimentIds ?? []).map(id => experiments.find(experiment => experiment.id === id)?.title ?? (en ? 'Experiment removed' : 'Deneme kaldırılmış'))
  ]
  const save = async () => {
    setSaving(true)
    try {
      onSaved(await api.updateProjectDecisionLinks(item.projectId, item.id, value))
      setEditing(false)
      notify(en ? 'Creative links updated.' : 'Yaratıcı bağlantılar güncellendi.')
    } catch (error) {
      notify(error instanceof Error ? error.message : (en ? 'Could not save links.' : 'Bağlantılar kaydedilemedi.'), 'error')
    } finally { setSaving(false) }
  }
  return <div className="decision-evidence-editor">
    {labels.length > 0 && <div className="decision-linked-tasks">{labels.map((label, index) => <span key={index}><Link2 size={11}/>{label}</span>)}</div>}
    {editing ? <>
      <DecisionEvidencePicker branches={branches} experiments={experiments} value={value} onChange={setValue}/>
      <div className="decision-card-actions">
        <button type="button" disabled={saving} onClick={() => void save()}>{saving && <LoaderCircle className="spin" size={12}/>} {en ? 'Save links' : 'Bağlantıları kaydet'}</button>
        <button type="button" disabled={saving} onClick={() => setEditing(false)}><X size={12}/>{en ? 'Cancel' : 'Vazgeç'}</button>
      </div>
    </> : <button type="button" className="decision-evidence-edit" onClick={() => {
      setValue({ conceptBranchId: item.conceptBranchId, experimentIds: [...(item.experimentIds ?? [])] })
      setEditing(true)
    }}><Pencil size={12}/>{en ? 'Edit creative links' : 'Yaratıcı bağlantıları düzenle'}</button>}
  </div>
}
