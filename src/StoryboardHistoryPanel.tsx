import { useMemo, useState } from 'react'
import { History, RotateCcw } from 'lucide-react'
import { compareStoryboards, restoreStoryboardScene, type SceneField, type StoryboardVersion } from './storyboardHistory'
import { shotLabels, storyboardSignature, type StoryboardScene } from './storyboard'
import './storyboardHistory.css'

const fieldLabels: Record<SceneField, [string, string]> = {
  title: ['Başlık', 'Title'], visual: ['Görsel yön', 'Visual direction'], narration: ['Anlatım', 'Narration'],
  seconds: ['Süre', 'Duration'], color: ['Renk', 'Color'], imageUrl: ['Görsel bağlantısı', 'Image link'], shot: ['Çekim planı', 'Shot plan'],
  source: ['Konsept kaynağı', 'Concept source'],
}

function fieldValue(scene: StoryboardScene | undefined, field: SceneField, en: boolean) {
  if (!scene) return '—'
  if (field === 'source') return scene.source ? `${scene.source.briefId} / ${scene.source.branchId}` : '—'
  if (field === 'shot') {
    const shot = scene.shot
    if (!shot) return '—'
    const label = (value: string) => shotLabels[value]?.[en ? 1 : 0] ?? value
    return [label(shot.size), label(shot.angle), label(shot.movement), shot.setup, `${shot.takes} ×`, label(shot.status), shot.notes].filter(Boolean).join(' · ')
  }
  return String(scene[field] ?? '') || '—'
}

export function StoryboardHistoryPanel({ history, scenes, dirty, onRestore, en }: {
  history: StoryboardVersion[]; scenes: StoryboardScene[]; dirty: boolean; onRestore: (scenes: StoryboardScene[], focusId?: string) => void; en: boolean
}) {
  const [selectedId, setSelectedId] = useState('')
  const [restored, setRestored] = useState(false)
  const selected = history.find(item => item.id === selectedId) ?? history[0]
  const comparison = useMemo(() => selected ? compareStoryboards(selected.scenes, scenes) : null, [selected, scenes])
  const same = selected && storyboardSignature(selected.scenes) === storyboardSignature(scenes)
  const restore = () => {
    if (!selected || same) return
    if (dirty && !window.confirm(en ? 'Replace unsaved storyboard changes with this version?' : 'Kaydedilmemiş storyboard değişiklikleri bu sürümle değiştirilsin mi?')) return
    onRestore(structuredClone(selected.scenes)); setRestored(true)
  }
  const restoreScene = (id: string, orderOnly = false) => {
    if (!selected) return
    if (dirty && !orderOnly && scenes.some(scene => scene.id === id) &&
      !window.confirm(en ? 'Replace this scene in the unsaved draft?' : 'Taslağındaki bu sahne arşivdeki haliyle değiştirilsin mi?')) return
    const result = restoreStoryboardScene(scenes, selected.scenes, id, orderOnly)
    if (!result.ok) return
    onRestore(result.scenes, id); setRestored(true)
  }
  const date = (value: string) => new Date(value).toLocaleString(en ? 'en-US' : 'tr-TR', { dateStyle: 'medium', timeStyle: 'short' })
  return <details className="panel storyboard-history">
    <summary><span className="history-icon"><History size={17}/></span><span><b>{en ? 'Storyboard versions' : 'Storyboard sürümleri'}</b>
      <small>{en ? 'Compare an archived version with the current draft.' : 'Arşivlenen sürümü güncel taslakla karşılaştır.'}</small></span></summary>
    {!selected || !comparison ? <p>{en ? 'Previous versions appear after you save a change.' : 'Bir değişiklik kaydettiğinde önceki sürüm burada görünür.'}</p> : <>
      <label>{en ? 'Archived version' : 'Arşivlenen sürüm'}<select value={selected.id} onChange={event => { setSelectedId(event.target.value); setRestored(false) }}>
        {history.map((item, index) => <option key={item.id} value={item.id}>{index + 1} · {date(item.archivedAt)} · {item.scenes.length} {en ? 'scenes' : 'sahne'}</option>)}
      </select></label>
      <div className="history-totals"><span>{en ? 'Archived' : 'Arşiv'} · {comparison.beforeSeconds} {en ? 's' : 'sn'}</span>
        <span>{en ? 'Draft' : 'Taslak'} · {comparison.afterSeconds} {en ? 's' : 'sn'}</span>
        <b>{comparison.afterSeconds - comparison.beforeSeconds > 0 ? '+' : ''}{comparison.afterSeconds - comparison.beforeSeconds} {en ? 's difference' : 'sn fark'}</b></div>
      {comparison.changes.length ? <ul>{comparison.changes.map(change => <li key={change.id}>
        <b>{change.title || '—'}</b><span>{change.kind === 'added' ? (en ? 'Added to draft' : 'Taslağa eklendi')
          : change.kind === 'removed' ? (en ? 'Removed from draft' : 'Taslaktan kaldırıldı')
          : [change.moved ? (en ? 'Order changed' : 'Sıra değişti') : '', ...change.fields.map(field => fieldLabels[field][en ? 1 : 0])].filter(Boolean).join(' · ')}</span>
        {change.kind === 'changed' && change.fields.length > 0 && <details className="history-field-diff">
          <summary>{en ? 'Inspect field values' : 'Alan değerlerini incele'}</summary>
          {change.fields.map(field => <div key={field}><b>{fieldLabels[field][en ? 1 : 0]}</b>
            <span>{en ? 'Archived' : 'Arşiv'} · {fieldValue(selected.scenes.find(scene => scene.id === change.id), field, en)}</span>
            <span>{en ? 'Draft' : 'Taslak'} · {fieldValue(scenes.find(scene => scene.id === change.id), field, en)}</span></div>)}
        </details>}
        {change.kind !== 'added' && <div className="history-scene-actions">
          {(change.kind === 'removed' || change.fields.length > 0) && <button type="button" disabled={change.kind === 'removed' && scenes.length >= 40} onClick={() => restoreScene(change.id)}>
            <RotateCcw size={12}/> {en ? 'Restore scene' : 'Sahneyi geri yükle'}</button>}
          {change.moved && <button type="button" onClick={() => restoreScene(change.id, true)}><RotateCcw size={12}/> {en ? 'Restore order only' : 'Yalnızca sırayı geri yükle'}</button>}
          {change.kind === 'removed' && scenes.length >= 40 && <span>{en ? 'Scene limit reached.' : 'Sahne sınırına ulaşıldı.'}</span>}
        </div>}
      </li>)}</ul> : <p>{en ? 'No scene differences found.' : 'Sahnelerde fark bulunmadı.'}</p>}
      <button className="button button-secondary" type="button" disabled={!!same} onClick={restore}><RotateCcw size={14}/>{en ? 'Restore to draft' : 'Taslağa geri yükle'}</button>
      {restored && <p role="status">{en ? 'Version loaded into the draft. Save to keep it.' : 'Sürüm taslağa yüklendi. Kalıcı olması için kaydet.'}</p>}
    </>}
  </details>
}
