import { useMemo, useState } from 'react'
import { Clapperboard } from 'lucide-react'
import { shotLabels, type ShotPlan, type StoryboardScene } from './storyboard'
import { analyzeShotContinuity } from './shotContinuity'
import './shotContinuity.css'

export function ShotContinuityPanel({ scenes, activeId, onSelect, en }: {
  scenes: StoryboardScene[]; activeId: string; onSelect: (id: string) => void; en: boolean
}) {
  const analysis = useMemo(() => analyzeShotContinuity(scenes), [scenes])
  const [selectedId, setSelectedId] = useState('')
  const [onlyChanges, setOnlyChanges] = useState(false)
  const pairs = analysis.transitions.filter(item => !onlyChanges || item.setupChanged === true || item.sizeJump >= 2 || !item.planned)
  const selected = pairs.find(item => item.to.id === selectedId) ?? pairs.find(item => item.to.id === activeId) ?? pairs[0]
  const label = (value: string) => shotLabels[value]?.[en ? 1 : 0] ?? value
  const describe = (shot?: ShotPlan) => shot
    ? [label(shot.size), label(shot.angle), label(shot.movement), shot.setup || (en ? 'No setup' : 'Kurulum yok')].join(' · ')
    : (en ? 'No shot plan' : 'Çekim planı yok')
  return <details className="panel shot-continuity">
    <summary><span className="continuity-icon"><Clapperboard size={17}/></span><span><b>{en ? 'Shot continuity' : 'Çekim sürekliliği'}</b>
      <small>{en ? 'Inspect framing and setup transitions between adjacent scenes.' : 'Ardışık sahnelerde kadraj ve kurulum geçişlerini incele.'}</small></span></summary>
    {scenes.length < 2 ? <p>{en ? 'Add at least two scenes to compare transitions.' : 'Geçişleri karşılaştırmak için en az iki sahne ekle.'}</p> : <>
      <div className="continuity-stats">
        <span><b>{analysis.plannedPairs}/{analysis.transitions.length}</b> {en ? 'planned pairs' : 'planlı geçiş'}</span>
        <span><b>{analysis.sizeJumps}</b> {en ? 'large size changes' : 'büyük ölçek değişimi'}</span>
        <span><b>{analysis.setupChanges}</b> {en ? 'setup changes' : 'kurulum değişimi'}</span>
      </div>
      {analysis.framingRuns.length > 0 && <div className="continuity-runs"><b>{en ? 'Repeated framing' : 'Tekrarlanan kadraj'}</b>
        {analysis.framingRuns.map(run => <button type="button" key={run.start} onClick={() => onSelect(scenes[run.start - 1].id)}>
          {en ? 'Scenes' : 'Sahneler'} {run.start}–{run.end} · {run.count} {en ? 'in a row' : 'ardışık'}</button>)}</div>}
      <label className="continuity-filter"><input type="checkbox" checked={onlyChanges} onChange={event => setOnlyChanges(event.target.checked)}/>
        {en ? 'Show large size changes, setup changes and missing plans' : 'Büyük ölçek değişimlerini, kurulum değişimlerini ve eksik planları göster'}</label>
      {pairs.length ? <>
        <div className="continuity-pairs" role="group" aria-label={en ? 'Scene transitions' : 'Sahne geçişleri'}>
          {pairs.map(item => <button type="button" key={item.to.id} aria-pressed={selected?.to.id === item.to.id}
            onClick={() => setSelectedId(item.to.id)}>{item.number} → {item.number + 1}</button>)}
        </div>
        {selected && <div className="continuity-detail">
          {[selected.from, selected.to].map(scene => <div key={scene.id}><b>{scene.title}</b><span>{describe(scene.shot)}</span>
            <button type="button" onClick={() => onSelect(scene.id)}>{en ? 'Open scene' : 'Sahneyi aç'}</button></div>)}
          <p>{!selected.planned ? (en ? 'A shot plan is missing.' : 'Çekim planı eksik.') : [
            selected.sameFraming ? (en ? 'Same size and angle' : 'Aynı ölçek ve açı') : (en ? 'Framing changes' : 'Kadraj değişiyor'),
            selected.sizeJump >= 2 ? (en ? 'Large size change' : 'Büyük ölçek değişimi') : '',
            selected.movementChanged ? (en ? 'Movement changes' : 'Hareket değişiyor') : '',
            selected.setupChanged === null ? (en ? 'Setup unspecified' : 'Kurulum belirtilmedi') : selected.setupChanged ? (en ? 'Setup changes' : 'Kurulum değişiyor') : (en ? 'Same setup' : 'Aynı kurulum'),
          ].filter(Boolean).join(' · ')}</p>
        </div>}
      </> : <p>{en ? 'No transitions match this filter.' : 'Bu filtreye uyan geçiş yok.'}</p>}
      <small>{en ? 'Changes are prompts for editorial review. Size distance follows wide → medium → close → extreme close.' : 'Geçişler editoryal inceleme için ipucudur. Ölçek sırası genel → orta → yakın → detay olarak hesaplanır.'}</small>
    </>}
  </details>
}
