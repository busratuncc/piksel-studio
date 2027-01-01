import { useMemo, useState } from 'react'
import { Clock3, Lock, Unlock } from 'lucide-react'
import type { StoryboardScene } from './storyboard'
import { planStoryboardDuration } from './storyboardDurationPlan'
import './storyboardDurationPlan.css'

type Timing = Record<string, number>
export function StoryboardDurationPlanner({ scenes, onApply, en }: {
  scenes: StoryboardScene[]; onApply: (durations: Timing) => void; en: boolean
}) {
  const [target, setTarget] = useState(() => String(scenes.reduce((sum, scene) => sum + scene.seconds, 0)))
  const [locked, setLocked] = useState<Set<string>>(new Set())
  const [protect, setProtect] = useState(true)
  const [undo, setUndo] = useState<{ before: Timing; after: Timing } | null>(null)
  const [message, setMessage] = useState('')
  const plan = useMemo(() => planStoryboardDuration(scenes, Number(target), locked, protect), [scenes, target, locked, protect])
  const canUndo = !!undo && scenes.length === Object.keys(undo.after).length && scenes.every(scene => undo.after[scene.id] === scene.seconds)
  const changed = plan.ok && scenes.some(scene => plan.durations[scene.id] !== scene.seconds)
  const toggleLock = (id: string) => {
    setLocked(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next })
    setMessage('')
  }
  const apply = () => {
    if (!plan.ok || !changed) return
    setUndo({ before: Object.fromEntries(scenes.map(scene => [scene.id, scene.seconds])), after: plan.durations })
    onApply(plan.durations)
    setMessage(en ? 'Timing applied to the draft. Save the storyboard to keep it.' : 'Süreler taslağa uygulandı. Korumak için storyboard’u kaydet.')
  }
  const restore = () => {
    if (!undo || !canUndo) return
    onApply(undo.before); setUndo(null)
    setMessage(en ? 'Previous timings restored.' : 'Önceki süreler geri yüklendi.')
  }
  const problem = !plan.ok ? {
    empty: en ? 'Add scenes first.' : 'Önce sahne ekle.',
    invalid: en ? 'Enter valid whole-second durations and target.' : 'Geçerli tam saniye süreleri ve hedef gir.',
    narration: en ? 'A locked scene is shorter than its narration estimate, or narration exceeds 120 seconds.' : 'Kilitli bir sahne anlatım tahmininden kısa veya anlatım 120 saniyeyi aşıyor.',
    'too-short': en ? `Target is too short. Minimum ${plan.min} seconds.` : `Hedef çok kısa. En az ${plan.min} saniye gerekli.`,
    'too-long': en ? `Target is too long. Maximum ${plan.max} seconds.` : `Hedef çok uzun. En fazla ${plan.max} saniye mümkün.`,
  }[plan.reason] : ''
  return <details className="panel duration-planner">
    <summary><span className="duration-icon"><Clock3 size={17}/></span><span><b>{en ? 'Scene duration planner' : 'Sahne süre planlayıcısı'}</b>
      <small>{en ? 'Preview a new total while keeping selected scenes fixed.' : 'Seçili sahneleri sabit tutarak yeni toplam süreyi önizle.'}</small></span></summary>
    <div className="duration-controls">
      <label>{en ? 'Target duration (seconds)' : 'Hedef süre (saniye)'}<input type="number" min={1} max={4800} step={1} value={target} onChange={event => { setTarget(event.target.value); setMessage('') }}/></label>
      <label className="duration-check"><input type="checkbox" checked={protect} onChange={event => { setProtect(event.target.checked); setMessage('') }}/>
        {en ? 'Respect narration estimates' : 'Anlatım süre tahminlerini koru'}</label>
    </div>
    {!plan.ok && <p className="duration-warning" role="status">{problem}</p>}
    {scenes.length > 0 && <div className="duration-scenes">{scenes.map((scene, index) => {
      const next = plan.ok ? plan.durations[scene.id] : undefined
      const scale = Math.max(scene.seconds, next ?? 0, 1)
      const isLocked = locked.has(scene.id)
      return <div key={scene.id} className="duration-scene">
        <span><b>{index + 1}. {scene.title || '—'}</b><small>{scene.seconds} → {next ?? '—'} {en ? 's' : 'sn'}</small>
          {next !== undefined && <i className="duration-bars" aria-hidden="true"><i style={{ width: `${scene.seconds / scale * 100}%` }}/><i style={{ width: `${next / scale * 100}%` }}/></i>}</span>
        <button type="button" aria-pressed={isLocked} onClick={() => toggleLock(scene.id)} aria-label={`${scene.title}: ${isLocked ? (en ? 'Unlock' : 'Kilidi aç') : (en ? 'Lock' : 'Kilitle')}`}>
          {isLocked ? <Lock size={14}/> : <Unlock size={14}/>} {isLocked ? (en ? 'Locked' : 'Sabit') : (en ? 'Free' : 'Serbest')}</button>
      </div>
    })}</div>}
    <div className="duration-actions">
      <button type="button" className="button button-primary" disabled={!changed} onClick={apply}>{en ? 'Apply to draft' : 'Taslağa uygula'}</button>
      {undo && <button type="button" className="button button-quiet" disabled={!canUndo} onClick={restore}>{en ? 'Undo timing change' : 'Süre değişikliğini geri al'}</button>}
    </div>
    {message && <p role="status">{message}</p>}
    <small>{en ? 'Bars compare current and proposed durations per scene. Narration estimates are editorial guides.' : 'Çubuklar sahne başına mevcut ve önerilen süreyi karşılaştırır. Anlatım süreleri editoryal tahmindir.'}</small>
  </details>
}
