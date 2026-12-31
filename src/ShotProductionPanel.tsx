import { Download, Film, Plus, Trash2 } from 'lucide-react'
import { newShotPlan, shotAngles, shotMovements, shotSizes, shotStatuses, type ShotPlan, type StoryboardScene } from './storyboard'
import { productionPlan, shotLabels } from './shotProduction'
import './shotProduction.css'

export function ShotProductionPanel({ scenes, activeId, onSelect, onExport, en }: {
  scenes: StoryboardScene[]; activeId: string; onSelect: (id: string) => void; onExport: () => void; en: boolean
}) {
  const plan = productionPlan(scenes)
  return <section className="panel production-panel">
    <div className="production-head"><div><h2><Film size={17}/> {en ? 'Shoot plan' : 'Çekim planı'}</h2>
      <p>{en ? 'Group storyboard shots by setup for the shoot day.' : 'Storyboard çekimlerini çekim günü için kuruluma göre grupla.'}</p></div>
      <button className="button button-quiet" disabled={!plan.groups.length} onClick={onExport}><Download size={14}/> CSV</button></div>
    <div className="production-stats">
      <span><b>{plan.groups.length}</b> {en ? 'setups' : 'kurulum'}</span>
      <span><b>{plan.takes}</b> {en ? 'takes' : 'tekrar'}</span>
      <span><b>{plan.filmed}/{scenes.length}</b> {en ? 'filmed' : 'çekildi'}</span>
      <span><b>~{plan.estimatedMinutes}</b> {en ? 'min' : 'dk'}</span>
    </div>
    <small>{en ? 'Estimate includes 30 min per setup and 1 min reset per take. Unplanned scenes are excluded.' : 'Tahmin, kurulum başına 30 dk ve tekrar başına 1 dk hazırlık içerir. Planlanmamış sahneler hariçtir.'}</small>
    {plan.groups.map(group => <div className="production-group" key={group.setup.toLocaleLowerCase('tr-TR')}>
      <b>{group.setup || (en ? 'Unassigned setup' : 'Kurulum belirtilmedi')}</b>
      <div>{group.shots.map(({ scene, number }) => <button type="button" key={scene.id} aria-pressed={activeId === scene.id}
        onClick={() => onSelect(scene.id)}>{number}. {scene.title} · {shotLabels[scene.shot!.status][en ? 1 : 0]}</button>)}</div>
    </div>)}
    {!!plan.unplanned && <p>{plan.unplanned} {en ? 'scenes have no shot plan yet.' : 'sahnenin henüz çekim planı yok.'}</p>}
  </section>
}

export function ShotPlanFields({ shot, onChange, en }: { shot?: ShotPlan; onChange: (shot?: ShotPlan) => void; en: boolean }) {
  const label = (value: string) => shotLabels[value]?.[en ? 1 : 0] ?? value
  return <div className="shot-fields"><h3>{en ? 'Scene shot plan' : 'Sahne çekim planı'}</h3>
    {!shot ? <button type="button" className="button button-quiet" onClick={() => onChange(newShotPlan())}><Plus size={14}/> {en ? 'Add shot plan' : 'Çekim planı ekle'}</button> : <>
      <label>{en ? 'Setup / location' : 'Kurulum / mekân'}<input maxLength={100} value={shot.setup}
        placeholder={en ? 'e.g. Studio A' : 'Örn. Stüdyo A'} onChange={event => onChange({ ...shot, setup: event.target.value })}/></label>
      <div className="shot-field-grid">
        <label>{en ? 'Shot size' : 'Ölçek'}<select value={shot.size} onChange={event => onChange({ ...shot, size: event.target.value as ShotPlan['size'] })}>
          {shotSizes.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label>
        <label>{en ? 'Angle' : 'Açı'}<select value={shot.angle} onChange={event => onChange({ ...shot, angle: event.target.value as ShotPlan['angle'] })}>
          {shotAngles.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label>
        <label>{en ? 'Movement' : 'Kamera hareketi'}<select value={shot.movement} onChange={event => onChange({ ...shot, movement: event.target.value as ShotPlan['movement'] })}>
          {shotMovements.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label>
        <label>{en ? 'Status' : 'Durum'}<select value={shot.status} onChange={event => onChange({ ...shot, status: event.target.value as ShotPlan['status'] })}>
          {shotStatuses.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label>
      </div>
      <label>{en ? 'Number of takes (1–20)' : 'Tekrar sayısı (1–20)'}<input type="number" min={1} max={20} value={shot.takes}
        onChange={event => onChange({ ...shot, takes: Number(event.target.value) })}/></label>
      <label>{en ? 'Production notes' : 'Çekim notları'}<textarea maxLength={500} rows={2} value={shot.notes}
        onChange={event => onChange({ ...shot, notes: event.target.value })}/></label>
      <button type="button" className="button button-quiet" onClick={() => {
        if (window.confirm(en ? 'Remove this shot plan?' : 'Bu çekim planı kaldırılsın mı?')) onChange(undefined)
      }}><Trash2 size={14}/> {en ? 'Remove shot plan' : 'Çekim planını kaldır'}</button>
    </>}
  </div>
}
