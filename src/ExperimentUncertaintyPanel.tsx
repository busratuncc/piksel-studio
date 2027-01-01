import { useId } from 'react'
import { ChartNoAxesCombined } from 'lucide-react'
import { experimentUncertainty } from './experimentUncertainty'
import type { ExperimentPlan, ExperimentResult } from './creativeExperiment'
import './experimentUncertainty.css'

export function ExperimentUncertaintyPanel({ plan, result, tr }: { plan: ExperimentPlan; result: ExperimentResult; tr: boolean }) {
  const id = useId()
  const analysis = experimentUncertainty(result, plan.minSample, plan.targetLift)
  if (!analysis) return null
  const number = (n: number) => n.toLocaleString(tr ? 'tr-TR' : 'en-US', { maximumFractionDigits: 1 })
  const signed = (n: number) => `${n > 0 ? '+' : ''}${number(n)}`
  const messages = tr ? {
    sample: 'Planlanan minimum gözlem sayısına ulaşılmadı. Daha fazla veri topla.',
    'b-target': 'Aralığın tamamı B için hedef farkı karşılıyor.',
    'a-target': 'Aralığın tamamı A için hedef farkı karşılıyor.',
    'b-positive': 'Aralık B yönünde. Hedef fark henüz aralığın tamamında karşılanmıyor.',
    'a-positive': 'Aralık A yönünde. Hedef fark henüz aralığın tamamında karşılanmıyor.',
    uncertain: 'Aralık sıfırı içeriyor. Hangi varyantın önde olduğu belirsiz.',
  } : {
    sample: 'The planned minimum sample has not been reached. Collect more data.',
    'b-target': 'The entire interval meets the target difference for B.',
    'a-target': 'The entire interval meets the target difference for A.',
    'b-positive': 'The interval favors B. The target difference is not met throughout the interval.',
    'a-positive': 'The interval favors A. The target difference is not met throughout the interval.',
    uncertain: 'The interval includes zero. The leading variant is uncertain.',
  }
  const { low, high } = analysis.interval
  // Fixed scale keeps the zero reference in the center across experiments.
  const position = (value: number) => (value + 100) / 2
  return <section className="experiment-uncertainty" aria-labelledby={id}>
    <h3 id={id}><ChartNoAxesCombined size={17}/> {tr ? 'Sonuç belirsizliği' : 'Result uncertainty'}</h3>
    <div className="uncertainty-rates">{(['a', 'b'] as const).map(key => {
      const rate = key === 'a' ? analysis.rateA : analysis.rateB
      const interval = analysis[key]
      return <div key={key}><b>{key.toUpperCase()} · {number(rate)}%</b>
        <div className="uncertainty-track" aria-hidden="true"><i style={{ left: `${interval.low}%`, width: `${interval.high - interval.low}%` }}/><em style={{ left: `${rate}%` }}/></div>
        <small>{number(interval.low)}–{number(interval.high)}%</small></div>
    })}</div>
    <div className="uncertainty-difference">
      <b>{tr ? 'B − A farkı' : 'B − A difference'} · {signed(analysis.difference)} {tr ? 'yüzde puanı' : 'pp'}</b>
      <div className="uncertainty-track difference" aria-hidden="true"><span/><i style={{ left: `${position(low)}%`, width: `${position(high) - position(low)}%` }}/><em style={{ left: `${position(analysis.difference)}%` }}/></div>
      <small>{tr ? '95% aralık' : '95% interval'} · {signed(low)} – {signed(high)} {tr ? 'yüzde puanı' : 'pp'}</small>
    </div>
    <p className="uncertainty-interpretation">{messages[analysis.interpretation]}</p>
    <small>{tr ? 'Oranlar için Wilson, fark için Newcombe aralığı kullanılır. Gözlemlerin bağımsız ve ikili sonuçlu olduğu varsayılır. Aralıklar tek başına nedensellik göstermez.' : 'Wilson intervals for rates and a Newcombe interval for the difference assume independent binary observations. Intervals alone do not establish causality.'}</small>
  </section>
}
