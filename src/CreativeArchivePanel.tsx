import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, LoaderCircle, RefreshCw } from 'lucide-react'
import { api, type SavedCreativeBrief } from './api'
import type { ConceptBranch } from './creativeUtils'
import { compareCreativeArchive, type ArchiveDirection } from './creativeArchiveComparison'
import { usePreferences } from './preferences'
import './creativeArchive.css'

export function CreativeArchivePanel({ brief, branches }: { brief: SavedCreativeBrief; branches: ConceptBranch[] }) {
  const en = usePreferences().language === 'en'
  const projectId = brief.brandMemory?.projectId ?? ''
  const [branchId, setBranchId] = useState('')
  const [archive, setArchive] = useState<ArchiveDirection[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [all, setAll] = useState(false)
  const branch = branches.find(item => item.id === branchId) ?? branches.find(item => item.selected) ?? branches[0]
  const results = branch && archive ? compareCreativeArchive({
    projectId, briefId: brief.id, brand: brief.brand, branch, palette: brief.brandMemory?.palette ?? [],
  }, archive) : []
  const load = async () => {
    setLoading(true); setError(false)
    try {
      const briefs = (await api.getCreativeBriefs()).filter(item => item.brandMemory?.projectId && item.brandMemory.projectId !== projectId)
      const groups = await Promise.all(briefs.map(async item => ({
        brief: item, branches: await api.getConceptBranches(item.id),
      })))
      setArchive(groups.flatMap(group => group.branches.map(direction => ({
        projectId: group.brief.brandMemory!.projectId, briefId: group.brief.id, brand: group.brief.brand,
        branch: direction, palette: group.brief.brandMemory?.palette ?? [],
      }))))
    } catch { setError(true) } finally { setLoading(false) }
  }
  if (!projectId || !branches.length) return null
  const overlap = (value: number | null) => value === null ? (en ? 'Insufficient text' : 'Metin yetersiz') : `%${Math.round(value * 100)}`
  return <details className="creative-archive">
    <summary><span><BookOpen size={17}/></span><span><b>{en ? 'Cross-project comparison' : 'Projeler arası karşılaştırma'}</b>
      <small>{en ? 'Inspect shared language and palette colors in your saved workspace.' : 'Çalışma alanındaki kayıtlı fikirlerin ortak ifadelerini ve renklerini incele.'}</small></span></summary>
    <div className="archive-controls">
      <label>{en ? 'Direction to compare' : 'Karşılaştırılacak yön'}<select value={branch?.id ?? ''} onChange={event => { setBranchId(event.target.value); setAll(false) }}>
        {branches.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select></label>
      <button type="button" className="button button-quiet" disabled={loading} onClick={() => void load()}>
        {loading ? <LoaderCircle size={14} className="spin"/> : <RefreshCw size={14}/>}
        {archive ? (en ? 'Refresh archive' : 'Arşivi yenile') : (en ? 'Compare with archive' : 'Arşivle karşılaştır')}</button>
    </div>
    {error && <p role="alert">{en ? 'Archive could not be loaded. Try again.' : 'Arşiv yüklenemedi. Tekrar dene.'}</p>}
    {archive && !loading && (results.length ? <>
      <p>{results.length} {en ? 'directions from other projects' : 'başka proje yönü'} · {en ? 'Sorted by text overlap, then shared colors.' : 'Metin ortaklığına, ardından ortak renklere göre sıralandı.'}</p>
      <div className="archive-results">{(all ? results : results.slice(0, 5)).map(result => <article key={result.item.branch.id}>
        <header><div><small>{result.item.brand}{result.item.branch.selected ? (en ? ' · Selected' : ' · Seçildi') : ''}</small><b>{result.item.branch.title}</b></div>
          <Link to={`/idea-studio?project=${encodeURIComponent(result.item.projectId)}&brief=${encodeURIComponent(result.item.briefId)}`}>
            {en ? 'Open source' : 'Kaynağı aç'}</Link></header>
        <div className="archive-text-diff">{(['concept', 'visual'] as const).map(key => <div key={key}>
          <b>{key === 'concept' ? (en ? 'Concept' : 'Konsept') : (en ? 'Visual direction' : 'Görsel yön')} · {overlap(result[key].overlap)}</b>
          <span>{result[key].shared.length ? result[key].shared.slice(0, 10).join(' · ') : (en ? 'No shared terms' : 'Ortak ifade yok')}</span>
        </div>)}</div>
        <div className="archive-colors"><small>{en ? 'Shared colors' : 'Ortak renkler'}</small>
          {result.sharedColors.length ? result.sharedColors.map(color => <span key={color}><i style={{ backgroundColor: color }}/>{color}</span>) : <span>—</span>}</div>
      </article>)}</div>
      {results.length > 5 && <button type="button" className="archive-more" onClick={() => setAll(value => !value)}>
        {all ? (en ? 'Show less' : 'Daha az göster') : (en ? 'Show all' : 'Tümünü göster')}</button>}
    </> : <p>{en ? 'No linked directions from other projects were found.' : 'Başka projelere bağlı fikir yönü bulunamadı.'}</p>)}
    <small>{en ? 'Exact word and HEX matches are limited signals. Review meaning and visual execution separately. Only project-linked briefs in this workspace are included.' : 'Sözcük ve HEX eşleşmeleri sınırlı ipuçlarıdır. Anlamı ve görsel uygulamayı ayrıca incele. Yalnızca bu çalışma alanındaki projeye bağlı brief’ler dahildir.'}</small>
  </details>
}
