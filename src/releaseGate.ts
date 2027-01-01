import type { Project, ProjectDecision } from './types'
import type { QualityCheck } from './qaUtils'
import type { ReviewRound } from './reviewUtils'
import { reviewedShortlist } from './assetReview'

export type GateStatus = 'ready' | 'attention' | 'untracked'
export type GateRow = { id: string; title: string; detail: string; status: GateStatus; href: string }
type GateInput = { project: Project; checks: QualityCheck[]; reviews: ReviewRound[]; decisions: ProjectDecision[]; en?: boolean }

export function buildReleaseGate({ project, checks, reviews, decisions, en = false }: GateInput): GateRow[] {
  const t = (tr: string, english: string) => en ? english : tr
  const id = encodeURIComponent(project.id)
  const row = (key: string, title: string, href: string, total: number, done: number): GateRow => ({
    id: key, title, href,
    status: !total ? 'untracked' : done === total ? 'ready' : 'attention',
    detail: !total ? t('Henüz kayıt yok', 'No records yet') : t(`${done} / ${total} tamamlandı`, `${done} / ${total} complete`),
  })
  const tasks = project.tasks
  const quality = checks.filter(item => item.projectId === project.id)
  const clientReviews = reviews.filter(item => item.projectId === project.id)
  const projectDecisions = decisions.filter(item => item.projectId === project.id)
  const scenes = project.storyboard ?? []
  const rows = [
    row('tasks', t('Görevler', 'Tasks'), `/projects/${id}/board`, tasks.length, tasks.filter(task => task.status === 'Tamamlandı').length),
    row('quality', t('Kalite kontrolleri', 'Quality checks'), `/quality?project=${id}`, quality.length, quality.filter(item => item.completed).length),
    row('reviews', t('Müşteri incelemeleri', 'Client reviews'), `/reviews?project=${id}`, clientReviews.length, clientReviews.filter(item => item.status === 'Onaylandı').length),
    row('decisions', t('Kararlar', 'Decisions'), `/projects/${id}/decisions`, projectDecisions.length, projectDecisions.filter(item => item.status !== 'Değerlendiriliyor').length),
    row('shots', t('Çekim planı', 'Shot plan'), `/projects/${id}/storyboard`, scenes.length, scenes.filter(scene => scene.shot?.status === 'filmed').length),
  ]
  const recipe = project.assetRecipe
  const shortlist = recipe ? reviewedShortlist(recipe.variants, recipe.sourceHash) : { selected: [], stale: [] }
  rows.push({
    id: 'visuals', title: t('Görsel kısa listesi', 'Visual shortlist'), href: `/projects/${id}/assets`,
    status: !recipe ? 'untracked' : shortlist.selected.length && !shortlist.stale.length ? 'ready' : 'attention',
    detail: !recipe ? t('Görsel reçetesi yok', 'No visual recipe') : t(`${shortlist.selected.length} güncel seçim, ${shortlist.stale.length} eski seçim`, `${shortlist.selected.length} current, ${shortlist.stale.length} stale selections`),
  })
  rows.push({
    id: 'manifest', title: t('Teslim referansı', 'Delivery reference'), href: `/projects/${id}/verify`,
    status: project.deliveryManifest ? 'ready' : 'untracked',
    detail: project.deliveryManifest
      ? t(`${project.deliveryManifest.assets.length} dosya için referans kayıtlı. Bütünlüğü doğrulayıcıda kontrol et.`, `Reference saved for ${project.deliveryManifest.assets.length} files. Check integrity in the verifier.`)
      : t('Henüz teslim referansı kaydedilmedi', 'No delivery reference saved yet'),
  })
  return rows
}
