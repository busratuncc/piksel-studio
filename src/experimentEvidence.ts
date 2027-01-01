import { compareExperiment, validateExperimentPlan, type CreativeExperiment } from './creativeExperiment'
import { experimentUncertainty } from './experimentUncertainty'

export function getExperimentEvidence(experiment: CreativeExperiment) {
  if (validateExperimentPlan(experiment)) return { status: 'invalid' as const, comparison: null }
  if (!experiment.result) return { status: 'planned' as const, comparison: null }
  const comparison = compareExperiment(experiment, experiment.result)
  if (!comparison) return { status: 'invalid' as const, comparison: null }
  return { status: comparison.outcome, comparison }
}

const statusLabels = {
  planned: 'Sonuç bekleniyor', invalid: 'Kayıt kontrol edilmeli', insufficient: 'Minimum gözlem sayısına ulaşılmadı',
  'a-ahead': 'A hedef farkı karşıladı', 'b-ahead': 'B hedef farkı karşıladı', 'below-target': 'Gözlenen fark hedefin altında',
}

export function describeExperimentEvidence(experiment: CreativeExperiment): { status: string; measurements: string | null } {
  const evidence = getExperimentEvidence(experiment)
  const result = experiment.result
  const comparison = evidence.comparison
  const percent = (value: number) => value.toLocaleString('tr-TR', { maximumFractionDigits: 1 })
  return {
    status: statusLabels[evidence.status],
    measurements: comparison && result ? `A ${result.successesA}/${result.trialsA} (%${percent(comparison.rateA)}) · B ${result.successesB}/${result.trialsB} (%${percent(comparison.rateB)}) · B − A ${comparison.difference > 0 ? '+' : ''}${percent(comparison.difference)} yüzde puanı` : null,
  }
}

export function buildExperimentEvidenceMarkdown(experiments: CreativeExperiment[]): string[] {
  if (!experiments.length) return []
  return ['## Yaratıcı deneme kanıtları', '', ...experiments.flatMap(experiment => {
    const evidence = describeExperimentEvidence(experiment)
    const uncertainty = experiment.result ? experimentUncertainty(experiment.result, experiment.minSample, experiment.targetLift) : null
    const number = (value: number) => value.toLocaleString('tr-TR', { maximumFractionDigits: 1 })
    return [
      `### ${experiment.title}`, `**Hipotez:** ${experiment.hypothesis}`, `**Başarı olayı:** ${experiment.metric}`,
      ...(experiment.conceptTitle ? [`**İlişkili konsept:** ${experiment.conceptTitle}`] : []),
      `**A:** ${experiment.variantA}`, `**B:** ${experiment.variantB}`,
      `**Hedef:** Varyant başına ${experiment.minSample} gözlem, ${experiment.targetLift} yüzde puanı fark`,
      ...(experiment.samplePlan ? [`**Örneklem varsayımları:** A %${experiment.samplePlan.baselineRate}, güç %${experiment.samplePlan.power}, B yönü ${experiment.samplePlan.direction === 'increase' ? 'artış' : 'azalış'}, iki yönlü %5`] : []),
      `**Durum:** ${evidence.status}`, ...(evidence.measurements ? [`**Ölçüm:** ${evidence.measurements}`] : []),
      ...(uncertainty ? [`**B − A %95 aralığı:** ${number(uncertainty.interval.low)} – ${number(uncertainty.interval.high)} yüzde puanı (bağımsız ikili gözlemler varsayımı)`] : []),
      ...(experiment.result?.observation ? [`**Gözlem:** ${experiment.result.observation}`] : []), '',
    ]
  }), 'Ölçümler betimseldir. İstatistiksel anlamlılık testi yapılmamıştır.', '']
}
