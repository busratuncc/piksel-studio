import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { assessmentCriteria, type AssessmentCriterion, type ConceptBranch } from './creativeUtils'
import { buildConceptDecisionDraft, conceptSensitivity, rankConcepts, weightPresets, type CriterionWeights } from './conceptSensitivity'
import { usePreferences } from './preferences'
import './conceptSensitivity.css'

const labels: Record<AssessmentCriterion, [string, string]> = {
  brandFit: ['Marka uyumu', 'Brand fit'], audienceFit: ['Hedef kitle uyumu', 'Audience fit'],
  originality: ['Özgünlük', 'Originality'], feasibility: ['Uygulanabilirlik', 'Feasibility'],
}
const presets = [
  ['equal', 'Eşit', 'Equal'], ['brand', 'Marka odaklı', 'Brand focused'],
  ['audience', 'Kitle odaklı', 'Audience focused'], ['delivery', 'Uygulama odaklı', 'Delivery focused'],
] as const

export function ConceptSensitivityPanel({ branches, projectId }: { branches: ConceptBranch[]; projectId?: string }) {
  const tr = usePreferences().language === 'tr'
  const [weights, setWeights] = useState<CriterionWeights>({ ...weightPresets.equal })
  const [preset, setPreset] = useState<string>('equal')
  const [draftBranch, setDraftBranch] = useState('')
  const ranking = rankConcepts(branches, weights)
  const sensitivity = conceptSensitivity(branches, weights)
  const draft = projectId ? buildConceptDecisionDraft(projectId, branches, weights, draftBranch, !tr) : null
  const label = (key: AssessmentCriterion) => labels[key][tr ? 0 : 1]
  return <section className="concept-sensitivity" aria-label={tr ? 'Karar ağırlıkları' : 'Decision weights'}>
    <header><span><SlidersHorizontal size={17}/></span><div><h4>{tr ? 'Karar ağırlıkları' : 'Decision weights'}</h4>
      <p>{tr ? 'Öncelikleri değiştirerek konsept sıralamasının nasıl etkilendiğini keşfet.' : 'Explore how changing priorities affects the concept ranking.'}</p></div></header>
    <div className="sensitivity-presets" role="group" aria-label={tr ? 'Ağırlık seçenekleri' : 'Weight presets'}>
      {presets.map(([key, turkish, english]) => <button type="button" key={key} aria-pressed={preset === key}
        onClick={() => { setWeights({ ...weightPresets[key] }); setPreset(key) }}>{tr ? turkish : english}</button>)}
    </div>
    <div className="sensitivity-sliders">{assessmentCriteria.map(key => <label key={key}>
      <span>{label(key)} <b>{ranking ? `${Math.round(ranking.normalized[key] * 100)}%` : '—'}</b></span>
      <input type="range" min={0} max={100} step={5} value={weights[key]} onChange={event => {
        setWeights(current => ({ ...current, [key]: Number(event.target.value) })); setPreset('custom')
      }}/>
    </label>)}</div>
    <small>{tr ? 'Kaydırıcılar göreli ağırlıklardır. Yüzdeler toplam ağırlığa göre hesaplanır.' : 'Sliders represent relative weights. Percentages are normalized to the total.'}</small>
    {!ranking ? <p role="status">{tr ? 'En az bir ağırlık sıfırdan büyük olmalı.' : 'At least one weight must be above zero.'}</p> : <>
      {ranking.ranked.length ? <ol className="sensitivity-ranking">{ranking.ranked.map(item => <li key={item.id}>
        <span className="sensitivity-rank">{item.rank}</span><span className="sensitivity-name"><b>{item.title}</b>
          <small>{item.count} {tr ? 'değerlendirme' : 'assessments'}</small></span>
        <strong>{item.score.toFixed(2)} / 5</strong></li>)}</ol> : <p>{tr ? 'Sıralama için önce konseptleri değerlendir.' : 'Rate concepts before ranking them.'}</p>}
      {ranking.unassessed > 0 && <small>{ranking.unassessed} {tr ? 'değerlendirilmemiş yön sıralamaya dahil edilmedi.' : 'unrated directions excluded from the ranking.'}</small>}
    </>}
    {sensitivity && sensitivity.scenarios.length > 0 && <div className="sensitivity-scenarios">
      <b>{tr ? 'Bir ölçüt çıkarılırsa' : 'If a criterion is removed'}</b>
      {sensitivity.scenarios.map(scenario => <div key={scenario.criterion}>
        <span>{label(scenario.criterion)}</span><span>{scenario.sameLeaders
          ? (tr ? 'Lider değişmiyor' : 'Leaders unchanged')
          : `${tr ? 'Yeni lider' : 'New leader'} · ${scenario.leaders.map(item => item.title).join(', ')}`}</span>
      </div>)}
    </div>}
    {projectId && !!ranking?.ranked.length && !!sensitivity && <div className="sensitivity-draft">
      <label>{tr ? 'Karar taslağına aktarılacak yön' : 'Direction for decision draft'}
        <select value={draftBranch} onChange={event => setDraftBranch(event.target.value)}>
          <option value="">{tr ? 'Yön seç' : 'Choose a direction'}</option>
          {ranking.ranked.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
      </label>
      {draft && <Link className="button button-secondary" to={`/projects/${encodeURIComponent(projectId)}/decisions`} state={{ conceptDecisionDraft: draft }}>
        {tr ? 'Karar günlüğüne taslak aktar' : 'Transfer draft to decision log'}
      </Link>}
      <small>{tr ? 'Taslağı inceleyip sorumlu ve etki bilgilerini ekledikten sonra kaydedebilirsin.' : 'Review the draft and add an owner and impact before saving.'}</small>
    </div>}
    <small>{tr ? 'Ağırlıklar bu oturumda keşif içindir. Puanlar mevcut değerlendirmelerin ortalamasıdır. Değerlendirici sayıları farklı olabilir.' : 'Weights are exploratory for this session. Scores average available assessments. Reviewer counts may differ.'}</small>
  </section>
}
