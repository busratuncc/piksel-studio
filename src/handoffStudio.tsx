import { useEffect, useMemo, useState } from 'react'
import { ArrowDownToLine, ArrowRight, CalendarDays, Check, CheckCheck, FileDown, FileText, LoaderCircle, Printer, Sparkles } from 'lucide-react'
import { api, type SavedCreativeBrief } from './api'
import type { BrandMemory, ConceptBranch } from './creativeUtils'
import type { FeedbackEntry } from './feedbackUtils'
import { buildHandoffMarkdown } from './handoffUtils'
import type { ReferenceItem } from './referenceUtils'
import type { Project } from './types'

export function HandoffStudio({ projects }: { projects: Project[] }) {
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '')
  const [project, setProject] = useState<Project | undefined>()
  const [memory, setMemory] = useState<BrandMemory | undefined>()
  const [briefs, setBriefs] = useState<SavedCreativeBrief[]>([])
  const [branches, setBranches] = useState<ConceptBranch[]>([])
  const [references, setReferences] = useState<ReferenceItem[]>([])
  const [feedback, setFeedback] = useState<FeedbackEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [exported, setExported] = useState(false)
  useEffect(() => { if (!projects.some(item => item.id === projectId)) setProjectId(projects[0]?.id ?? '') }, [projects, projectId])
  useEffect(() => {
    let active = true
    if (!projectId) { setProject(undefined); setBriefs([]); setBranches([]); setReferences([]); setFeedback([]); return }
    setLoading(true); setLoadError(''); setExported(false)
    Promise.all([api.getProject(projectId), api.getBrandMemory(projectId), api.getCreativeBriefs(), api.getReferences(projectId), api.getFeedback(projectId)])
      .then(async ([nextProject, nextMemory, allBriefs, nextReferences, nextFeedback]) => {
        if (!active) return
        const matchingBriefs = allBriefs.filter(brief => brief.brandMemory?.projectId === projectId || brief.brand === nextProject?.name)
        const branchGroups = await Promise.all(matchingBriefs.map(brief => api.getConceptBranches(brief.id)))
        if (!active) return
        setProject(nextProject); setMemory(nextMemory); setBriefs(matchingBriefs); setBranches(branchGroups.flat()); setReferences(nextReferences); setFeedback(nextFeedback)
      })
      .catch(() => { if (active) setLoadError('Teslim dosyası için proje kayıtları yüklenemedi.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [projectId])
  const brief = briefs[0]
  const selectedBranches = useMemo(() => branches.filter(branch => branch.selected), [branches])
  const progress = project?.tasks.length ? Math.round(project.tasks.filter(task => task.status === 'Tamamlandı').length / project.tasks.length * 100) : 0
  const openTasks = project?.tasks.filter(task => task.status !== 'Tamamlandı') ?? []
  const downloadMarkdown = () => {
    if (!project) return
    const markdown = buildHandoffMarkdown({ project, memory, brief, selectedBranches, references, feedback })
    const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }))
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${project.name.toLocaleLowerCase('tr-TR').replace(/[^a-z0-9]+/g, '-')}-yaratici-teslim.md`; anchor.click(); URL.revokeObjectURL(url)
    setExported(true)
  }
  return <div className="page-content handoff-page">
    <section className="handoff-tools"><div><span className="handoff-kicker"><FileText size={14}/> YARATICI TESLİM</span><h1>Projeyi tek dosyada<br/><em>anlat ve devret.</em></h1><p>Marka yönünü, seçilen fikri, görsel referansları ve proje kararlarını paylaşılabilir bir özette birleştir.</p></div><div className="handoff-tools-actions"><button type="button" className="button button-quiet" disabled={!project} onClick={downloadMarkdown}><FileDown size={15}/> Markdown indir</button><button type="button" className="button button-primary" disabled={!project} onClick={() => window.print()}><Printer size={15}/> Yazdır / PDF</button></div></section>
    <div className="handoff-project-picker"><label htmlFor="handoff-project">Teslim dosyası hazırlanacak proje</label><select id="handoff-project" value={projectId} onChange={event => setProjectId(event.target.value)} disabled={!projects.length}><option value="">Proje seç</option>{projects.map(item => <option key={item.id} value={item.id}>{item.name} · {item.client}</option>)}</select>{project && <span><CalendarDays size={13}/> Teslim {new Date(`${project.deadline}T00:00:00`).toLocaleDateString('tr-TR',{day:'numeric',month:'short',year:'numeric'})}</span>}</div>
    {loading ? <div className="handoff-loading"><LoaderCircle className="spin" size={20}/> Proje malzemeleri bir araya getiriliyor</div> : loadError ? <div className="panel handoff-empty"><b>{loadError}</b></div> : project ? <>
      {exported && <div className="handoff-export-notice" role="status"><Check size={14}/> Markdown teslim dosyası indirildi.</div>}
      <article className="handoff-document"><header className={`handoff-cover ${project.color}`}><div className="handoff-cover-top"><span>PIKSEL STUDIO · CREATIVE HANDOFF</span><span>01 / 01</span></div><div className="handoff-cover-main"><div><span className="handoff-category">{project.category}</span><h2>{project.name}</h2><p>{project.description || `${project.client} için yaratıcı stüdyo projesi.`}</p></div><div className="handoff-cover-stamp">P<span>✳</span></div></div><div className="handoff-cover-footer"><span>{project.client}</span><span><CalendarDays size={13}/> {new Date(`${project.deadline}T00:00:00`).toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'})}</span></div></header>
        <div className="handoff-stat-row"><div><span>İLERLEME</span><b>%{progress}</b><i><span style={{width:`${progress}%`}}/></i></div><div><span>GÖREV</span><b>{project.tasks.length.toString().padStart(2,'0')}</b><small>{openTasks.length} açık</small></div><div><span>REFERANS</span><b>{references.length.toString().padStart(2,'0')}</b><small>görsel araştırma</small></div><div><span>KARAR</span><b>{feedback.filter(item => item.status==='Karara bağlandı').length.toString().padStart(2,'0')}</b><small>{feedback.length} geri bildirim</small></div></div>
        <div className="handoff-content-grid"><section className="handoff-block handoff-brand-block"><div className="handoff-block-title"><span>01</span><div><div className="eyebrow">MARKA YÖNÜ</div><h3>Marka hafızası</h3></div></div>{memory ? <><p className="handoff-promise">{memory.promise || 'Marka vaadi henüz yazılmamış.'}</p><div className="handoff-voice-tags">{memory.voiceWords.map(word=><span key={word}>{word}</span>)}</div><div className="handoff-colors">{memory.palette.map(color=><span key={color} title={color} style={{backgroundColor:color}}><small>{color}</small></span>)}</div>{memory.avoidWords.length>0&&<div className="handoff-avoid"><b>Kaçınılacak ifadeler</b><span>{memory.avoidWords.join(' · ')}</span></div>}</> : <p className="handoff-muted">Bu proje için marka hafızası kaydı bulunmuyor.</p>}</section>
          <section className="handoff-block"><div className="handoff-block-title"><span>02</span><div><div className="eyebrow">YARATICI YÖN</div><h3>Fikir Atölyesi</h3></div><Sparkles size={15}/></div>{brief ? <><h4>{brief.title}</h4><p>{brief.concept}</p><blockquote>{brief.message}</blockquote><small>{brief.tone} · {brief.goal}</small></> : <p className="handoff-muted">Bu proje için kaydedilmiş bir fikir brief’i bulunmuyor.</p>}</section>
          <section className="handoff-block handoff-decision-block"><div className="handoff-block-title"><span>03</span><div><div className="eyebrow">EKİP KARARI</div><h3>Seçilen konsept</h3></div><CheckCheck size={15}/></div>{selectedBranches.length ? selectedBranches.map(branch=><div className="handoff-selected-branch" key={branch.id}><h4>{branch.title}</h4><p>{branch.concept}</p><div><b>Karar gerekçesi</b><span>{branch.decisionNote}</span></div></div>) : <p className="handoff-muted">Henüz seçilmiş bir fikir kolu yok.</p>}</section>
          <section className="handoff-block handoff-reference-block"><div className="handoff-block-title"><span>04</span><div><div className="eyebrow">GÖRSEL KEŞİF</div><h3>Referanslar <span>{references.length}</span></h3></div></div>{references.length ? <div className="handoff-reference-grid">{references.slice(0,4).map(reference=><article key={reference.id}><img src={reference.imageUrl} alt={reference.title} loading="lazy" referrerPolicy="no-referrer"/><div><span>{reference.category}</span><b>{reference.title}</b><small>{reference.reason}</small></div></article>)}</div> : <p className="handoff-muted">Teslim dosyasına eklenmiş görsel referans yok.</p>}</section>
          <section className="handoff-block handoff-feedback-block"><div className="handoff-block-title"><span>05</span><div><div className="eyebrow">GERİ BİLDİRİM</div><h3>Kararlar ve aksiyonlar</h3></div></div>{feedback.length ? <div className="handoff-feedback-list">{feedback.slice(0,5).map(entry=><div key={entry.id}><span className={`handoff-feedback-status ${entry.status==='Karara bağlandı'?'done':entry.status==='Göreve aktarıldı'?'tasked':''}`}>{entry.status==='Göreve aktarıldı'?<ArrowDownToLine size={11}/>:entry.status==='Karara bağlandı'?<Check size={11}/>:<Sparkles size={11}/>} {entry.kind}</span><p>“{entry.quote}”</p><small>{entry.nextStep}</small></div>)}</div> : <p className="handoff-muted">Henüz geri bildirim kararı kaydedilmemiş.</p>}</section>
          <section className="handoff-block handoff-task-block"><div className="handoff-block-title"><span>06</span><div><div className="eyebrow">UYGULAMA PLANI</div><h3>Açık görevler</h3></div><span className="handoff-task-count">{openTasks.length}</span></div>{openTasks.length ? <ul>{openTasks.slice(0,6).map(task=><li key={task.id}><span/><b>{task.title}</b><time>{new Date(`${task.due}T00:00:00`).toLocaleDateString('tr-TR',{day:'numeric',month:'short'})}</time></li>)}</ul> : <p className="handoff-muted">Açık görev görünmüyor. <CheckCheck size={12}/></p>}<a className="handoff-board-link" href={`/projects/${project.id}/board`}>Görev panosuna git <ArrowRight size={12}/></a></section>
        </div><footer className="handoff-document-footer"><span>Hazırlayan Piksel Studio</span><span>{new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'})}</span></footer>
      </article>
    </> : <div className="panel handoff-empty"><FileText size={22}/><b>Bir proje seç</b><span>Seçtiğin projenin fikir, referans ve karar kayıtları burada birleşecek.</span></div>}
  </div>
}
