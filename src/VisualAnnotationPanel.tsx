import { useEffect, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import type { AssetVariant, VisualAnnotation } from './assetStudio'
import { drawAsset } from './assetRender'
import { annotationIsCurrent, createAnnotation } from './visualAnnotations'
import { AnnotationReportExporter } from './AnnotationReportExporter'
import { VisualFeedbackTaskAction } from './VisualFeedbackTaskAction'
import type { Project } from './types'
import './visualAnnotation.css'

export function VisualAnnotationPanel({ variant, image, sourceHash, en, onChange, project, userInitials, onCreateTask, focusedPoint }: {
  variant: AssetVariant; image: HTMLImageElement; sourceHash: string; en: boolean; onChange: (annotations: VisualAnnotation[]) => void
  project: Project; userInitials: string; focusedPoint?: string
  onCreateTask: (pointId: string, fingerprint: string, assignee: string, due: string) => Promise<void>
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const [point, setPoint] = useState({ x: 0.5, y: 0.5 })
  const [note, setNote] = useState('')
  const [editing, setEditing] = useState('')
  const annotations = variant.annotations ?? []
  useEffect(() => { setReady(!!canvas.current && drawAsset(canvas.current, image, variant, true)) }, [image, variant])
  useEffect(() => {
    if (focusedPoint) document.getElementById('annotation-' + focusedPoint)?.scrollIntoView({ block: 'center' })
  }, [focusedPoint, variant.id])
  const draft = createAnnotation(editing || 'draft', point.x, point.y, note, variant, sourceHash)
  const save = () => {
    if (!draft || !ready || (!editing && annotations.length >= 12)) return
    const next = { ...draft, id: editing || crypto.randomUUID(), resolved: annotations.find(item => item.id === editing)?.resolved ?? false }
    onChange(editing ? annotations.map(item => item.id === editing ? next : item) : [...annotations, next])
    setEditing(''); setNote('')
  }
  const edit = (item: VisualAnnotation) => { setEditing(item.id); setPoint({ x: item.x, y: item.y }); setNote(item.note) }
  const cancel = () => { setEditing(''); setNote(''); setPoint({ x: 0.5, y: 0.5 }) }
  return <section className="visual-annotations">
    <h3><MapPin size={16}/> {en ? 'Point feedback' : 'Noktasal geri bildirim'}</h3>
    <p>{en ? 'Select a point on the preview or use the position controls. Notes stay in the project recipe.' : 'Önizlemede bir nokta seç veya konum alanlarını kullan. Notlar proje reçetesinde saklanır.'}</p>
    <div className="annotation-preview">
      <canvas ref={canvas} role="img" aria-label={en ? 'Variant preview' : 'Varyant önizlemesi'} onClick={event => {
        if (!ready) return
        const rect = event.currentTarget.getBoundingClientRect()
        const clamp = (n: number) => Math.max(0, Math.min(1, Math.round(n * 100) / 100))
        setPoint({ x: clamp((event.clientX - rect.left) / rect.width), y: clamp((event.clientY - rect.top) / rect.height) })
      }}/>
      {ready && annotations.map((item, index) => annotationIsCurrent(item, variant, sourceHash) && <span key={item.id}
        className="annotation-pin" data-resolved={item.resolved} style={{ left: item.x * 100 + '%', top: item.y * 100 + '%' }}>{index + 1}</span>)}
      {ready && <span className="annotation-cursor" style={{ left: point.x * 100 + '%', top: point.y * 100 + '%' }}/>}
    </div>
    {!ready && <p role="status">{en ? 'Preview unavailable. Check dimensions and text.' : 'Önizleme kullanılamıyor. Boyutları ve metni kontrol et.'}</p>}
    <div className="annotation-position">{(['x', 'y'] as const).map(axis => <label key={axis}>
      {axis === 'x' ? (en ? 'Horizontal' : 'Yatay') : (en ? 'Vertical' : 'Dikey')} · {Math.round(point[axis] * 100)}%
      <input type="range" min={0} max={100} step={1} value={Math.round(point[axis] * 100)} onChange={event =>
        setPoint(current => ({ ...current, [axis]: Number(event.target.value) / 100 }))}/></label>)}</div>
    <label>{en ? 'Feedback' : 'Geri bildirim'}<textarea rows={2} maxLength={200} value={note} onChange={event => setNote(event.target.value)}/></label>
    <div className="annotation-actions"><button type="button" className="button button-secondary"
      disabled={!draft || !ready || (!editing && annotations.length >= 12)} onClick={save}>
      {editing ? (en ? 'Save at this position' : 'Bu konumda kaydet') : (en ? 'Add point' : 'Nokta ekle')}</button>
      {editing && <button type="button" className="button button-quiet" onClick={cancel}>{en ? 'Cancel' : 'Vazgeç'}</button>}</div>
    {editing && <small>{en ? 'Saving binds this point to the current preview.' : 'Kaydetmek bu noktayı güncel önizlemeye bağlar.'}</small>}
    <small>{annotations.length} / 12 {en ? 'points' : 'nokta'}</small>
    <div className="annotation-list">{annotations.map((item, index) => {
      const current = annotationIsCurrent(item, variant, sourceHash)
      return <article key={item.id} id={'annotation-' + item.id} data-focused={focusedPoint === item.id}>
        <b>#{index + 1} · {Math.round(item.x * 100)}%, {Math.round(item.y * 100)}%</b>
        <p>{item.note}</p>
        <small>{!current ? (en ? 'Image changed · reposition and review' : 'Görsel değişti · konumu yeniden incele')
          : item.resolved ? (en ? 'Resolved' : 'Çözüldü') : (en ? 'Open' : 'Açık')}</small>
        <div className="annotation-actions">
          <button type="button" onClick={() => edit(item)}>{en ? 'Edit / reposition' : 'Düzenle / taşı'}</button>
          <button type="button" onClick={() => onChange(annotations.map(a => a.id === item.id ? { ...a, resolved: !a.resolved } : a))}>
            {item.resolved ? (en ? 'Reopen' : 'Yeniden aç') : (en ? 'Resolve' : 'Çözüldü işaretle')}</button>
          <button type="button" onClick={() => {
            if (window.confirm(en ? 'Delete this point?' : 'Bu nokta silinsin mi?')) {
              if (editing === item.id) cancel()
              onChange(annotations.filter(a => a.id !== item.id))
            }
          }}>{en ? 'Delete' : 'Sil'}</button>
        </div>
        <VisualFeedbackTaskAction project={project} variant={variant} point={item} hash={sourceHash} userInitials={userInitials}
          onCreate={(fingerprint, assignee, due) => onCreateTask(item.id, fingerprint, assignee, due)}/>
      </article>
    })}</div>
    {!!annotations.length && <AnnotationReportExporter variant={variant} image={image} sourceHash={sourceHash} en={en}/>}
  </section>
}
