import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownToLine, ArrowRight, CalendarDays, Check, CheckCheck, CheckCircle2, CircleAlert, FileDown, FileText, LoaderCircle, Printer, Sparkles } from 'lucide-react'
import { api, type SavedCreativeBrief } from './api'
import type { BrandMemory, ConceptBranch } from './creativeUtils'
import { contrastRatio } from './contrastUtils'
import type { FeedbackEntry } from './feedbackUtils'
import { buildHandoffMarkdown, type HandoffCheck } from './handoffUtils'
import type { ReferenceItem } from './referenceUtils'
import type { Project, ProjectDecision } from './types'
import { describeExperimentEvidence } from './experimentEvidence'
import { buildHandoffDecisions, summarizeHandoffDecisions } from './handoffDecisions'
import './handoffDecisions.css'
import { ConceptLineage } from './ConceptForkForm'
import { BriefCoverageSummary } from './BriefCoveragePanel'
import { summarizeBriefCoverage } from './briefCoverage'
import { storyboardTimeline } from './storyboard'

export function HandoffStudio({ projects }: { projects: Project[] }) {
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '')
  const [project, setProject] = useState<Project | undefined>()
  const [memory, setMemory] = useState<BrandMemory | undefined>()
  const [briefs, setBriefs] = useState<SavedCreativeBrief[]>([])
  const [branches, setBranches] = useState<ConceptBranch[]>([])
  const [references, setReferences] = useState<ReferenceItem[]>([])
  const [feedback, setFeedback] = useState<FeedbackEntry[]>([])
  const [decisions, setDecisions] = useState<ProjectDecision[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [exported, setExported] = useState(false)
  useEffect(() => { if (!projects.some(item => item.id === projectId)) setProjectId(projects[0]?.id ?? '') }, [projects, projectId])
  useEffect(() => {
    let active = true
    if (!projectId) { setProject(undefined); setBriefs([]); setBranches([]); setReferences([]); setFeedback([]); setDecisions([]); return }
    setLoading(true); setLoadError(''); setExported(false)
    Promise.all([api.getProject(projectId), api.getBrandMemory(projectId), api.getCreativeBriefs(), api.getReferences(projectId), api.getFeedback(projectId), api.getProjectDecisions(projectId)])
      .then(async ([nextProject, nextMemory, allBriefs, nextReferences, nextFeedback, nextDecisions]) => {
        if (!active) return
        const matchingBriefs = allBriefs.filter(brief => brief.brandMemory?.projectId === projectId)
        const branchGroups = await Promise.all(matchingBriefs.map(brief => api.getConceptBranches(brief.id)))
        if (!active) return
        setProject(nextProject); setMemory(nextMemory); setBriefs(matchingBriefs); setBranches(branchGroups.flat()); setReferences(nextReferences); setFeedback(nextFeedback); setDecisions(nextDecisions)
      })
      .catch(() => { if (active) setLoadError('Teslim dosyası için proje kayıtları yüklenemedi.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [projectId])
  const brief = briefs[0]
  const selectedBranches = useMemo(() => branches.filter(branch => branch.selected), [branches])
  const uncovered = selectedBranches.filter(branch => {
    const source = briefs.find(item => item.id === branch.briefId)
    return !source || !summarizeBriefCoverage(source, branch, source.brandMemory).complete
  })
  const decisionRecords = useMemo(() => project ? buildHandoffDecisions({ project, decisions, briefs, branches }) : [], [project, decisions, briefs, branches])
  const decisionSummary = summarizeHandoffDecisions(decisionRecords)
  const progress = project?.tasks.length ? Math.round(project.tasks.filter(task => task.status === 'Tamamlandı').length / project.tasks.length * 100) : 0
  const openTasks = project?.tasks.filter(task => task.status !== 'Tamamlandı') ?? []
  const paletteContrast = memory?.palette.length && memory.palette.length > 1 ? contrastRatio(memory.palette[0], memory.palette[1]) ?? 0 : 0
  const readinessChecks: HandoffCheck[] = project ? [
    { id: 'brand', title: 'Marka hafızası', detail: memory?.promise?.trim() && (memory.palette?.length ?? 0) >= 2 ? 'Marka vaadi ve renk paleti hazır.' : 'Marka vaadi ile en az iki renk ekle.', complete: Boolean(memory?.promise?.trim() && (memory.palette?.length ?? 0) >= 2), href: '/idea-studio' },
    { id: 'brief', title: 'Yaratıcı brief', detail: brief ? 'Kaydedilmiş fikir yönü bulundu.' : 'Bir fikir yönü oluşturup atölye arşivine kaydet.', complete: Boolean(brief), href: '/idea-studio' },
    { id: 'decision', title: 'Ekip kararı', detail: selectedBranches.length ? `${selectedBranches.length} konsept yönü seçildi.` : 'Fikir ağacında bir yön seç ve gerekçesini kaydet.', complete: selectedBranches.length > 0, href: '/idea-studio' },
    ...(selectedBranches.length ? [{
      id: 'brief-coverage', title: 'Brief uyumu',
      detail: uncovered.length ? `${uncovered.length} seçili yönün brief incelemesi eksik veya geliştirme bekliyor.` : 'Seçili yönlerin brief maddeleri incelendi.',
      complete: uncovered.length === 0,
      href: `/idea-studio?project=${encodeURIComponent(project.id)}&brief=${encodeURIComponent((uncovered[0] ?? selectedBranches[0]).briefId)}`
    }] : []),
    { id: 'decision-log', title: 'Karar dayanakları', detail: !decisionRecords.length ? 'Karar günlüğüne proje kararlarını ekle.' : `${decisionSummary.pending} bekleyen karar · ${decisionSummary.missingEvidence} eksik yaratıcı dayanak · ${decisionSummary.unresolved} bulunamayan bağlantı.`, complete: decisionSummary.complete, href: `/projects/${project.id}/decisions` },
    ...(decisionRecords.some(record => record.decision.status === 'Kabul edildi') ? [{
      id: 'evidence-review', title: 'Dayanak incelemesi',
      detail: `${decisionRecords.filter(record => record.decision.status === 'Kabul edildi' && record.reviewStatus !== 'current').length} kabul edilmiş karar yeniden inceleme bekliyor.`,
      complete: decisionRecords.filter(record => record.decision.status === 'Kabul edildi').every(record => record.reviewStatus === 'current'),
      href: `/projects/${project.id}/decisions`
    }] : []),
    { id: 'contrast', title: 'Renk kontrastı', detail: paletteContrast >= 4.5 ? `${paletteContrast.toFixed(2)}:1 · AA normal metin eşiği geçti.` : paletteContrast ? `${paletteContrast.toFixed(2)}:1 · AA normal metin için 4.5:1 hedefle.` : 'Kontrast Laboratuvarı’nda bir metin ve zemin eşleşmesi kaydet.', complete: paletteContrast >= 4.5, href: '/color-lab' },
    { id: 'references', title: 'Görsel referanslar', detail: references.length >= 3 ? `${references.length} referans teslim dosyasına eklendi.` : `${references.length}/3 referans var, en az üç tane ekle.`, complete: references.length >= 3, href: '/reference-board' },
    { id: 'feedback', title: 'Geri bildirimler', detail: feedback.some(item => item.status === 'Yeni') ? `${feedback.filter(item => item.status === 'Yeni').length} not karar bekliyor.` : 'Açık müşteri notu bulunmuyor.', complete: !feedback.some(item => item.status === 'Yeni'), href: '/feedback-studio' },
    { id: 'tasks', title: 'Görev planı', detail: project.tasks.length && !openTasks.length ? 'Tüm proje görevleri tamamlandı.' : project.tasks.length ? `${openTasks.length} açık görev kaldı.` : 'Projeye görev ekle ve teslim adımlarını tamamla.', complete: project.tasks.length > 0 && openTasks.length === 0, href: `/projects/${project.id}/board` },
  ] : []
  const readyCount = readinessChecks.filter(check => check.complete).length
  const readinessScore = readinessChecks.length ? Math.round(readyCount / readinessChecks.length * 100) : 0
  const downloadMarkdown = () => {
    if (!project || loading || loadError || project.id !== projectId) return
    const markdown = buildHandoffMarkdown({ project, memory, brief, briefs, selectedBranches, branches, references, feedback, checks: readinessChecks, decisions: decisionRecords })
    const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }))
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${project.name.toLocaleLowerCase('tr-TR').replace(/[^a-z0-9]+/g, '-')}-yaratici-teslim.md`; anchor.click(); URL.revokeObjectURL(url)
    setExported(true)
  }
  return <div className="page-content handoff-page">
    <section className="handoff-tools"><div><span className="handoff-kicker"><FileText size={14}/> YARATICI TESLİM</span><h1>Projeyi tek dosyada<br/><em>anlat ve devret.</em></h1><p>Marka yönünü, seçilen fikri, görsel referansları ve proje kararlarını paylaşılabilir bir özette birleştir.</p></div><div className="handoff-tools-actions"><button type="button" className="button button-quiet" disabled={!project || loading || Boolean(loadError) || project.id !== projectId} onClick={downloadMarkdown}><FileDown size={15}/> Markdown indir</button><button type="button" className="button button-primary" disabled={!project || loading || Boolean(loadError) || project.id !== projectId} onClick={() => window.print()}><Printer size={15}/> Yazdır / PDF</button></div></section>
    <div className="handoff-project-picker"><label htmlFor="handoff-project">Teslim dosyası hazırlanacak proje</label><select id="handoff-project" value={projectId} onChange={event => setProjectId(event.target.value)} disabled={!projects.length}><option value="">Proje seç</option>{projects.map(item => <option key={item.id} value={item.id}>{item.name} · {item.client}</option>)}</select>{project && <span><CalendarDays size={13}/> Teslim {new Date(`${project.deadline}T00:00:00`).toLocaleDateString('tr-TR',{day:'numeric',month:'short',year:'numeric'})}</span>}</div>
    {loading ? <div className="handoff-loading"><LoaderCircle className="spin" size={20}/> Proje malzemeleri bir araya getiriliyor</div> : loadError ? <div className="panel handoff-empty"><b>{loadError}</b></div> : project ? <>
      {exported && <div className="handoff-export-notice" role="status"><Check size={14}/> Markdown teslim dosyası indirildi.</div>}
      <section className="panel handoff-readiness"><div className="handoff-readiness-head"><div><div className="eyebrow">TESLİM ÖNCESİ KONTROL</div><h2>Proje paylaşmaya ne kadar hazır?</h2><p>Eksik adımları tamamlamak için bir kontrol maddesini aç.</p></div><div className={`handoff-readiness-score ${readinessScore===100?'ready':''}`}><b>{readinessScore}%</b><span>{readyCount}/{readinessChecks.length} adım</span></div></div><div className="handoff-readiness-meter"><span style={{width:`${readinessScore}%`}}/></div><div className="handoff-readiness-grid">{readinessChecks.map(check=><a key={check.id} href={check.href} className={`handoff-check-item ${check.complete?'complete':''}`}><span>{check.complete?<CheckCircle2 size={15}/>:<CircleAlert size={15}/>}</span><div><b>{check.title}</b><small>{check.detail}</small></div><ArrowRight size={13}/></a>)}</div></section>
      <article className="handoff-document"><header className={`handoff-cover ${project.color}`}><div className="handoff-cover-top"><span>PIKSEL STUDIO · CREATIVE HANDOFF</span><span>01 / 01</span></div><div className="handoff-cover-main"><div><span className="handoff-category">{project.category}</span><h2>{project.name}</h2><p>{project.description || `${project.client} için yaratıcı stüdyo projesi.`}</p></div><div className="handoff-cover-stamp">P<span>✳</span></div></div><div className="handoff-cover-footer"><span>{project.client}</span><span><CalendarDays size={13}/> {new Date(`${project.deadline}T00:00:00`).toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'})}</span></div></header>
        <div className="handoff-stat-row"><div><span>İLERLEME</span><b>%{progress}</b><i><span style={{width:`${progress}%`}}/></i></div><div><span>GÖREV</span><b>{project.tasks.length.toString().padStart(2,'0')}</b><small>{openTasks.length} açık</small></div><div><span>REFERANS</span><b>{references.length.toString().padStart(2,'0')}</b><small>görsel araştırma</small></div><div><span>KARAR</span><b>{feedback.filter(item => item.status==='Karara bağlandı').length.toString().padStart(2,'0')}</b><small>{feedback.length} geri bildirim</small></div></div>
        <div className="handoff-content-grid"><section className="handoff-block handoff-brand-block"><div className="handoff-block-title"><span>01</span><div><div className="eyebrow">MARKA YÖNÜ</div><h3>Marka hafızası</h3></div></div>{memory ? <><p className="handoff-promise">{memory.promise || 'Marka vaadi henüz yazılmamış.'}</p><div className="handoff-voice-tags">{memory.voiceWords.map(word=><span key={word}>{word}</span>)}</div><div className="handoff-colors">{memory.palette.map(color=><span key={color} title={color} style={{backgroundColor:color}}><small>{color}</small></span>)}</div>{memory.avoidWords.length>0&&<div className="handoff-avoid"><b>Kaçınılacak ifadeler</b><span>{memory.avoidWords.join(' · ')}</span></div>}</> : <p className="handoff-muted">Bu proje için marka hafızası kaydı bulunmuyor.</p>}</section>
          <section className="handoff-block"><div className="handoff-block-title"><span>02</span><div><div className="eyebrow">YARATICI YÖN</div><h3>Fikir Atölyesi</h3></div><Sparkles size={15}/></div>{brief ? <><h4>{brief.title}</h4><p>{brief.concept}</p><blockquote>{brief.message}</blockquote><small>{brief.tone} · {brief.goal}</small></> : <p className="handoff-muted">Bu proje için kaydedilmiş bir fikir brief’i bulunmuyor.</p>}</section>
          <section className="handoff-block handoff-decision-block"><div className="handoff-block-title"><span>03</span><div><div className="eyebrow">EKİP KARARI</div><h3>Seçilen konsept</h3></div><CheckCheck size={15}/></div>{selectedBranches.length ? selectedBranches.map(branch=><div className="handoff-selected-branch" key={branch.id}><h4>{branch.title}</h4><ConceptLineage branch={branch} branches={branches}/><BriefCoverageSummary brief={briefs.find(item => item.id === branch.briefId)} branch={branch}/><p>{branch.concept}</p><div><b>Karar gerekçesi</b><span>{branch.decisionNote}</span></div></div>) : <p className="handoff-muted">Henüz seçilmiş bir fikir kolu yok.</p>}</section>
          <section className="handoff-block handoff-reference-block"><div className="handoff-block-title"><span>04</span><div><div className="eyebrow">GÖRSEL KEŞİF</div><h3>Referanslar <span>{references.length}</span></h3></div></div>{references.length ? <div className="handoff-reference-grid">{references.slice(0,4).map(reference=><article key={reference.id}><img src={reference.imageUrl} alt={reference.title} loading="lazy" referrerPolicy="no-referrer"/><div><span>{reference.category}</span><b>{reference.title}</b><small>{reference.reason}</small></div></article>)}</div> : <p className="handoff-muted">Teslim dosyasına eklenmiş görsel referans yok.</p>}</section>
          <section className="handoff-block handoff-feedback-block"><div className="handoff-block-title"><span>05</span><div><div className="eyebrow">GERİ BİLDİRİM</div><h3>Kararlar ve aksiyonlar</h3></div></div>{feedback.length ? <div className="handoff-feedback-list">{feedback.slice(0,5).map(entry=><div key={entry.id}><span className={`handoff-feedback-status ${entry.status==='Karara bağlandı'?'done':entry.status==='Göreve aktarıldı'?'tasked':''}`}>{entry.status==='Göreve aktarıldı'?<ArrowDownToLine size={11}/>:entry.status==='Karara bağlandı'?<Check size={11}/>:<Sparkles size={11}/>} {entry.kind}</span><p>“{entry.quote}”</p><small>{entry.nextStep}</small></div>)}</div> : <p className="handoff-muted">Henüz geri bildirim kararı kaydedilmemiş.</p>}</section>
          <section className="handoff-block handoff-task-block"><div className="handoff-block-title"><span>06</span><div><div className="eyebrow">UYGULAMA PLANI</div><h3>Açık görevler</h3></div><span className="handoff-task-count">{openTasks.length}</span></div>{openTasks.length ? <ul>{openTasks.slice(0,6).map(task=><li key={task.id}><span/><b>{task.title}</b><time>{new Date(`${task.due}T00:00:00`).toLocaleDateString('tr-TR',{day:'numeric',month:'short'})}</time></li>)}</ul> : <p className="handoff-muted">Açık görev görünmüyor. <CheckCheck size={12}/></p>}<a className="handoff-board-link" href={`/projects/${project.id}/board`}>Görev panosuna git <ArrowRight size={12}/></a></section>
          <section className="handoff-block"><div className="handoff-block-title"><span>07</span><div><div className="eyebrow">ÖLÇÜM VE ÖĞRENİM</div><h3>Yaratıcı deneme kanıtları</h3></div></div>
            {project.creativeExperiments?.length ? project.creativeExperiments.map(experiment => {
              const evidence = describeExperimentEvidence(experiment)
              return <div className="handoff-selected-branch" key={experiment.id}><h4>{experiment.title}</h4><p>{experiment.hypothesis}</p><small>{experiment.metric} · {evidence.status}</small>
                <p>A · {experiment.variantA} / B · {experiment.variantB}</p>{evidence.measurements && <p>{evidence.measurements}</p>}
                {experiment.result?.observation && <div><b>Gözlem</b><span>{experiment.result.observation}</span></div>}
              </div>
            }) : <p className="handoff-muted">Henüz yaratıcı deneme kaydı yok.</p>}
            {Boolean(project.creativeExperiments?.length) && <small>Ölçümler betimseldir. İstatistiksel anlamlılık testi yapılmamıştır.</small>}
            <Link className="handoff-board-link" to={`/projects/${project.id}/experiments`}>Denemeleri aç <ArrowRight size={12}/></Link>
          </section>
          {Boolean(project.storyboard?.length) && <section className="handoff-block">
            <div className="handoff-block-title"><span>09</span><div><div className="eyebrow">SAHNE AKIŞI</div><h3>Storyboard</h3></div></div>
            <p>{project.storyboard!.length} sahne · {storyboardTimeline(project.storyboard!).total} sn</p>
            {storyboardTimeline(project.storyboard!).segments.map(({ scene, start, end }) => <div className="handoff-selected-branch" key={scene.id}>
              <h4>{scene.title}</h4><small>{start}–{end} sn · {scene.color}</small><p>{scene.visual}</p>{scene.narration && <p>{scene.narration}</p>}
            </div>)}
            <Link className="handoff-board-link" to={`/projects/${project.id}/storyboard`}>Storyboard’u aç <ArrowRight size={12}/></Link>
          </section>}
          <section className="handoff-block handoff-decision-records">
            <div className="handoff-block-title"><span>08</span><div><div className="eyebrow">KARAR GEÇMİŞİ</div><h3>Proje kararları ve dayanaklar</h3></div></div>
            {decisionRecords.length ? decisionRecords.map(({ decision, concepts, experiments, tasks, unresolved, needsEvidence, reviewStatus, reviewChanges }) =>
              <div className="handoff-selected-branch" key={decision.id}>
                <h4>{decision.title}</h4><small>{decision.status} · {decision.kind} · {decision.owner}</small>
                <p>{decision.context}</p><p><b>Etki</b> · {decision.impact}</p>
                <p><b>Dayanak incelemesi</b> · {({ unreviewed: 'Henüz incelenmedi', current: 'Güncel', changed: 'Yeniden inceleme gerekiyor' })[reviewStatus]}</p>
                {reviewChanges.length > 0 && <p className="handoff-decision-warning">Değişen kayıtlar · {reviewChanges.join(', ')}</p>}
                {(concepts.length > 0 || experiments.length > 0 || tasks.length > 0) && <div><b>Bağlı kayıtlar</b><span>{[
                  ...concepts.map(title => `Konsept · ${title}`), ...experiments.map(title => `Deneme · ${title}`), ...tasks.map(title => `Görev · ${title}`)
                ].join(' / ')}</span></div>}
                {(unresolved > 0 || needsEvidence) && <p className="handoff-decision-warning">{unresolved > 0 && `${unresolved} bağlantı bulunamadı. `}{needsEvidence && 'Kabul edilen yaratıcı kararın dayanağı eksik.'}</p>}
              </div>
            ) : <p className="handoff-muted">Henüz proje karar kaydı yok.</p>}
            <Link className="handoff-board-link" to={`/projects/${project.id}/decisions`}>Karar günlüğünü aç <ArrowRight size={12}/></Link>
          </section>
        </div><footer className="handoff-document-footer"><span>Hazırlayan Piksel Studio</span><span>{new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'})}</span></footer>
      </article>
    </> : <div className="panel handoff-empty"><FileText size={22}/><b>Bir proje seç</b><span>Seçtiğin projenin fikir, referans ve karar kayıtları burada birleşecek.</span></div>}
  </div>
}
