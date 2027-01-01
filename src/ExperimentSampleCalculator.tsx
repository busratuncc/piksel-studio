import { useState } from 'react'
import { Calculator } from 'lucide-react'
import { estimateExperimentSample, type SampleAssumptions } from './experimentSamplePlanner'
import './experimentSampleCalculator.css'

export function ExperimentSampleCalculator({ lift, applied, onApply, tr }: {
  lift: number; applied?: SampleAssumptions; onApply: (assumptions: SampleAssumptions, count: number) => void; tr: boolean
}) {
  const [baseline, setBaseline] = useState(String(applied?.baselineRate ?? 20))
  const [power, setPower] = useState<80 | 90>(applied?.power ?? 80)
  const [direction, setDirection] = useState<SampleAssumptions['direction']>(applied?.direction ?? 'increase')
  const assumptions: SampleAssumptions = { baselineRate: baseline.trim() ? Number(baseline.trim().replace(',', '.')) : NaN, power, direction }
  const estimate = estimateExperimentSample(assumptions, lift)
  const number = (value: number) => value.toLocaleString(tr ? 'tr-TR' : 'en-US', { maximumFractionDigits: 2 })
  const isApplied = !!applied && applied.baselineRate === assumptions.baselineRate && applied.power === power && applied.direction === direction
  return <details className="sample-calculator">
    <summary><Calculator size={16}/> {tr ? 'Örneklem hesaplayıcı' : 'Sample size calculator'}</summary>
    <div className="sample-calculator-body">
      <p>{tr ? 'Hedef farkı kullanarak eşit gruplar için yaklaşık gözlem sayısını hesapla.' : 'Estimate observations for equal groups using the target difference.'}</p>
      <div className="sample-calculator-fields">
        <label>{tr ? 'A başlangıç başarı oranı (%)' : 'A baseline success rate (%)'}
          <input type="text" inputMode="decimal" value={baseline} onChange={event => setBaseline(event.target.value)}/></label>
        <label>{tr ? 'İstatistiksel güç' : 'Statistical power'}<select value={power} onChange={event => setPower(Number(event.target.value) as 80 | 90)}>
          <option value={80}>80%</option><option value={90}>90%</option></select></label>
        <label>{tr ? 'B için beklenen yön' : 'Expected direction for B'}<select value={direction} onChange={event => setDirection(event.target.value as SampleAssumptions['direction'])}>
          <option value="increase">{tr ? 'Artış' : 'Increase'}</option><option value="decrease">{tr ? 'Azalış' : 'Decrease'}</option></select></label>
      </div>
      {!estimate ? <p role="status">{tr ? 'Başlangıç oranını ve hedef farkı kontrol et. Beklenen B oranı 0–100% arasında olmalı.' : 'Check the baseline and target difference. The expected B rate must be between 0% and 100%.'}</p> : <>
        <div className="sample-calculator-result" role="status">
          <b>{number(estimate.perVariant)} {tr ? 'gözlem / varyant' : 'observations / variant'}</b>
          <span>{number(estimate.total)} {tr ? 'toplam' : 'total'} · B %{number(estimate.expectedRate)}</span>
        </div>
        {estimate.sparse && <p>{tr ? 'Bazı beklenen hücre sayıları 5 altında. Normal yaklaşım bu durumda güvenilir olmayabilir.' : 'Some expected cell counts are below 5. The normal approximation may be unreliable.'}</p>}
        {!estimate.withinLimit && <p role="status">{tr ? 'Tahmin, planın 100.000 gözlem sınırını aşıyor.' : 'The estimate exceeds the plan limit of 100,000 observations per variant.'}</p>}
        <button type="button" className="button button-secondary" disabled={!estimate.withinLimit || isApplied}
          onClick={() => onApply(assumptions, estimate.perVariant)}>
          {isApplied ? (tr ? 'Plana uygulandı' : 'Applied to plan') : (tr ? 'Minimum gözleme uygula' : 'Apply to minimum sample')}</button>
      </>}
      <small>{tr ? 'Bağımsız ikili sonuçlar, eşit gruplar ve iki yönlü %5 anlamlılık düzeyi varsayılır. Normal yaklaşım kullanılır.' : 'Uses a normal approximation for independent binary outcomes, equal groups and a two-sided 5% significance level.'}</small>
    </div>
  </details>
}
