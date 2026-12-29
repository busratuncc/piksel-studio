import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Activity, AlarmClock, ArrowLeft, ArrowRight, ArrowUpRight, BarChart3, Bell, CalendarDays, Check, CheckCircle2, ChevronDown, CircleHelp, ClipboardCheck, Clock3, Command, FileText, FolderKanban, History, Image, LayoutDashboard, Lightbulb, LoaderCircle, LogOut, Menu, MessageSquareQuote, MessageCircle, MoreHorizontal, Palette, Pencil, Plus, Search, Send, Settings2, Sparkles, Trash2, Users, X } from 'lucide-react'
import { api } from './api'
import type { Project, ProjectStatus, TaskPriority, TaskStatus } from './types'
import type { ReviewRound } from './reviewUtils'
const ForgotPasswordPage = lazy(() => import('./extraPages').then(module => ({ default: module.ForgotPasswordPage })))
const LoginPage = lazy(() => import('./extraPages').then(module => ({ default: module.LoginPage })))
const OtpPage = lazy(() => import('./extraPages').then(module => ({ default: module.OtpPage })))
const EmailLoginOtpPage = lazy(() => import('./extraPages').then(module => ({ default: module.EmailLoginOtpPage })))
const ProjectBoard = lazy(() => import('./extraPages').then(module => ({ default: module.ProjectBoard })))
const RegisterPage = lazy(() => import('./extraPages').then(module => ({ default: module.RegisterPage })))
const ReportsPage = lazy(() => import('./extraPages').then(module => ({ default: module.ReportsPage })))
const TeamPage = lazy(() => import('./extraPages').then(module => ({ default: module.TeamPage })))
import { authenticate, createAccount, persistSession, resetAccountPassword, type SessionUser, type SignupDraft } from './auth'
import { PreferenceControls, usePreferences } from './preferences'
import { requestLoginCode } from './emailOtp'

const IdeaStudio = lazy(() => import('./ideaStudio').then(module => ({ default: module.IdeaStudio })))
const FeedbackStudio = lazy(() => import('./feedbackStudio').then(module => ({ default: module.FeedbackStudio })))
const ReferenceBoard = lazy(() => import('./referenceBoard').then(module => ({ default: module.ReferenceBoard })))
const HandoffStudio = lazy(() => import('./handoffStudio').then(module => ({ default: module.HandoffStudio })))
const TimelineStudio = lazy(() => import('./timelineStudio').then(module => ({ default: module.TimelineStudio })))
const QualityStudio = lazy(() => import('./qualityStudio').then(module => ({ default: module.QualityStudio })))
const ReviewStudio = lazy(() => import('./reviewStudio').then(module => ({ default: module.ReviewStudio })))
const ColorLab = lazy(() => import('./colorLab').then(module => ({ default: module.ColorLab })))
const ProjectCharterPage = lazy(() => import('./projectCharter').then(module => ({ default: module.ProjectCharterPage })))
const DecisionLogPage = lazy(() => import('./decisionLog').then(module => ({ default: module.DecisionLogPage })))

type Toast = { type: 'success' | 'error'; message: string }
const fmt = (date: string) => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' }).format(new Date(`${date}T00:00:00`))
const daysLeft = (date: string) => Math.ceil((new Date(`${date}T00:00:00`).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000)
const projectProgress = (project: Project) => project.tasks.length ? Math.round(project.tasks.filter(t => t.status === 'Tamamlandı').length / project.tasks.length * 100) : 0
const priorityClass = (priority?: TaskPriority) => ({ Acil: 'urgent', Yüksek: 'high', Orta: 'medium', Düşük: 'low' }[priority ?? 'Orta'])
const priorityLabel = (priority: TaskPriority | undefined, language: 'tr'|'en') => language==='tr' ? priority ?? 'Orta' : priority==='Acil'?'Urgent':priority==='Yüksek'?'High':priority==='Düşük'?'Low':'Medium'
const avatarColors = ['#e8d8fd', '#d5e9e4', '#ffe3d5', '#dce8fc']
const team = [{ initials: 'EA', name: 'Ece Aksoy' }, { initials: 'SK', name: 'Selin Kaya' }, { initials: 'NA', name: 'Naz Arslan' }]

function App() {
  const { t } = usePreferences()
  const [authenticated, setAuthenticated] = useState(() => Boolean(sessionStorage.getItem('piksel-studio-session')))
  const [currentUser, setCurrentUser] = useState<SessionUser>(() => { try { return JSON.parse(sessionStorage.getItem('piksel-studio-user') || '{"name":"Ece Aksoy","email":"ece@piksel.studio","initials":"EA"}') as SessionUser } catch { return { name: 'Ece Aksoy', email: 'ece@piksel.studio', initials: 'EA' } } })
  const [pendingSignup, setPendingSignup] = useState<SignupDraft | null>(null)
  const [pendingLogin, setPendingLogin] = useState<SessionUser | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<Toast | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [, setNotificationRevision] = useState(0)
  const topbarRef = useRef<HTMLElement | null>(null)
  const [mobileNav, setMobileNav] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const notify = useCallback((message: string, type: Toast['type'] = 'success') => {
    setToast({ message, type }); window.setTimeout(() => setToast(null), 3600)
  }, [])
  const refresh = useCallback(async () => { setProjects(await api.getProjects()); setLoading(false) }, [])
  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => {
    const key = `piksel-fired-reminders:${currentUser.email.toLowerCase()}`
    const checkReminders = () => {
      let fired: string[] = []
      try { const stored: unknown = JSON.parse(localStorage.getItem(key) || '[]'); if (Array.isArray(stored)) fired = stored.filter((id): id is string => typeof id === 'string') } catch { fired = [] }
      const seen = new Set(fired)
      const due = projects.flatMap(project => project.tasks.filter(task => task.status !== 'Tamamlandı' && task.remindAt && new Date(task.remindAt).getTime() <= Date.now() && !seen.has(`${project.id}:${task.id}:${task.remindAt}`)).map(task => ({project,task,id:`${project.id}:${task.id}:${task.remindAt}`})))
      if (!due.length) return
      localStorage.setItem(key, JSON.stringify([...fired, ...due.map(item => item.id)]))
      notify(due.length===1?`“${due[0].task.title}” görevi için anımsatıcı zamanı geldi.`:`${due.length} görev anımsatıcısının zamanı geldi.`)
    }
    checkReminders()
    const timer = window.setInterval(checkReminders, 15_000)
    return () => window.clearInterval(timer)
  }, [projects, currentUser.email, notify])
  useEffect(() => { setMobileNav(false) }, [location.pathname])
  useEffect(() => {
    if (!notificationsOpen) return
    const closeOnOutside = (event: MouseEvent) => { if (topbarRef.current && !topbarRef.current.contains(event.target as Node)) setNotificationsOpen(false) }
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setNotificationsOpen(false) }
    document.addEventListener('mousedown', closeOnOutside); document.addEventListener('keydown', closeOnEscape)
    return () => { document.removeEventListener('mousedown', closeOnOutside); document.removeEventListener('keydown', closeOnEscape) }
  }, [notificationsOpen])
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setSearchOpen(v => !v) } }
    window.addEventListener('keydown', keydown); return () => window.removeEventListener('keydown', keydown)
  }, [])
  const signOut = () => { sessionStorage.removeItem('piksel-studio-session'); sessionStorage.removeItem('piksel-studio-user'); setAuthenticated(false); navigate('/login') }
  if (!authenticated) return <Suspense fallback={<div className="loading-screen"><LoaderCircle className="spin" size={25}/><span>Stüdyo açılıyor...</span></div>}><Routes>
    <Route path="/login" element={<LoginPage onLogin={async (email, password) => { const user = await authenticate(email, password); if (!user) return false; await requestLoginCode(user.email); setPendingLogin(user); navigate('/verify-login-email'); return true }} />} />
    <Route path="/verify-login-email" element={pendingLogin ? <EmailLoginOtpPage email={pendingLogin.email} onVerified={async () => { persistSession(pendingLogin); setCurrentUser(pendingLogin); setPendingLogin(null); setAuthenticated(true); navigate('/') }} /> : <Navigate to="/login" replace />} />
    <Route path="/register" element={<RegisterPage onContinue={draft => { setPendingSignup(draft); navigate('/verify-sms') }} />} />
    <Route path="/verify-sms" element={pendingSignup ? <OtpPage phone={pendingSignup.phone} onVerify={async () => { const user = await createAccount(pendingSignup); persistSession(user); setCurrentUser(user); setPendingSignup(null); setAuthenticated(true); navigate('/') }} /> : <Navigate to="/register" replace />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage onReset={resetAccountPassword} />} />
    <Route path="*" element={<Navigate to="/login" replace />} />
  </Routes></Suspense>
  if (location.pathname === '/login') return <Navigate to="/" replace />
  return <>
    <div className="app-shell">
      {mobileNav && <button className="mobile-scrim" aria-label="Menüyü kapat" onClick={() => setMobileNav(false)} />}
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <Link to="/" className="brand" aria-label="Piksel Studio ana sayfa"><span className="brand-mark"><span /><span /><span /><span /></span><span className="brand-copy">piksel<span>studio</span></span></Link>
        <div className="workspace-switch"><div className="workspace-icon">P</div><div className="workspace-copy"><b>Piksel Creative</b><span>Pro plan</span></div><ChevronDown size={15} /></div>
        <div className="nav-label">{t('nav.menu')}</div>
        <nav className="main-nav">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><LayoutDashboard size={18} /><span>{t('nav.overview')}</span></NavLink>
          <NavLink to="/projects" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><FolderKanban size={18} /><span>{t('nav.projects')}</span><span className="nav-count">{projects.length || '—'}</span></NavLink>
          <NavLink to="/calendar" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><CalendarDays size={18} /><span>{t('nav.calendar')}</span></NavLink>
          <NavLink to="/team" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Users size={18} /><span>{t('nav.team')}</span></NavLink>
          <NavLink to="/reports" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><BarChart3 size={18} /><span>{t('nav.reports')}</span></NavLink>
          <NavLink to="/idea-studio" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Lightbulb size={18} /><span>{t('nav.ideaStudio')}</span><span className="nav-new-badge">YENİ</span></NavLink>
          <NavLink to="/feedback-studio" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><MessageSquareQuote size={18} /><span>{t('nav.feedback')}</span></NavLink>
          <NavLink to="/reference-board" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Image size={18} /><span>{t('nav.references')}</span></NavLink>
          <NavLink to="/handoff" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><FileText size={18} /><span>{t('nav.handoff')}</span></NavLink>
          <NavLink to="/timeline" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><History size={18} /><span>{t('nav.timeline')}</span></NavLink>
          <NavLink to="/quality" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><ClipboardCheck size={18} /><span>{t('nav.quality')}</span></NavLink>
          <NavLink to="/reviews" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Send size={18} /><span>{t('nav.reviews')}</span></NavLink>
          <NavLink to="/color-lab" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Palette size={18} /><span>{t('nav.colorLab')}</span></NavLink>
        </nav>
        <div className="nav-label projects-label"><span>{t('nav.recent')}</span><Link to="/projects/new" aria-label={t('projects.new')}><Plus size={15} /></Link></div>
        <nav className="project-nav">{projects.slice(0, 4).map((p, i) => <Link key={p.id} to={`/projects/${p.id}`} className="project-nav-link"><span className={`project-dot ${p.color}`} />{p.name}<span className="project-nav-num">0{i + 1}</span></Link>)}</nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><Sparkles size={17} /><b>Güzel işler<br />birlikte çıkar.</b><span>Ekibinle yeni bir projeye başla.</span><Link to="/projects/new">Proje oluştur <ArrowRight size={13} /></Link></div>
          <a href="#help" className="bottom-link" onClick={e => { e.preventDefault(); notify(t('nav.help') + (t('nav.help')==='Yardım merkezi'?' yakında!':' coming soon!'), 'success') }}><CircleHelp size={17} />{t('nav.help')}</a>
          <a href="#settings" className="bottom-link" onClick={e => { e.preventDefault(); notify(t('common.settings'), 'success') }}><Settings2 size={17} />{t('common.settings')}</a>
          <div className="profile"><div className="profile-avatar">{currentUser.initials}</div><div className="profile-info"><b>{currentUser.name}</b><span>{currentUser.email}</span></div><MoreHorizontal size={18} /></div>
        </div>
      </aside>
      <main className="main-area">
        <header ref={topbarRef} className="topbar"><button className="mobile-menu icon-button" aria-label="Menüyü aç" onClick={() => setMobileNav(true)}><Menu size={20} /></button><div className="breadcrumb"><span>{t('nav.workspace')}</span><span className="crumb-slash">/</span><b>{location.pathname === '/' ? t('nav.overview') : location.pathname === '/team' ? t('nav.team') : location.pathname === '/reports' ? t('nav.reports') : location.pathname === '/calendar' ? t('nav.calendar') : location.pathname === '/idea-studio' ? t('nav.ideaStudio') : location.pathname === '/feedback-studio' ? t('nav.feedback') : location.pathname === '/reference-board' ? t('nav.references') : location.pathname === '/handoff' ? t('nav.handoff') : location.pathname === '/timeline' ? t('nav.timeline') : location.pathname === '/quality' ? t('nav.quality') : location.pathname === '/reviews' ? t('nav.reviews') : location.pathname === '/color-lab' ? t('nav.colorLab') : location.pathname.includes('/board') ? t('dashboard.taskBoard') : location.pathname.includes('/new') ? t('projects.new') : location.pathname.includes('/projects/') ? t('projects.title') : t('projects.title')}</b></div><div className="top-actions"><button className="search-button" onClick={() => setSearchOpen(true)}><Search size={16} /><span>{t('common.search')}</span><kbd>⌘ K</kbd></button><button className="icon-button notification-button" aria-label={t('notifications.title')} aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(value => !value)}><Bell size={18} /><NotificationBadge projects={projects} userEmail={currentUser.email}/></button><PreferenceControls/><span className="top-avatar" title={currentUser.name}>{currentUser.initials}</span><button className="logout-button" onClick={signOut}><LogOut size={15}/><span>{t('nav.logout')}</span></button></div>{notificationsOpen&&<NotificationCenter projects={projects} userEmail={currentUser.email} onClose={()=>setNotificationsOpen(false)} onRead={()=>setNotificationRevision(value=>value+1)}/>}</header>
        {loading ? <div className="loading-screen"><LoaderCircle className="spin" size={25} /><span>Alan hazırlanıyor...</span></div> : <Suspense fallback={<div className="loading-screen"><LoaderCircle className="spin" size={25} /><span>Yaratıcı alan açılıyor...</span></div>}><Routes>
          <Route path="/" element={<Dashboard projects={projects} userName={currentUser.name} />} />
          <Route path="/projects" element={<ProjectsPage projects={projects} />} />
          <Route path="/calendar" element={<CalendarPage projects={projects} />} />
          <Route path="/projects/new" element={<NewProject onCreated={async p => { await refresh(); notify(`“${p.name}” projesi oluşturuldu.`) }} />} />
          <Route path="/projects/:id/board" element={<ProjectBoard onChanged={async (_p, message) => { await refresh(); notify(message) }} notify={notify} />} />
          <Route path="/projects/:id/charter" element={<ProjectCharterPage notify={notify} />} />
          <Route path="/projects/:id/decisions" element={<DecisionLogPage notify={notify} />} />
          <Route path="/projects/:id" element={<ProjectDetail projects={projects} onTaskUpdated={async (name) => { await refresh(); notify(`“${name}” görevi güncellendi.`) }} onProjectUpdated={async name => { await refresh(); notify(`“${name}” projesi güncellendi.`) }} onProjectDeleted={async name => { await refresh(); notify(`“${name}” projesi silindi.`) }} notify={notify} />} />
          <Route path="/team" element={<TeamPage projects={projects} />} />
          <Route path="/reports" element={<ReportsPage projects={projects} />} />
          <Route path="/idea-studio" element={<IdeaStudio projects={projects} userInitials={currentUser.initials} userEmail={currentUser.email} notify={notify} onTasksAdded={refresh} />} />
          <Route path="/feedback-studio" element={<FeedbackStudio projects={projects} userInitials={currentUser.initials} notify={notify} onTasksChanged={refresh} />} />
          <Route path="/reference-board" element={<ReferenceBoard projects={projects} notify={notify} />} />
          <Route path="/handoff" element={<HandoffStudio projects={projects} />} />
          <Route path="/timeline" element={<TimelineStudio projects={projects} />} />
          <Route path="/quality" element={<QualityStudio projects={projects} />} />
          <Route path="/reviews" element={<ReviewStudio projects={projects} />} />
          <Route path="/color-lab" element={<ColorLab projects={projects} notify={notify} />} />
          <Route path="*" element={<NotFound />} />
        </Routes></Suspense>}
      </main>
    </div>
    {toast && <div className={`toast toast-${toast.type}`} role="status"><span className="toast-icon">{toast.type === 'success' ? <CheckCircle2 size={18} /> : <CircleHelp size={18} />}</span>{toast.message}<button onClick={() => setToast(null)} aria-label="Bildirimi kapat"><X size={16} /></button></div>}
    {searchOpen && <SearchDialog projects={projects} onClose={() => setSearchOpen(false)} />}
  </>
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>
}

type DeadlineNotification = { id: string; projectId: string; projectName: string; taskTitle: string; due: string; days: number; detailTr: string; detailEn: string; kind: 'deadline'|'reminder'|'mention'; at: number }
const notificationItems = (projects: Project[], userEmail: string): DeadlineNotification[] => {
  const now = Date.now(); const normalizedEmail = userEmail.toLowerCase()
  const deadlines = projects.flatMap(project => project.tasks.filter(task => task.status !== 'Tamamlandı' && daysLeft(task.due) <= 7).map(task => {
    const days = daysLeft(task.due)
    return { id: `deadline:${project.id}:${task.id}:${task.due}`, projectId: project.id, projectName: project.name, taskTitle: task.title, due: task.due, days, detailTr: days<0?`${Math.abs(days)} gün gecikti`:days===0?'Bugün':`${days} gün içinde`, detailEn: days<0?`${Math.abs(days)} days overdue`:days===0?'Today':`In ${days} days`, kind:'deadline' as const, at:new Date(`${task.due}T09:00:00`).getTime() }
  }))
  const reminders = projects.flatMap(project => project.tasks.filter(task => task.status !== 'Tamamlandı' && task.remindAt && new Date(task.remindAt).getTime()-now <= 7*86400000).map(task => {
    const at = new Date(task.remindAt!).getTime(); const days = Math.ceil((at-now)/86400000); const time = new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(at)); const timeEn = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(at))
    return { id:`reminder:${project.id}:${task.id}:${task.remindAt}`,projectId:project.id,projectName:project.name,taskTitle:task.title,due:task.remindAt!,days,detailTr:days<0?`Anımsatma geçti · ${time}`:days===0?`Bugün · ${time}`:`${days} gün içinde · ${time}`,detailEn:days<0?`Reminder passed · ${timeEn}`:days===0?`Today · ${timeEn}`:`In ${days} days · ${timeEn}`,kind:'reminder' as const,at }
  }))
  const mentions = projects.flatMap(project => project.tasks.flatMap(task => (task.comments??[]).filter(comment => comment.authorEmail?.toLowerCase() !== normalizedEmail && comment.mentions?.some(email => email.toLowerCase() === normalizedEmail)).map(comment => {
    const at = new Date(comment.createdAt).getTime()
    return { id:`mention:${project.id}:${task.id}:${comment.id}:${normalizedEmail}`,projectId:project.id,projectName:project.name,taskTitle:task.title,due:comment.createdAt,days:0,detailTr:`${comment.author} yorumunda senden bahsetti`,detailEn:`${comment.author} mentioned you in a comment`,kind:'mention' as const,at }
  })))
  return [...mentions,...deadlines,...reminders].sort((a,b)=>a.kind==='mention'&&b.kind!=='mention'?-1:b.kind==='mention'&&a.kind!=='mention'?1:a.at-b.at).slice(0,8)
}
const readNotificationIds = (email: string) => { try { const value = JSON.parse(localStorage.getItem(`piksel-read-notifications:${email}`) || '[]'); return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [] } catch { return [] } }

function NotificationBadge({ projects, userEmail }: { projects: Project[]; userEmail: string }) {
  const unread = notificationItems(projects,userEmail).filter(item => !readNotificationIds(userEmail).includes(item.id)).length
  return unread > 0 ? <span className="notification-count">{unread > 9 ? '9+' : unread}</span> : null
}

function NotificationCenter({ projects, userEmail, onClose, onRead }: { projects: Project[]; userEmail: string; onClose: () => void; onRead: () => void }) {
  const { t, language } = usePreferences()
  const navigate = useNavigate()
  const [revision, setRevision] = useState(0)
  const items = useMemo(() => notificationItems(projects,userEmail), [projects,userEmail])
  const readIds = useMemo(() => readNotificationIds(userEmail), [userEmail, revision])
  const unread = items.filter(item => !readIds.includes(item.id))
  const markAllRead = () => { localStorage.setItem(`piksel-read-notifications:${userEmail}`, JSON.stringify(items.map(item => item.id))); setRevision(value => value + 1); onRead() }
  const openItem = (item: DeadlineNotification) => { if (!readIds.includes(item.id)) { localStorage.setItem(`piksel-read-notifications:${userEmail}`, JSON.stringify([...readIds, item.id])); setRevision(value => value + 1); onRead() } onClose(); navigate(`/projects/${item.projectId}/board`) }
  return <section className="notification-center" role="dialog" aria-label={t('notifications.title')}><header className="notification-center-head"><div><b>{t('notifications.title')}</b><span>{unread.length} {t('notifications.unread')}</span></div><button type="button" onClick={markAllRead} disabled={!unread.length}>{t('notifications.markAll')}</button></header>{items.length ? <div className="notification-list">{items.map(item=><button className={`notification-item ${readIds.includes(item.id)?'is-read':''}`} key={item.id} onClick={()=>openItem(item)}><span className={`notification-indicator ${item.days<0?'late':''} ${item.kind==='reminder'?'reminder':item.kind==='mention'?'mention':''}`}>{item.kind==='reminder'?<AlarmClock size={15}/>:item.kind==='mention'?<MessageCircle size={15}/>:<CalendarDays size={15}/>}</span><span className="notification-text"><b>{item.taskTitle}</b><small>{item.projectName}</small><small>{language==='tr'?item.detailTr:item.detailEn}</small></span><ArrowUpRight size={15}/></button>)}</div>:<div className="notification-empty"><CheckCircle2 size={20}/><b>{t('notifications.empty')}</b><span>{t('notifications.noDeadlines')}</span></div>}</section>
}

function Dashboard({ projects, userName }: { projects: Project[]; userName: string }) {
  const { t, language } = usePreferences()
  const navigate = useNavigate()
  const active = projects.filter(p => p.status === 'Devam ediyor').length
  const tasks = projects.flatMap(p => p.tasks.map(t => ({ ...t, project: p.name, projectId: p.id, color: p.color })))
  const completed = tasks.filter(t => t.status === 'Tamamlandı').length
  const openTasks = tasks.filter(t => t.status !== 'Tamamlandı').slice(0, 4)
  const atRisk = tasks.filter(task => task.status !== 'Tamamlandı' && daysLeft(task.due) <= 3).sort((a,b) => daysLeft(a.due)-daysLeft(b.due)).slice(0,3)
  const overdueCount = tasks.filter(task => task.status !== 'Tamamlandı' && daysLeft(task.due) < 0).length
  const dueSoonCount = tasks.filter(task => task.status !== 'Tamamlandı' && daysLeft(task.due) >= 0 && daysLeft(task.due) <= 3).length
  const weeklyDays = Array.from({ length: 7 }, (_, index) => { const date = new Date(); date.setHours(0,0,0,0); date.setDate(date.getDate() + index); return { date, key: `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}` } })
  const weekTasks = tasks.filter(task => task.due >= weeklyDays[0].key && task.due <= weeklyDays[6].key)
  const teamLoad = team.map(person => { const assigned = tasks.filter(task => task.assignee === person.initials); return { ...person, assigned: assigned.length, open: assigned.filter(task => task.status !== 'Tamamlandı').length, completed: assigned.filter(task => task.status === 'Tamamlandı').length } })
  return <div className="page-content dashboard-page">
    <div className="welcome-row"><div><div className="eyebrow greeting"><span className="greeting-dot" />{new Intl.DateTimeFormat(language==='tr'?'tr-TR':'en-US', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}</div><h1>{t('dashboard.goodWeek')} {userName.split(' ')[0]} <span className="wave">✳</span></h1><p>{t('dashboard.subtitle')}</p></div><button className="button button-primary" onClick={() => navigate('/projects/new')}><Plus size={17} />{t('dashboard.newProject')}</button></div>
    <section className="stats-grid" aria-label="Stüdyo özeti">
      <StatCard label={t('dashboard.active')} value={String(active).padStart(2, '0')} note={t('dashboard.thisWeek')} trend="+2" icon={<FolderKanban size={18} />} className="stat-yellow" />
      <StatCard label={t('dashboard.tasks')} value={String(tasks.length).padStart(2, '0')} note={t('dashboard.allProjects')} trend={`${completed} ${language==='tr'?'bitti':'done'}`} icon={<Check size={19} />} className="stat-white" />
      <StatCard label={t('dashboard.upcoming')} value={String(projects.filter(p => p.status !== 'Tamamlandı' && daysLeft(p.deadline) <= 7).length).padStart(2, '0')} note={t('dashboard.next7')} trend={<ArrowUpRight size={15} />} icon={<CalendarDays size={18} />} className="stat-peach" />
      <StatCard label={t('dashboard.members')} value="03" note={t('dashboard.together')} trend="online" icon={<Users size={18} />} className="stat-white" />
    </section>
    <section className={`focus-suggestion ${atRisk.length ? 'focus-alert' : ''}`}><div className="focus-icon"><Sparkles size={17}/></div><div className="focus-copy"><b>{t('smart.title')}</b><p>{atRisk.length ? `${overdueCount} ${t('smart.overdue')} · ${dueSoonCount} ${t('smart.deadline')}. ${t('smart.review')}` : t('smart.noRisk')}</p></div>{atRisk.length > 0 && <div className="focus-tasks">{atRisk.map(task => <span key={task.id}>{task.title}</span>)}</div>}<Link to="/projects" className="focus-link">{t('smart.openBoard')} <ArrowRight size={14}/></Link></section>
    <section className="dash-grid">
      <div className="panel active-projects-panel"><div className="section-heading"><div><div className="eyebrow">{t('dashboard.onTable')}</div><h2>{t('dashboard.active')} <span className="heading-count">{active}</span></h2></div><Link to="/projects" className="text-link">{t('dashboard.allProjects')} <ArrowRight size={15} /></Link></div>
        <div className="active-project-list">{projects.filter(p => p.status !== 'Tamamlandı').slice(0, 3).map(p => <ProjectRow key={p.id} project={p} onClick={() => navigate(`/projects/${p.id}`)} />)}{!active && <EmptyState title="Yeni bir fikir zamanı" text="İlk projenle stüdyoya hareket kat." />}</div>
      </div>
      <div className="panel deadlines-panel"><div className="section-heading"><div><div className="eyebrow">{t('dashboard.calendar')}</div><h2>{t('dashboard.deadlines')}</h2></div><button className="subtle-icon" aria-label={t('dashboard.calendar')} onClick={() => navigate('/projects')}><ArrowUpRight size={17} /></button></div><div className="deadline-list">{projects.filter(p => p.status !== 'Tamamlandı').sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 3).map((p, i) => <Link to={`/projects/${p.id}`} className="deadline-item" key={p.id}><div className={`deadline-date ${i === 0 ? 'next-date' : ''}`}><b>{new Date(`${p.deadline}T00:00:00`).getDate()}</b><span>{new Intl.DateTimeFormat(language==='tr'?'tr-TR':'en-US', { month: 'short' }).format(new Date(`${p.deadline}T00:00:00`))}</span></div><div className="deadline-copy"><b>{p.name}</b><span>{p.category}</span></div><span className={`deadline-remaining ${daysLeft(p.deadline) <= 3 ? 'urgent' : ''}`}>{daysLeft(p.deadline) < 0 ? (language==='tr'?'geçti':'overdue') : `${daysLeft(p.deadline)} ${language==='tr'?'gün':'days'}`}</span></Link>)}{!active && <EmptyState title="Takvim boş" text="Yaklaşan bir teslimin yok." />}</div><div className="deadline-note"><Clock3 size={14} /> {t('dashboard.thisWeek')}</div></div>
    </section>
    <section className="panel task-panel"><div className="section-heading"><div><div className="eyebrow">{t('dashboard.taskFlow')}</div><h2>{t('dashboard.taskBoard')} <span className="heading-count">{openTasks.length}</span></h2></div><Link to="/projects" className="text-link">{t('dashboard.allTasks')} <ArrowRight size={15} /></Link></div>
      <div className="task-table"><div className="task-table-head"><span>{t('dashboard.task')}</span><span>{t('dashboard.project')}</span><span>{t('dashboard.assignee')}</span><span>{t('dashboard.due')}</span><span>{language==='tr'?'ÖNCELİK':'PRIORITY'}</span><span>{t('dashboard.status')}</span></div>{openTasks.map(t => <button className="task-row" key={t.id} onClick={() => navigate(`/projects/${t.projectId}`)}><span className="task-name"><i className="task-check" />{t.title}{Boolean(t.subtasks?.length)&&<small className="task-subtask-count">✓ {t.subtasks?.filter(item=>item.completed).length}/{t.subtasks?.length}</small>}</span><span className="task-project"><i className={`project-dot ${t.color}`} />{t.project}</span><span className="mini-avatar">{t.assignee}</span><span className="task-due">{fmt(t.due)}</span><span><span className={`priority-chip priority-${priorityClass(t.priority)}`}>{priorityLabel(t.priority,language)}</span></span><span><StatusPill status={t.status} /></span></button>)}{!openTasks.length && <EmptyState title="Her şey tamam" text="Biraz kutlama molası iyi gider." />}</div>
    </section>
    <section className="dashboard-insights-grid">
      <div className="panel week-planner"><div className="section-heading"><div><div className="eyebrow">{language==='tr'?'7 GÜNLÜK PLAN':'7-DAY PLAN'}</div><h2>{language==='tr'?'Haftalık akış':'Weekly schedule'} <span className="heading-count">{weekTasks.length}</span></h2></div><span className="week-range">{weeklyDays[0].date.toLocaleDateString(language==='tr'?'tr-TR':'en-US',{day:'numeric',month:'short'})} — {weeklyDays[6].date.toLocaleDateString(language==='tr'?'tr-TR':'en-US',{day:'numeric',month:'short'})}</span></div><div className="week-strip">{weeklyDays.map(({date,key},index)=>{const dayTasks=weekTasks.filter(task=>task.due===key);return <div className={`week-day ${index===0?'week-today':''}`} key={key}><div className="week-day-date"><span>{date.toLocaleDateString(language==='tr'?'tr-TR':'en-US',{weekday:'short'})}</span><b>{date.getDate()}</b></div><div className="week-day-tasks">{dayTasks.slice(0,2).map(task=><button key={task.id} title={`${task.title} · ${task.project}`} onClick={()=>navigate(`/projects/${task.projectId}/board`)}><i className={`project-dot ${task.color}`}/><span>{task.title}</span></button>)}{dayTasks.length>2&&<small>+{dayTasks.length-2} {language==='tr'?'görev':'more'}</small>}{!dayTasks.length&&<small className="week-empty">—</small>}</div></div>})}</div><div className="week-planner-foot"><span><CalendarDays size={14}/>{language==='tr'?`${weekTasks.length} görev bu hafta teslim ediliyor`:`${weekTasks.length} tasks due this week`}</span><Link to="/projects" className="text-link">{language==='tr'?'Takvime git':'View projects'} <ArrowRight size={14}/></Link></div></div>
      <div className="panel workload-panel"><div className="section-heading"><div><div className="eyebrow">{language==='tr'?'EKİP DENGESİ':'TEAM BALANCE'}</div><h2>{language==='tr'?'İş yükü':'Team workload'}</h2></div><Users size={17}/></div><div className="workload-list">{teamLoad.map((person,index)=>{const pct=tasks.length?Math.round(person.open/Math.max(...teamLoad.map(item=>item.open),1)*100):0;return <div className="workload-person" key={person.initials}><span className={`workload-avatar workload-${index}`}>{person.initials}</span><div className="workload-person-main"><div className="workload-person-label"><b>{person.name}</b><small>{person.open} {language==='tr'?'aktif':'open'} · {person.completed} {language==='tr'?'tamamlandı':'done'}</small></div><div className="progress-track"><div className={`progress-fill ${index===0?'coral':index===1?'blue':'green'}`} style={{width:`${pct}%`}}/></div></div><span className="workload-total">{String(person.assigned).padStart(2,'0')}</span></div>})}</div><div className="workload-foot"><span>{language==='tr'?'Toplam atanmış görev':'Assigned tasks'}</span><b>{tasks.length}</b></div></div>
      <div className="panel project-health-panel"><div className="section-heading"><div><div className="eyebrow">{language==='tr'?'STÜDYO DURUMU':'STUDIO STATUS'}</div><h2>{language==='tr'?'Proje ilerlemesi':'Project progress'}</h2></div><Link to="/projects" className="subtle-icon" aria-label={t('projects.title')}><ArrowUpRight size={16}/></Link></div><div className="project-health-list">{[...projects].sort((a,b)=>(a.status==='Tamamlandı'?1:0)-(b.status==='Tamamlandı'?1:0)||a.deadline.localeCompare(b.deadline)).slice(0,4).map(project=>{const pct=projectProgress(project);return <Link className="project-health-row" to={`/projects/${project.id}`} key={project.id}><span className={`project-dot ${project.color}`}/><span className="project-health-name"><b>{project.name}</b><small>{project.tasks.length} {language==='tr'?'görev':'tasks'} · {project.status==='Tamamlandı'?(language==='tr'?'Tamamlandı':'Completed'):daysLeft(project.deadline)<0?(language==='tr'?'teslim geçti':'overdue'):`${daysLeft(project.deadline)} ${language==='tr'?'gün kaldı':'days left'}`}</small></span><span className="project-health-progress"><b>{pct}%</b><span className="progress-track"><i className={`progress-fill ${project.color}`} style={{width:`${pct}%`}}/></span></span></Link>})}</div><div className="project-health-foot"><span>{language==='tr'?'Tamamlanan görev':'Completed tasks'}</span><b>{completed}/{tasks.length}</b></div></div>
    </section>
    <footer className="page-footer"><span>Bir fikrin mi var? <b>Masaya bırak.</b></span><span>piksel studio <i>✳</i> 2026</span></footer>
  </div>
}

type CalendarEvent = { id: string; date: string; title: string; subtitle: string; projectId: string; color: string; type: 'task' | 'project' | 'review' | 'checklist'; completed: boolean }
const toLocalDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`

function CalendarPage({ projects }: { projects: Project[] }) {
  const { language } = usePreferences()
  const navigate = useNavigate()
  const locale = language === 'tr' ? 'tr-TR' : 'en-US'
  const [month, setMonth] = useState(() => { const date = new Date(); return new Date(date.getFullYear(), date.getMonth(), 1) })
  const [selectedDate, setSelectedDate] = useState(() => toLocalDateKey(new Date()))
  const [filter, setFilter] = useState<'all'|'tasks'|'projects'|'reviews'|'checklists'>('all')
  const [reviewRounds, setReviewRounds] = useState<ReviewRound[]>([])
  useEffect(() => {
    let live = true
    Promise.all(projects.map(project => api.getReviewRounds(project.id))).then(results => { if (live) setReviewRounds(results.flat()) })
    return () => { live = false }
  }, [projects])
  const todayKey = toLocalDateKey(new Date())
  const events = useMemo<CalendarEvent[]>(() => projects.flatMap(project => [
    ...project.tasks.map(task => ({ id:`task-${project.id}-${task.id}`,date:task.due,title:task.title,subtitle:project.name,projectId:project.id,color:project.color,type:'task' as const,completed:task.status==='Tamamlandı' })),
    ...project.tasks.flatMap(task => (task.subtasks ?? []).filter(item => item.due).map(item => ({ id:`checklist-${project.id}-${task.id}-${item.id}`,date:item.due!,title:item.title,subtitle:language==='tr'?`${task.title} · ${item.assignee?`Sorumlu ${item.assignee}`:'Alt adım'}`:`${task.title} · ${item.assignee?`Assigned ${item.assignee}`:'Checklist item'}`,projectId:project.id,color:project.color,type:'checklist' as const,completed:item.completed }))),
    { id:`project-${project.id}`,date:project.deadline,title:project.name,subtitle:language==='tr'?'Proje teslimi':'Project deadline',projectId:project.id,color:project.color,type:'project' as const,completed:project.status==='Tamamlandı' },
    ...reviewRounds.filter(round => round.projectId === project.id).map(round => ({ id:`review-${round.id}`,date:round.dueDate,title:round.title,subtitle:language==='tr'?`Müşteri incelemesi · ${round.status}`:`Client review · ${round.status}`,projectId:project.id,color:project.color,type:'review' as const,completed:round.status==='Onaylandı' })),
  ]),[projects,language,reviewRounds])
  const visibleEvents = events.filter(event => filter==='all'||(filter==='tasks'?event.type==='task':filter==='projects'?event.type==='project':filter==='reviews'?event.type==='review':event.type==='checklist'))
  const monthKey = `${month.getFullYear()}-${String(month.getMonth()+1).padStart(2,'0')}`
  const monthEvents = visibleEvents.filter(event=>event.date.startsWith(monthKey))
  const offset=(new Date(month.getFullYear(),month.getMonth(),1).getDay()+6)%7
  const daysInMonth=new Date(month.getFullYear(),month.getMonth()+1,0).getDate()
  const cellCount=Math.ceil((offset+daysInMonth)/7)*7
  const calendarDays=Array.from({length:cellCount},(_,index)=>{const date=new Date(month.getFullYear(),month.getMonth(),index-offset+1);return{date,key:toLocalDateKey(date),inMonth:date.getMonth()===month.getMonth()}})
  const selectedEvents=visibleEvents.filter(event=>event.date===selectedDate).sort((a,b)=>Number(a.completed)-Number(b.completed))
  const monthTasks=monthEvents.filter(event=>event.type==='task')
  const monthProjects=monthEvents.filter(event=>event.type==='project')
  const monthReviews=monthEvents.filter(event=>event.type==='review')
  const completedMonthTasks=monthTasks.filter(event=>event.completed).length
  const moveMonth=(step:number)=>{const next=new Date(month.getFullYear(),month.getMonth()+step,1);setMonth(next);setSelectedDate(toLocalDateKey(next))}
  const prettyDate=(key:string,options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(locale,options).format(new Date(`${key}T12:00:00`))
  const weekdays=language==='tr'?['Pzt','Sal','Çar','Per','Cum','Cmt','Paz']:['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
  return <div className="page-content calendar-page">
    <div className="page-heading calendar-heading"><div><div className="eyebrow">{language==='tr'?'PLANLAMA ALANI':'PLANNING SPACE'}</div><h1>{language==='tr'?'Takvim':'Calendar'}</h1><p>{language==='tr'?'Görevlerini ve proje teslimlerini tek bir görünümde takip et.':'Track tasks and project deadlines in one place.'}</p></div><Link to="/projects/new" className="button button-primary"><Plus size={16}/>{language==='tr'?'Proje oluştur':'Create project'}</Link></div>
    <div className="calendar-metrics"><div className="calendar-metric"><span className="calendar-metric-icon mint"><CheckCircle2 size={16}/></span><span><b>{monthTasks.length}</b><small>{language==='tr'?'Bu ay görev':'Tasks this month'}</small></span></div><div className="calendar-metric"><span className="calendar-metric-icon peach"><CalendarDays size={16}/></span><span><b>{monthProjects.length}</b><small>{language==='tr'?'Proje teslimi':'Project deadlines'}</small></span></div><div className="calendar-metric"><span className="calendar-metric-icon lilac"><Send size={16}/></span><span><b>{monthReviews.length}</b><small>{language==='tr'?'Müşteri incelemesi':'Client reviews'}</small></span></div><div className="calendar-metric"><span className="calendar-metric-icon lilac"><Check size={16}/></span><span><b>{completedMonthTasks}/{monthTasks.length}</b><small>{language==='tr'?'Tamamlanan görev':'Tasks completed'}</small></span></div></div>
    <section className="panel calendar-shell"><div className="calendar-toolbar"><div className="calendar-month-nav"><button className="subtle-icon" onClick={()=>moveMonth(-1)} aria-label={language==='tr'?'Önceki ay':'Previous month'}><ArrowLeft size={15}/></button><h2>{new Intl.DateTimeFormat(locale,{month:'long',year:'numeric'}).format(month)}</h2><button className="subtle-icon" onClick={()=>moveMonth(1)} aria-label={language==='tr'?'Sonraki ay':'Next month'}><ArrowRight size={15}/></button><button className="calendar-today" onClick={()=>{const now=new Date();setMonth(new Date(now.getFullYear(),now.getMonth(),1));setSelectedDate(toLocalDateKey(now))}}>{language==='tr'?'Bugün':'Today'}</button></div><div className="calendar-filters" role="group" aria-label={language==='tr'?'Takvim filtresi':'Calendar filter'}><button className={filter==='all'?'selected':''} onClick={()=>setFilter('all')}>{language==='tr'?'Tümü':'All'}</button><button className={filter==='tasks'?'selected':''} onClick={()=>setFilter('tasks')}>{language==='tr'?'Görevler':'Tasks'}</button><button className={filter==='checklists'?'selected':''} onClick={()=>setFilter('checklists')}>{language==='tr'?'Alt adımlar':'Checklist'}</button><button className={filter==='projects'?'selected':''} onClick={()=>setFilter('projects')}>{language==='tr'?'Projeler':'Projects'}</button><button className={filter==='reviews'?'selected':''} onClick={()=>setFilter('reviews')}>{language==='tr'?'İncelemeler':'Reviews'}</button></div></div>
      <div className="calendar-workspace"><div className="month-grid-wrap"><div className="month-grid">{weekdays.map(day=><div className="month-weekday" key={day}>{day}</div>)}{calendarDays.map(({date,key,inMonth})=>{const dayEvents=visibleEvents.filter(event=>event.date===key);return <div className={`month-day ${inMonth?'':'outside-month'} ${key===todayKey?'is-today':''} ${key===selectedDate?'is-selected':''}`} key={key} onClick={()=>setSelectedDate(key)}><div className="month-day-number"><span>{date.getDate()}</span>{dayEvents.length>0&&<i>{dayEvents.length}</i>}</div><div className="month-day-events">{dayEvents.slice(0,3).map(event=><button key={event.id} className={`month-event ${event.type==='project'?'event-project':event.type==='review'?'event-review':event.type==='checklist'?'event-checklist':'event-task'} ${event.completed?'event-complete':''}`} title={`${event.title} · ${event.subtitle}`} onClick={e=>{e.stopPropagation();navigate(event.type==='task'||event.type==='checklist'?`/projects/${event.projectId}/board`:event.type==='review'?'/reviews':`/projects/${event.projectId}`)}}><i className={`project-dot ${event.color}`}/><span>{event.title}</span></button>)}{dayEvents.length>3&&<small className="month-event-more">+{dayEvents.length-3} {language==='tr'?'daha':'more'}</small>}</div></div>})}</div></div>
        <aside className="calendar-agenda"><div className="calendar-agenda-head"><div className="eyebrow">{language==='tr'?'GÜNÜN AJANDASI':'DAY AGENDA'}</div><h3>{prettyDate(selectedDate,{weekday:'long',day:'numeric',month:'long'})}</h3><span>{selectedEvents.length} {language==='tr'?'kayıt':'items'}</span></div>{selectedEvents.length?<div className="calendar-agenda-list">{selectedEvents.map(event=><button className="calendar-agenda-item" key={event.id} onClick={()=>navigate(event.type==='task'||event.type==='checklist'?`/projects/${event.projectId}/board`:event.type==='review'?'/reviews':`/projects/${event.projectId}`)}><span className={`agenda-type-dot ${event.type==='project'?'agenda-project':''} ${event.type==='review'?'agenda-review':''} ${event.type==='checklist'?'agenda-checklist':''} ${event.completed?'agenda-complete':''}`}><i className={`project-dot ${event.color}`}/></span><span><b>{event.title}</b><small>{event.subtitle}</small><small>{event.type==='project'?(language==='tr'?'Proje teslimi':'Project deadline'):event.type==='review'?(language==='tr'?'Müşteri incelemesi':'Client review'):event.type==='checklist'?(language==='tr'?'Alt adım teslimi':'Checklist due'):event.completed?(language==='tr'?'Tamamlandı':'Completed'):(language==='tr'?'Görev teslimi':'Task due')}</small></span><ArrowUpRight size={14}/></button>)}</div>:<div className="calendar-agenda-empty"><CalendarDays size={19}/><b>{language==='tr'?'Bu gün için kayıt yok':'Nothing scheduled'}</b><span>{language==='tr'?'Başka bir gün seç veya yeni bir görev oluştur.':'Select another day or add a task.'}</span></div>}<Link to="/projects" className="calendar-agenda-link">{language==='tr'?'Tüm projeler':'All projects'} <ArrowRight size={14}/></Link></aside>
      </div><div className="calendar-legend"><span><i className="legend-task"/>{language==='tr'?'Görev teslimi':'Task due'}</span><span><i className="legend-checklist"/>{language==='tr'?'Alt adım teslimi':'Checklist due'}</span><span><i className="legend-project"/>{language==='tr'?'Proje teslimi':'Project deadline'}</span><span><i className="legend-review"/>{language==='tr'?'Müşteri incelemesi':'Client review'}</span><span><i className="legend-done"/>{language==='tr'?'Tamamlandı':'Completed'}</span></div></section>
  </div>
}

function StatCard({ label, value, note, trend, icon, className }: { label: string; value: string; note: string; trend: ReactNode; icon: ReactNode; className: string }) {
  return <div className={`stat-card ${className}`}><div className="stat-top"><span className="stat-icon">{icon}</span><span className="stat-trend">{trend}</span></div><div className="stat-value">{value}</div><div className="stat-label">{label}</div><div className="stat-note">{note}</div></div>
}

function ProjectRow({ project, onClick }: { project: Project; onClick: () => void }) {
  const pct = projectProgress(project)
  return <button className="project-row" onClick={onClick}><div className={`project-art ${project.color}`}><span className="art-shape art-shape-a" /><span className="art-shape art-shape-b" /><span className="art-initial">{project.name.slice(0, 1)}</span></div><div className="project-row-main"><div className="project-title-line"><b>{project.name}</b><StatusPill status={project.status} /></div><span>{project.client} <i>·</i> {project.category}</span><div className="progress-wrap"><div className="progress-track"><div className={`progress-fill ${project.color}`} style={{ width: `${pct}%` }} /></div><span>{pct}%</span></div></div><div className="project-row-end"><div className="avatar-stack">{team.slice(0, 2).map((person, i) => <span key={person.initials} style={{ backgroundColor: avatarColors[i] }}>{person.initials}</span>)}</div><span className="project-row-arrow"><ArrowUpRight size={17} /></span></div></button>
}

function StatusPill({ status }: { status: ProjectStatus | TaskStatus }) { const { t } = usePreferences(); const kind = status === 'Tamamlandı' ? 'done' : status === 'Planlama' || status === 'Yapılacak' ? 'planned' : 'progress'; const key = status === 'Planlama' ? 'status.planning' : status === 'Devam ediyor' ? 'status.progress' : status === 'Tamamlandı' ? 'status.done' : 'status.todo'; return <span className={`status-pill ${kind}`}><i />{t(key)}</span> }
function EmptyState({ title, text }: { title: string; text: string }) { return <div className="empty-state"><span><Sparkles size={19} /></span><b>{title}</b><p>{text}</p></div> }

function ProjectsPage({ projects }: { projects: Project[] }) {
  const { t } = usePreferences()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'Tümü' | ProjectStatus>('Tümü')
  const [sort, setSort] = useState('updated')
  const filtered = useMemo(() => [...projects].filter(p => (filter === 'Tümü' || p.status === filter) && `${p.name} ${p.client} ${p.category}`.toLowerCase().includes(query.toLowerCase())).sort((a,b) => sort === 'name' ? a.name.localeCompare(b.name, 'tr') : sort === 'deadline-desc' ? b.deadline.localeCompare(a.deadline) : sort === 'updated' ? b.updatedAt.localeCompare(a.updatedAt) : a.deadline.localeCompare(b.deadline)), [projects, filter, query, sort])
  return <div className="page-content projects-page"><PageHeading eyebrow={t('projects.archive')} title={t('projects.title')} description={t('projects.subtitle')} action={<Link to="/projects/new" className="button button-primary"><Plus size={17} />{t('projects.new')}</Link>} />
    <div className="project-controls"><div className="filter-tabs">{(['Tümü', 'Devam ediyor', 'Planlama', 'Tamamlandı'] as const).map(v => { const label = v === 'Tümü' ? t('projects.all') : v === 'Devam ediyor' ? t('status.progress') : v === 'Planlama' ? t('status.planning') : t('status.done'); return <button key={v} className={filter === v ? 'selected' : ''} onClick={() => setFilter(v)}>{label}<span>{v === 'Tümü' ? projects.length : projects.filter(p => p.status === v).length}</span></button>})}</div><div className="project-list-tools"><label className="list-search"><Search size={16} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder={t('projects.search')} /></label><label className="sort-select"><span>{t('projects.sort')}</span><select aria-label={t('projects.sort')} value={sort} onChange={e => setSort(e.target.value)}><option value="updated">{t('projects.updated')}</option><option value="deadline-asc">{t('projects.deadlineNear')}</option><option value="deadline-desc">{t('projects.deadlineFar')}</option><option value="name">{t('projects.nameAZ')}</option></select></label></div></div>
    {filtered.length ? <div className="project-cards">{filtered.map(p => <ProjectCard key={p.id} project={p} />)}</div> : <div className="panel no-results"><EmptyState title="Burada henüz bir şey yok" text={query ? 'Farklı bir arama yapmayı deneyebilirsin.' : 'Bu filtreye uyan proje bulunamadı.'} />{!query && <Link to="/projects/new" className="button button-primary"><Plus size={16} />İlk projeyi oluştur</Link>}</div>}
    <footer className="page-footer"><span><b>{filtered.length}</b> {t('projects.shown')}</span><span>piksel studio <i>✳</i> 2026</span></footer>
  </div>
}

function ProjectCard({ project }: { project: Project }) {
  const pct = projectProgress(project)
  return <Link to={`/projects/${project.id}`} className="project-card"><div className={`card-cover ${project.color}`}><span className="cover-orbit" /><span className="cover-orbit cover-orbit-two" /><span className="cover-title">{project.name.split(' ').map(word => <b key={word}>{word}</b>)}</span><span className="cover-tag">{project.category}</span><span className="cover-index">{project.name.slice(0, 2).toUpperCase()}</span></div><div className="project-card-body"><div className="project-card-top"><StatusPill status={project.status} /><span className="project-card-open"><ArrowUpRight size={17} /></span></div><h3>{project.name}</h3><p>{project.client}</p><div className="project-card-progress"><div className="progress-track"><div className={`progress-fill ${project.color}`} style={{ width: `${pct}%` }} /></div><span>{pct}%</span></div><div className="project-card-meta"><span><CalendarDays size={14} />{fmt(project.deadline)}</span><span>{project.tasks.length} görev</span></div></div></Link>
}

const categories = ['Marka kimliği', 'Dijital ürün', 'Web tasarımı', 'Kampanya', 'İllüstrasyon', 'Diğer']
const colors = ['coral', 'blue', 'green', 'purple']
type FormErrors = Partial<Record<'name' | 'client' | 'deadline' | 'description', string>>
function NewProject({ onCreated }: { onCreated: (project: Project) => Promise<void> }) {
  const navigate = useNavigate()
  const [name, setName] = useState(''); const [client, setClient] = useState(''); const [category, setCategory] = useState('Marka kimliği'); const [deadline, setDeadline] = useState(''); const [description, setDescription] = useState(''); const [color, setColor] = useState('coral')
  const [errors, setErrors] = useState<FormErrors>({}); const [saving, setSaving] = useState(false); const [formError, setFormError] = useState('')
  const validate = () => { const next: FormErrors = {}; if (name.trim().length < 3) next.name = 'Proje adı en az 3 karakter olmalı.'; if (client.trim().length < 2) next.client = 'Müşteri adını ekle.'; if (!deadline) next.deadline = 'Bir teslim tarihi seç.'; else if (deadline < new Date().toISOString().slice(0, 10)) next.deadline = 'Teslim tarihi bugün veya daha sonrası olmalı.'; if (description.trim().length > 0 && description.trim().length < 12) next.description = 'Açıklama yazacaksan en az 12 karakter olmalı.'; setErrors(next); return Object.keys(next).length === 0 }
  const submit = async (event: FormEvent) => { event.preventDefault(); setFormError(''); if (!validate()) { setFormError('Bazı alanları kontrol et, sonra tekrar deneyelim.'); return } setSaving(true); try { const p = await api.createProject({ name: name.trim(), client: client.trim(), category, deadline, description: description.trim(), color, status: 'Planlama' as ProjectStatus }); await onCreated(p); navigate(`/projects/${p.id}`) } catch { setFormError('Proje kaydedilemedi. Tekrar deneyebilir misin?') } finally { setSaving(false) } }
  return <div className="page-content form-page"><Link to="/projects" className="back-link"><ArrowLeft size={16} /> Projelere dön</Link><PageHeading eyebrow="YENİ BİR FİKİR" title="Proje oluştur" description="İyi fikirler, iyi bir başlangıcı hak eder." />
    <form className="new-project-layout" onSubmit={submit} noValidate><section className="panel project-form"><div className="form-section-title"><span className="form-step">01</span><div><h2>Proje detayları</h2><p>Önce bu projenin kim olduğunu tanıyalım.</p></div></div><div className="form-field"><label htmlFor="project-name">Proje adı <span>*</span></label><input id="project-name" autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="Örn. Minoa Coffee" aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined} />{errors.name && <small id="name-error" className="field-error">{errors.name}</small>}</div><div className="form-two-cols"><div className="form-field"><label htmlFor="client-name">Müşteri / marka <span>*</span></label><input id="client-name" value={client} onChange={e => setClient(e.target.value)} placeholder="Örn. Minoa Roastery" aria-invalid={!!errors.client} />{errors.client && <small className="field-error">{errors.client}</small>}</div><div className="form-field"><label htmlFor="category">Proje türü</label><div className="select-wrap"><select id="category" value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select><ChevronDown size={16} /></div></div></div><div className="form-two-cols"><div className="form-field"><label htmlFor="deadline">Teslim tarihi <span>*</span></label><input id="deadline" type="date" value={deadline} min={new Date().toISOString().slice(0, 10)} onChange={e => setDeadline(e.target.value)} aria-invalid={!!errors.deadline} />{errors.deadline && <small className="field-error">{errors.deadline}</small>}</div><div className="form-field"><label>Proje rengi</label><div className="color-options">{colors.map(c => <button type="button" key={c} aria-label={`${c} rengini seç`} aria-pressed={color === c} onClick={() => setColor(c)} className={`color-choice ${c} ${color === c ? 'chosen' : ''}`}>{color === c && <Check size={14} />}</button>)}</div></div></div><div className="form-field"><label htmlFor="description">Kısa açıklama <span className="optional">İsteğe bağlı</span></label><textarea id="description" rows={4} maxLength={240} value={description} onChange={e => setDescription(e.target.value)} placeholder="Bu projeyi özel kılan şeyi birkaç cümleyle anlat..." aria-invalid={!!errors.description} /><div className="field-foot">{errors.description ? <small className="field-error">{errors.description}</small> : <span>Ekibin için kısa bir not bırak.</span>}<span>{description.length}/240</span></div></div>{formError && <div className="form-error" role="alert"><CircleHelp size={16} />{formError}</div>}<div className="form-actions"><Link to="/projects" className="button button-quiet">Vazgeç</Link><button className="button button-primary" disabled={saving}>{saving ? <><LoaderCircle className="spin" size={16} />Kaydediliyor...</> : <>Projeyi oluştur <ArrowRight size={16} /></>}</button></div></section>
      <aside className="form-aside"><div className="panel preview-panel"><div className="eyebrow">CANLI ÖNİZLEME</div><div className={`preview-art ${color}`}><span className="preview-orbit" /><span className="preview-letter">{name.trim().slice(0, 1) || '✳'}</span><span className="preview-preview-label">PROJE KAPAĞI</span></div><div className="preview-info"><StatusPill status="Planlama" /><h3>{name.trim() || 'Proje adı'}</h3><p>{client.trim() || 'Müşteri / marka'}</p><div><span>{category}</span>{deadline && <span><CalendarDays size={13} />{fmt(deadline)}</span>}</div></div></div><div className="form-aside-note"><Sparkles size={17} /><span><b>Başlangıç noktası.</b> Projeyi oluşturduktan sonra görevlerini ve ekibini ekleyebilirsin.</span></div></aside>
    </form></div>
}

function ProjectDetail({ projects, onTaskUpdated, onProjectUpdated, onProjectDeleted, notify }: { projects: Project[]; onTaskUpdated: (name: string) => Promise<void>; onProjectUpdated: (name: string) => Promise<void>; onProjectDeleted: (name: string) => Promise<void>; notify: (message: string, type?: Toast['type']) => void }) {
  const { id = '' } = useParams(); const navigate = useNavigate(); const [project, setProject] = useState<Project | undefined>(); const [loading, setLoading] = useState(true); const [savingTask, setSavingTask] = useState<string | null>(null); const [editOpen,setEditOpen]=useState(false);const [deleteOpen,setDeleteOpen]=useState(false);const [savingProject,setSavingProject]=useState(false)
  useEffect(() => { let live = true; setLoading(true); api.getProject(id).then(p => { if (live) setProject(p) }).finally(() => { if (live) setLoading(false) }); return () => { live = false } }, [id, projects])
  const updateTask = async (taskId: string, status: TaskStatus, title: string) => { if (!project) return; setSavingTask(taskId); try { const next = await api.updateTask(project.id, taskId, status); setProject(next); await onTaskUpdated(title) } catch { notify('Görev güncellenemedi. Tekrar dene.', 'error') } finally { setSavingTask(null) } }
  const updateProject = async (changes: Omit<Project,'id'|'tasks'|'updatedAt'>) => { if(!project)return;setSavingProject(true);try{const next=await api.updateProject(project.id,changes);setProject(next);setEditOpen(false);await onProjectUpdated(next.name)}catch{notify('Proje kaydedilemedi. Tekrar deneyebilirsin.','error')}finally{setSavingProject(false)} }
  const removeProject = async () => { if(!project)return;setSavingProject(true);try{await api.deleteProject(project.id);await onProjectDeleted(project.name);navigate('/projects')}catch{notify('Proje silinemedi. Tekrar deneyebilirsin.','error')}finally{setSavingProject(false)} }
  if (loading) return <div className="loading-screen"><LoaderCircle className="spin" size={23} />Proje açılıyor...</div>
  if (!project) return <NotFound />
  const pct = projectProgress(project)
  return <div className="page-content detail-page"><Link to="/projects" className="back-link"><ArrowLeft size={16} /> Tüm projeler</Link><section className={`detail-hero ${project.color}`}><div className="detail-hero-pattern"><span /><span /><span /></div><div className="detail-hero-actions"><button className="detail-hero-action" onClick={()=>setEditOpen(true)}><Pencil size={14}/><span>Projeyi düzenle</span></button><button className="detail-hero-action danger" onClick={()=>setDeleteOpen(true)}><Trash2 size={14}/><span>Projeyi sil</span></button></div><div className="detail-hero-content"><div className="detail-hero-top"><span className="detail-category">{project.category}</span><StatusPill status={project.status} /></div><h1>{project.name}</h1><p>{project.description || `${project.client} için yaratıcı stüdyo projesi.`}</p><div className="detail-hero-bottom"><span><Users size={15} /> {project.client}</span><span><CalendarDays size={15} /> Teslim {fmt(project.deadline)}</span><span><Activity size={15} /> %{pct} tamamlandı</span></div></div><div className="detail-hero-stamp">P<span>✳</span></div></section>
    <section className="detail-summary"><div><span>TOPLAM GÖREV</span><b>{project.tasks.length.toString().padStart(2, '0')}</b></div><div><span>TAMAMLANAN</span><b>{project.tasks.filter(t => t.status === 'Tamamlandı').length.toString().padStart(2, '0')}</b></div><div className="detail-progress-summary"><span>PROJE İLERLEMESİ <b>%{pct}</b></span><div className="progress-track"><div className={`progress-fill ${project.color}`} style={{ width: `${pct}%` }} /></div></div><div className="detail-summary-date"><span>TESLİM TARİHİ</span><b>{fmt(project.deadline)}</b></div></section>
    <Link to={`/projects/${project.id}/charter`} className="charter-prompt"><span className="charter-prompt-icon"><Sparkles size={18}/></span><span><b>Proje pusulası</b><small>Hedefi, kitleyi ve başarı ölçütünü ekiple aynı sayfada tut.</small></span><span className="charter-prompt-action">{project.tasks.length ? 'Brief’i aç' : 'Başlangıcı netleştir'} <ArrowRight size={14}/></span></Link>
    <Link to={`/projects/${project.id}/decisions`} className="charter-prompt decision-prompt"><span className="charter-prompt-icon"><FileText size={18}/></span><span><b>Karar günlüğü</b><small>Kapsam değişikliklerini gerekçesi, sorumlusu ve etkilenen görevleriyle kaydet.</small></span><span className="charter-prompt-action">Kararları gör <ArrowRight size={14}/></span></Link>
    <section className="panel detail-tasks"><div className="section-heading"><div><div className="eyebrow">İŞ PLANI</div><h2>Görevler <span className="heading-count">{project.tasks.length}</span></h2></div><div className="detail-task-actions"><span className="task-edit-hint"><CheckCircle2 size={14} /> Durumunu değiştirmek için göreve tıkla</span><button className="button button-primary board-open-button" onClick={() => navigate(`/projects/${project.id}/board`)}><FolderKanban size={14} />Görev panosunu aç</button></div></div>
      {project.tasks.length ? <div className="detail-task-list">{project.tasks.map((task, i) => <div className="detail-task-row" key={task.id}><button className={`task-complete ${task.status === 'Tamamlandı' ? 'is-complete' : ''}`} aria-label={`${task.title}: durumunu değiştir`} disabled={savingTask === task.id} onClick={() => void updateTask(task.id, task.status === 'Tamamlandı' ? 'Yapılacak' : 'Tamamlandı', task.title)}>{savingTask === task.id ? <LoaderCircle className="spin" size={15} /> : task.status === 'Tamamlandı' ? <Check size={15} /> : null}</button><span className={`detail-task-title ${task.status === 'Tamamlandı' ? 'struck' : ''}`}>{task.title}</span><span className="detail-task-assignee"><i style={{ backgroundColor: avatarColors[i % avatarColors.length] }}>{task.assignee}</i>{team.find(x => x.initials === task.assignee)?.name || task.assignee}</span><span className="detail-task-due">{fmt(task.due)}</span><select className="task-status-select" aria-label={`${task.title} durumu`} value={task.status} disabled={savingTask === task.id} onChange={e => void updateTask(task.id, e.target.value as TaskStatus, task.title)}><option>Yapılacak</option><option>Devam ediyor</option><option>Tamamlandı</option></select></div>)}</div> : <div className="no-tasks"><EmptyState title="İlk görevine hazır" text="Burada proje adımlarını planlayabilirsin." /><button className="button button-quiet" onClick={() => notify('Görev ekleme alanı yakında!', 'success')}><Plus size={15} />Görev ekle</button></div>}
    </section><footer className="page-footer"><span>Son güncelleme <b>{new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' }).format(new Date(project.updatedAt))}</b></span><span>piksel studio <i>✳</i> 2026</span></footer>{editOpen&&<ProjectEditModal project={project} saving={savingProject} onClose={()=>setEditOpen(false)} onSave={changes=>void updateProject(changes)}/ >}{deleteOpen&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setDeleteOpen(false)}}><section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-project-title"><button className="modal-close" onClick={()=>setDeleteOpen(false)} aria-label="Kapat"><X size={17}/></button><span className="confirm-icon"><Trash2 size={19}/></span><h2 id="delete-project-title">Projeyi kalıcı olarak silelim mi?</h2><p>“{project.name}” projesi ve içindeki tüm görevler kaldırılacak. Bu işlem geri alınamaz.</p><div className="modal-actions"><button className="button button-quiet" onClick={()=>setDeleteOpen(false)}>Vazgeç</button><button className="button button-danger" disabled={savingProject} onClick={()=>void removeProject()}>{savingProject?<LoaderCircle className="spin" size={15}/>:<Trash2 size={15}/>}Projeyi sil</button></div></section></div>}</div>
}

function ProjectEditModal({project,saving,onClose,onSave}:{project:Project;saving:boolean;onClose:()=>void;onSave:(changes:Omit<Project,'id'|'tasks'|'updatedAt'>)=>void}){
  const [name,setName]=useState(project.name);const [client,setClient]=useState(project.client);const [category,setCategory]=useState(project.category);const [deadline,setDeadline]=useState(project.deadline);const [description,setDescription]=useState(project.description);const [color,setColor]=useState(project.color);const [status,setStatus]=useState<ProjectStatus>(project.status);const [error,setError]=useState('')
  const submit=(event:FormEvent)=>{event.preventDefault();setError('');if(name.trim().length<3){setError('Proje adı en az 3 karakter olmalı.');return}if(client.trim().length<2){setError('Müşteri adını ekle.');return}if(!deadline){setError('Teslim tarihi seç.');return}if(description.trim().length>0&&description.trim().length<12){setError('Açıklama yazacaksan en az 12 karakter olmalı.');return}onSave({name:name.trim(),client:client.trim(),category,color,status,deadline,description:description.trim()})}
  return <div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)onClose()}}><form className="project-edit-modal" onSubmit={submit} noValidate><div className="modal-top"><div><div className="eyebrow">PROJE AYARLARI</div><h2>Projeyi düzenle</h2></div><button type="button" className="modal-close" onClick={onClose} aria-label="Kapat"><X size={17}/></button></div><div className="form-field"><label htmlFor="edit-project-name">Proje adı <span>*</span></label><input id="edit-project-name" autoFocus value={name} onChange={event=>setName(event.target.value)}/></div><div className="project-edit-grid"><div className="form-field"><label htmlFor="edit-client">Müşteri / marka <span>*</span></label><input id="edit-client" value={client} onChange={event=>setClient(event.target.value)}/></div><div className="form-field"><label htmlFor="edit-category">Proje türü</label><select id="edit-category" value={category} onChange={event=>setCategory(event.target.value)}>{categories.map(item=><option key={item}>{item}</option>)}</select></div></div><div className="project-edit-grid"><div className="form-field"><label htmlFor="edit-deadline">Teslim tarihi <span>*</span></label><input id="edit-deadline" type="date" min={new Date().toISOString().slice(0,10)} value={deadline} onChange={event=>setDeadline(event.target.value)}/></div><div className="form-field"><label htmlFor="edit-status">Proje durumu</label><select id="edit-status" value={status} onChange={event=>setStatus(event.target.value as ProjectStatus)}><option>Planlama</option><option>Devam ediyor</option><option>Tamamlandı</option></select></div></div><div className="form-field"><label htmlFor="edit-description">Kısa açıklama</label><textarea id="edit-description" rows={3} maxLength={240} value={description} onChange={event=>setDescription(event.target.value)} placeholder="Proje hakkında kısa bilgi"/><div className="field-foot"><span>{description.length}/240</span></div></div><div className="form-field"><label>Proje rengi</label><div className="color-options">{colors.map(item=><button type="button" key={item} aria-label={`${item} rengini seç`} aria-pressed={color===item} onClick={()=>setColor(item)} className={`color-choice ${item} ${color===item?'chosen':''}`}>{color===item&&<Check size={14}/>}</button>)}</div></div>{error&&<div className="form-error" role="alert"><CircleHelp size={15}/>{error}</div>}<div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Vazgeç</button><button className="button button-primary" disabled={saving}>{saving?<><LoaderCircle className="spin" size={15}/>Kaydediliyor...</>:<>Değişiklikleri kaydet <Check size={15}/></>}</button></div></form></div>
}

function SearchDialog({ projects, onClose }: { projects: Project[]; onClose: () => void }) {
  const [query, setQuery] = useState(''); const navigate = useNavigate(); const results = projects.filter(p => `${p.name} ${p.client} ${p.category}`.toLowerCase().includes(query.toLowerCase())).slice(0, 5)
  useEffect(() => { const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler) }, [onClose])
  return <div className="search-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}><div className="search-dialog"><div className="search-dialog-input"><Search size={19} /><input autoFocus placeholder="Projelerde ara..." value={query} onChange={e => setQuery(e.target.value)} /><kbd>ESC</kbd></div><div className="search-results"><span className="search-result-label">{query ? 'ARAMA SONUÇLARI' : 'HIZLI ERİŞİM'}</span>{results.map(p => <button key={p.id} onClick={() => { navigate(`/projects/${p.id}`); onClose() }}><span className={`project-dot ${p.color}`} /><span><b>{p.name}</b><small>{p.client} · {p.category}</small></span><ArrowUpRight size={16} /></button>)}{!results.length && <div className="search-empty">Eşleşen proje bulunamadı.</div>}{!query && <button className="search-all" onClick={() => { navigate('/projects'); onClose() }}><Command size={15} />Tüm projeleri görüntüle <ArrowRight size={15} /></button>}</div></div></div>
}

function NotFound() { return <div className="page-content not-found"><span className="not-found-mark">✳</span><div className="eyebrow">404 · BURADA DEĞİL</div><h1>Bu sayfa biraz<br />kaybolmuş.</h1><p>Aradığın yeri bulamadık. Beraber ana sayfaya dönelim.</p><Link to="/" className="button button-primary"><ArrowLeft size={16} />Genel bakışa dön</Link></div> }

export default App
