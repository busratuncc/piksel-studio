import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowUp, Clapperboard, Download, LoaderCircle, Pause, Play, Plus, RotateCcw, Save, Trash2 } from 'lucide-react'
import { api } from './api'
import type { Project } from './types'
import { isStoryboardImageUrl, moveStoryboardScene, sceneAtTime, storyboardMarkdown, storyboardSignature, storyboardTimeline, validateStoryboard, type StoryboardScene } from './storyboard'
import { usePreferences } from './preferences'
import { storyboardCaptions, storyboardPacing } from './storyboardTiming'
import { StoryboardColorFlow } from './ColorFlowPanel'
import { ShotPlanFields, ShotProductionPanel } from './ShotProductionPanel'
import { productionCsv } from './shotProduction'
import { StoryboardDurationPlanner } from './StoryboardDurationPlanner'
import { StoryboardHistoryPanel } from './StoryboardHistoryPanel'
import { ShotContinuityPanel } from './ShotContinuityPanel'
import { ConceptStoryboardPanel } from './ConceptStoryboardPanel'
import { StoryboardSourcePanel } from './StoryboardSourcePanel'
import { applySourceReview } from './sourceReview'
import './storyboard.css'

export function StoryboardPage({ onSaved, notify }: {
  onSaved: () => Promise<void>; notify: (message: string, type?: 'success' | 'error') => void
}) {
  const { id = '' } = useParams()
  const en = usePreferences().language === 'en'
  const [project, setProject] = useState<Project>()
  const [scenes, setScenes] = useState<StoryboardScene[]>([])
  const [baseline, setBaseline] = useState(storyboardSignature())
  const [activeId, setActiveId] = useState('')
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [showImages, setShowImages] = useState(false)
  const elapsedRef = useRef(0)
  const dirty = storyboardSignature(scenes) !== baseline
  const timeline = useMemo(() => storyboardTimeline(scenes), [scenes])
  const pacing = useMemo(() => storyboardPacing(scenes), [scenes])
  const fastScenes = pacing.filter(item => item.tooFast)
  const preview = sceneAtTime(scenes, elapsed)
  const active = scenes.find(scene => scene.id === activeId)
  const seek = (time: number) => { elapsedRef.current = time; setElapsed(time) }
  useEffect(() => {
    let live = true
    setLoading(true); setFailed(false); setError(''); setPlaying(false)
    api.getProject(id).then(found => {
      if (!live) return
      if (!found) { setFailed(true); return }
      const next = found.storyboard ?? []
      setProject(found); setScenes(next); setBaseline(storyboardSignature(next)); setActiveId(next[0]?.id ?? '')
      elapsedRef.current = 0; setElapsed(0)
    }).catch(() => { if (live) setFailed(true) }).finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id, revision])
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  useEffect(() => {
    if (!playing || timeline.total <= 0) return
    const start = performance.now()
    const offset = elapsedRef.current
    let frame = 0
    const tick = (now: number) => {
      const time = Math.min(timeline.total, offset + (now - start) / 1000)
      elapsedRef.current = time; setElapsed(time)
      if (time >= timeline.total) { setPlaying(false); return }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, timeline.total])
  const select = (sceneId: string) => {
    setActiveId(sceneId); setPlaying(false)
    seek(timeline.segments.find(segment => segment.scene.id === sceneId)?.start ?? 0)
  }
  const update = (patch: Partial<StoryboardScene>) => {
    setPlaying(false); setError('')
    setScenes(current => current.map(scene => scene.id === activeId ? { ...scene, ...patch } : scene))
  }
  const add = () => {
    if (scenes.length >= 40) return
    const scene: StoryboardScene = { id: crypto.randomUUID(), title: en ? `Scene ${scenes.length + 1}` : `Sahne ${scenes.length + 1}`, visual: '', narration: '', seconds: 5, color: '#60734A' }
    setScenes(current => [...current, scene]); setActiveId(scene.id); setPlaying(false); seek(timeline.total)
  }
  const remove = () => {
    if (!active || !window.confirm(en ? 'Remove this scene from the draft?' : 'Bu sahneyi taslaktan kaldırmak istiyor musun?')) return
    const next = scenes.filter(scene => scene.id !== activeId)
    setScenes(next); setActiveId(next[0]?.id ?? ''); setPlaying(false); seek(0)
  }
  const move = (offset: -1 | 1) => { setScenes(current => moveStoryboardScene(current, activeId, offset)); setPlaying(false); seek(0) }
  const save = async () => {
    const problem = validateStoryboard(scenes)
    if (problem) { setError(problem); return }
    setSaving(true); setError(''); setPlaying(false)
    try {
      const next = await api.saveProjectStoryboard(id, scenes, baseline)
      const saved = next.storyboard ?? []
      setProject(next); setScenes(saved); setBaseline(storyboardSignature(saved))
      notify(en ? 'Storyboard saved.' : 'Storyboard kaydedildi.')
      void onSaved().catch(() => notify(en ? 'Project list could not refresh.' : 'Proje listesi yenilenemedi.', 'error'))
    } catch (reason) { setError(reason instanceof Error ? reason.message : (en ? 'Could not save.' : 'Kaydedilemedi.')) }
    finally { setSaving(false) }
  }
  const reload = () => {
    if (dirty && !window.confirm(en ? 'Discard unsaved changes and reload?' : 'Kaydedilmemiş değişiklikler silinip kayıt yeniden yüklensin mi?')) return
    setRevision(value => value + 1)
  }
  const download = (format: 'md' | 'vtt' | 'srt' = 'md') => {
    const problem = validateStoryboard(scenes)
    if (problem) { setError(problem); return }
    const content = format === 'md' ? storyboardMarkdown(scenes).join('\n') : storyboardCaptions(scenes, format)
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = `storyboard.${format}`; link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const fitDuration = (sceneId: string) => {
    const item = pacing.find(entry => entry.scene.id === sceneId)
    if (!item || item.recommended > 120) return
    setPlaying(false); setError('')
    setScenes(current => current.map(scene => scene.id === sceneId ? { ...scene, seconds: item.recommended } : scene))
    setActiveId(sceneId); seek(item.start)
  }
  const downloadProduction = () => {
    const problem = validateStoryboard(scenes)
    if (problem) { setError(problem); return }
    const url = URL.createObjectURL(new Blob([productionCsv(scenes, en)], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = 'shoot-plan.csv'; link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  if (loading) return <div className="loading-screen"><LoaderCircle className="spin" size={22}/></div>
  if (failed || !project) return <div className="page-content"><p role="alert">{en ? 'Project could not be loaded.' : 'Proje yüklenemedi.'}</p><button className="button button-quiet" onClick={reload}>{en ? 'Retry' : 'Tekrar dene'}</button></div>
  const index = scenes.findIndex(scene => scene.id === activeId)
  return <main className="page-content storyboard-page">
    <Link className="back-link" to={`/projects/${encodeURIComponent(id)}`} onClick={event => {
      if (dirty && !window.confirm(en ? 'Leave without saving?' : 'Kaydetmeden ayrılmak istiyor musun?')) event.preventDefault()
    }}><ArrowLeft size={16}/>{en ? 'Back to project' : 'Projeye dön'} · {project.name}</Link>
    <header className="storyboard-hero"><span><Clapperboard size={24}/></span><div><div className="eyebrow">PIKSEL STUDIO</div>
      <h1>Storyboard</h1><p>{en ? 'Arrange scenes and preview the creative sequence.' : 'Sahneleri sırala ve yaratıcı akışı önizle.'}</p></div></header>
    <div className="storyboard-toolbar"><span>{dirty ? (en ? 'Unsaved changes' : 'Kaydedilmemiş değişiklikler') : (en ? 'Saved version' : 'Kayıtlı sürüm')} · {timeline.total} sn</span>
      <div><button className="button button-quiet" onClick={reload} disabled={saving}><RotateCcw size={14}/>{en ? 'Reload' : 'Yenile'}</button>
        <button className="button button-quiet" onClick={() => download()} disabled={!scenes.length}><Download size={14}/> Markdown</button>
        <button className="button button-quiet" onClick={() => download('vtt')} disabled={!pacing.some(item => item.words)}><Download size={14}/> VTT</button>
        <button className="button button-quiet" onClick={() => download('srt')} disabled={!pacing.some(item => item.words)}><Download size={14}/> SRT</button>
        <button className="button button-primary" onClick={() => void save()} disabled={!dirty || saving}>{saving ? <LoaderCircle className="spin" size={14}/> : <Save size={14}/>} {en ? 'Save' : 'Kaydet'}</button></div></div>
    {error && <p className="storyboard-error" role="alert">{error}</p>}
    <ConceptStoryboardPanel key={id} projectId={id} scenes={scenes} en={en} onAppend={(next, firstId) => {
      setPlaying(false); setError(''); setScenes(next); setActiveId(firstId)
      seek(storyboardTimeline(next).segments.find(segment => segment.scene.id === firstId)?.start ?? 0)
    }}/>
    <StoryboardSourcePanel key={id} projectId={id} scenes={scenes} en={en} onSelect={select}
      onSourcesReviewed={review => setScenes(current => applySourceReview(current, review.ids, review.key, review.signature))}
      canNavigate={() => !dirty || window.confirm(en ? 'Leave without saving the storyboard?' : 'Storyboard’u kaydetmeden ayrılmak istiyor musun?')}
      onSourceChange={(sceneId, source) => {
        setScenes(current => current.map(scene => scene.id === sceneId ? { ...scene, source } : scene))
      }}/>
    <StoryboardHistoryPanel history={project.storyboardHistory ?? []} scenes={scenes} dirty={dirty} en={en} onRestore={(next, focusId) => {
      const focused = focusId ?? next[0]?.id ?? ''
      setPlaying(false); setError(''); setScenes(next); setActiveId(focused)
      seek(storyboardTimeline(next).segments.find(segment => segment.scene.id === focused)?.start ?? 0)
    }}/>
    <StoryboardDurationPlanner scenes={scenes} en={en} onApply={durations => {
      setPlaying(false); setError(''); seek(0)
      setScenes(current => current.map(scene => ({ ...scene, seconds: durations[scene.id] ?? scene.seconds })))
    }}/>
    <section className="panel storyboard-pacing">
      <div><h2>{en ? 'Narration pacing' : 'Anlatım temposu'}</h2>
        <p>{en ? 'Estimated at 150 words/min and 17 characters/sec. Review timings before publishing captions.' : 'Dakikada 150 kelime ve saniyede 17 karakter üzerinden tahmin edilir. Altyazıları yayımlamadan önce zamanlamayı kontrol et.'}</p></div>
      {fastScenes.length ? <div className="storyboard-pacing-list">{fastScenes.map(item => <div key={item.scene.id}>
        <button type="button" className="storyboard-pacing-select" onClick={() => select(item.scene.id)}>{item.scene.title}</button>
        <span>{item.scene.seconds} → {item.recommended} sn</span>
        <button type="button" className="button button-quiet" disabled={saving || item.recommended > 120} onClick={() => fitDuration(item.scene.id)}>{en ? 'Apply duration' : 'Süreyi uygula'}</button>
      </div>)}</div> : <span className="storyboard-pacing-ok">{en ? 'No fast narration detected.' : 'Hızlı anlatım tespit edilmedi.'}</span>}
    </section>
    <StoryboardColorFlow scenes={scenes} activeId={activeId} onSelect={select} en={en}/>
    <ShotProductionPanel scenes={scenes} activeId={activeId} onSelect={select} onExport={downloadProduction} en={en}/>
    <ShotContinuityPanel scenes={scenes} activeId={activeId} onSelect={select} en={en}/>
    <div className="storyboard-layout">
      <section className="panel storyboard-preview"><h2>{en ? 'Sequence preview' : 'Akış önizlemesi'}</h2>
        <div className="storyboard-screen" style={{ backgroundColor: preview?.scene.color ?? '#394238' }}>
          {showImages && preview?.scene.imageUrl && isStoryboardImageUrl(preview.scene.imageUrl) && <img src={preview.scene.imageUrl} alt="" referrerPolicy="no-referrer"/>}
          <div><small>{preview ? `${en ? 'Scene' : 'Sahne'} ${timeline.segments.findIndex(segment => segment.scene.id === preview.scene.id) + 1}` : (en ? 'No scenes' : 'Sahne yok')}</small>
            <b>{preview?.scene.title ?? (en ? 'Add a scene' : 'Bir sahne ekle')}</b><p>{preview?.scene.narration}</p></div>
        </div>
        {preview && <p className="storyboard-visual-note"><b>{en ? 'Visual direction' : 'Görsel yön'}</b> · {preview.scene.visual || '—'}</p>}
        <div className="storyboard-player"><button className="button button-quiet" disabled={!timeline.total} onClick={() => {
          if (!playing && elapsedRef.current >= timeline.total) seek(0)
          setPlaying(value => !value)
        }}>{playing ? <Pause size={14}/> : <Play size={14}/>} {playing ? (en ? 'Pause' : 'Duraklat') : (en ? 'Play' : 'Oynat')}</button>
          <input type="range" min={0} max={timeline.total || 1} step={0.1} value={Math.min(elapsed, timeline.total)} aria-label={en ? 'Playback position' : 'Oynatma konumu'} onChange={event => { setPlaying(false); seek(Number(event.target.value)) }}/>
          <small>{Math.floor(elapsed)} / {timeline.total} sn</small></div>
        <label className="storyboard-images"><input type="checkbox" checked={showImages} onChange={event => setShowImages(event.target.checked)}/> {en ? 'Load external images' : 'Harici görselleri yükle'}</label>
        <div className="storyboard-track">{timeline.segments.map((segment, i) => <button key={segment.scene.id} type="button" style={{ borderColor: segment.scene.color }} className={preview?.scene.id === segment.scene.id ? 'current' : ''} onClick={() => select(segment.scene.id)}>{i + 1} · {segment.scene.seconds} sn</button>)}</div>
      </section>
      <section className="panel storyboard-editor"><div className="storyboard-editor-head"><h2>{en ? 'Scenes' : 'Sahneler'} · {scenes.length}</h2>
        <button className="button button-quiet" disabled={scenes.length >= 40 || saving} onClick={add}><Plus size={14}/> {en ? 'Add' : 'Ekle'}</button></div>
        <div className="storyboard-scenes">{scenes.map((scene, i) => <button type="button" key={scene.id} className={scene.id === activeId ? 'selected' : ''} onClick={() => select(scene.id)}>
          <i style={{ backgroundColor: scene.color }}/><span>{i + 1}. {scene.title}</span><small>{scene.seconds} sn</small></button>)}</div>
        {active && <fieldset className="storyboard-fields" disabled={saving}>
          <label>{en ? 'Title' : 'Başlık'}<input maxLength={100} value={active.title} onChange={event => update({ title: event.target.value })}/></label>
          <label>{en ? 'Visual direction' : 'Görsel yön'}<textarea maxLength={500} rows={3} value={active.visual} onChange={event => update({ visual: event.target.value })}/></label>
          <label>{en ? 'Narration / caption' : 'Anlatım / altyazı'}<textarea maxLength={500} rows={2} value={active.narration} onChange={event => update({ narration: event.target.value })}/></label>
          <div className="storyboard-field-row"><label>{en ? 'Seconds' : 'Saniye'}<input type="number" min={1} max={120} value={active.seconds} onChange={event => update({ seconds: Number(event.target.value) })}/></label>
            <label>{en ? 'Color' : 'Renk'}<input type="color" value={active.color} onChange={event => update({ color: event.target.value })}/></label></div>
          <label>{en ? 'Image URL (optional)' : 'Görsel adresi (isteğe bağlı)'}<input type="url" value={active.imageUrl ?? ''} onChange={event => update({ imageUrl: event.target.value })} placeholder="https://"/></label>
          <ShotPlanFields shot={active.shot} onChange={shot => update({ shot })} en={en}/>
          <div className="storyboard-actions"><button className="button button-quiet" disabled={index <= 0} onClick={() => move(-1)} aria-label={en ? 'Move up' : 'Yukarı taşı'}><ArrowUp size={15}/></button>
            <button className="button button-quiet" disabled={index >= scenes.length - 1} onClick={() => move(1)} aria-label={en ? 'Move down' : 'Aşağı taşı'}><ArrowDown size={15}/></button>
            <button className="button button-quiet" onClick={remove}><Trash2 size={14}/> {en ? 'Remove' : 'Kaldır'}</button></div>
        </fieldset>}
      </section>
    </div>
  </main>
}
