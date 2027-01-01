import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Link2, RefreshCw } from 'lucide-react'
import { api } from './api'
import { conceptSourceSignature } from './conceptStoryboard'
import type { ConceptBranch } from './creativeUtils'
import type { StoryboardScene } from './storyboard'
import './storyboardSource.css'

export function StoryboardSourcePanel({ projectId, scenes, onSelect, onSourceChange, canNavigate, en }: {
  projectId: string; scenes: StoryboardScene[]; onSelect: (id: string) => void
  onSourceChange: (id: string, source?: StoryboardScene['source']) => void; canNavigate: () => boolean; en: boolean
}) {
  const linked = scenes.filter(scene => scene.source)
  const hasSources = linked.length > 0
  const [branches, setBranches] = useState<ConceptBranch[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    if (!hasSources) return
    let live = true; setBranches(null); setFailed(false)
    void (async () => {
      try {
        const briefs = (await api.getCreativeBriefs()).filter(brief => brief.brandMemory?.projectId === projectId)
        const groups = await Promise.all(briefs.map(brief => api.getConceptBranches(brief.id)))
        if (live) setBranches(groups.flat())
      } catch { if (live) setFailed(true) }
    })()
    return () => { live = false }
  }, [projectId, hasSources, revision])
  if (!hasSources) return null
  return <details className="panel storyboard-sources">
    <summary><span><Link2 size={17}/></span><span><b>{en ? 'Concept sources' : 'Konsept kaynakları'}</b>
      <small>{linked.length} {en ? 'linked scenes' : 'bağlı sahne'}</small></span></summary>
    <button type="button" className="button button-quiet" onClick={() => setRevision(n => n + 1)}><RefreshCw size={14}/>{en ? 'Refresh sources' : 'Kaynakları yenile'}</button>
    {failed ? <p role="alert">{en ? 'Sources could not be checked.' : 'Kaynaklar kontrol edilemedi.'}</p>
      : !branches ? <p>{en ? 'Checking sources…' : 'Kaynaklar kontrol ediliyor…'}</p>
      : <ul>{linked.map(scene => {
        const source = scene.source!
        const branch = branches.find(item => item.id === source.branchId && item.briefId === source.briefId)
        const changed = !!branch && conceptSourceSignature(branch) !== source.signature
        return <li key={scene.id}>
          <div><b>{scene.title}</b><small>{branch?.title ?? (en ? 'Source unavailable in this project' : 'Kaynak bu projede bulunamadı')}</small></div>
          <span className={changed || !branch ? 'source-warning' : 'source-current'}>{!branch ? (en ? 'Missing' : 'Eksik') : changed ? (en ? 'Source changed' : 'Kaynak değişti') : (en ? 'Current' : 'Güncel')}</span>
          <div className="source-actions"><button type="button" onClick={() => onSelect(scene.id)}>{en ? 'Open scene' : 'Sahneyi aç'}</button>
            {branch && <Link to={`/idea-studio?project=${encodeURIComponent(projectId)}&brief=${encodeURIComponent(source.briefId)}`}
              onClick={event => { if (!canNavigate()) event.preventDefault() }}>{en ? 'Open concept' : 'Konsepti aç'}</Link>}
            {changed && branch && <button type="button" onClick={() => {
              if (window.confirm(en ? 'Mark the current concept as reviewed? Scene content will stay unchanged.' : 'Güncel konsept incelendi olarak işaretlensin mi? Sahne içeriği korunur.'))
                onSourceChange(scene.id, { ...source, signature: conceptSourceSignature(branch) })
            }}>{en ? 'Mark source reviewed' : 'Kaynağı incelendi işaretle'}</button>}
            <button type="button" onClick={() => {
              if (window.confirm(en ? 'Remove this source link from the draft?' : 'Bu kaynak bağlantısı taslaktan kaldırılsın mı?')) onSourceChange(scene.id)
            }}>{en ? 'Detach' : 'Bağlantıyı kaldır'}</button>
          </div>
        </li>
      })}</ul>}
    <small>{en ? 'Source review updates the link only. Save the storyboard to keep changes.' : 'İnceleme yalnızca kaynak bağlantısını günceller. Değişiklikler için storyboard’u kaydet.'}</small>
  </details>
}
