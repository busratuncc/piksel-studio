import { useMemo, useState } from 'react'
import { GitBranch, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Project } from './types'
import { simulateTaskCompletion } from './completionImpact'
import { usePreferences } from './preferences'
import './completionImpact.css'

export function CompletionImpactPanel({ project }: { project: Project }) {
  const en = usePreferences().language === 'en'
  const [selected, setSelected] = useState<string[]>([])
  const open = project.tasks.filter(task => task.status !== 'Tamamlandı')
  const validSelection = selected.filter(id => open.some(task => task.id === id))
  const result = useMemo(() => simulateTaskCompletion(project.tasks, validSelection), [project.tasks, validSelection])
  const toggle = (id: string) => setSelected(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])
  const title = (id: string) => project.tasks.find(task => task.id === id)?.title ?? id
  return <details className="completion-impact">
    <summary><GitBranch size={15}/>{en ? 'Simulate task completion' : 'Görev bitişini simüle et'}</summary>
    <p>{en ? 'Select tasks to see which work could become ready. The project is unchanged.' : 'Hangi işlerin açılabileceğini görmek için görev seç. Proje kayıtları değişmez.'}</p>
    {!open.length ? <p>{en ? 'No open tasks.' : 'Açık görev yok.'}</p> : <>
      <fieldset><legend>{en ? 'Assume these tasks finish' : 'Tamamlandığını varsay'}</legend>
        {open.map(task => <label key={task.id}><input type="checkbox" checked={validSelection.includes(task.id)} onChange={() => toggle(task.id)}/><span>{task.title}</span></label>)}
      </fieldset>
      {validSelection.length > 0 && <div className="completion-results" aria-live="polite">
        <div><b>{en ? 'Feasible completion order' : 'Mümkün tamamlanma sırası'}</b>
          {result.waves.length ? <ol>{result.waves.map((wave, index) => <li key={index}>{wave.map(title).join(' · ')}</li>)}</ol> : <p>{en ? 'No selected task can finish yet.' : 'Seçilen görevler henüz tamamlanabilir değil.'}</p>}
        </div>
        <div><b>{en ? 'Newly ready' : 'Yeni açılan işler'} · {result.newlyReady.length}</b>
          {result.newlyReady.length ? <ul>{result.newlyReady.map(task => <li key={task.id}><Link to={`/projects/${encodeURIComponent(project.id)}/board?task=${encodeURIComponent(task.id)}`}>{task.title}</Link></li>)}</ul> : <p>{en ? 'None in this scenario.' : 'Bu senaryoda yok.'}</p>}
        </div>
        {result.unable.length > 0 && <div className="completion-warning"><b>{en ? 'Selected tasks still blocked' : 'Seçili görevler hâlâ engelli'}</b>
          <ul>{result.unable.map(task => <li key={task.id}>{task.title}</li>)}</ul><p>{en ? 'Check their prerequisites or missing links.' : 'Ön koşulları veya eksik bağlantıları kontrol et.'}</p></div>}
        {result.stillBlocked.length > 0 && <div><b>{en ? 'Partially affected work' : 'Etkilenen, hâlâ bekleyen işler'}</b>
          <ul>{result.stillBlocked.map(({ task, blockers }) => <li key={task.id}>{task.title} · {en ? 'Waiting for' : 'Bekliyor'} {blockers.join(', ')}</li>)}</ul></div>}
        <button type="button" className="completion-reset" onClick={() => setSelected([])}><RotateCcw size={13}/>{en ? 'Reset simulation' : 'Simülasyonu sıfırla'}</button>
      </div>}
    </>}
  </details>
}
