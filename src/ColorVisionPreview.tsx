import { useState } from 'react'
import { Eye } from 'lucide-react'
import { simulateColorVision, type VisionMode } from './colorVision'
import { usePreferences } from './preferences'
import './colorVision.css'

export function ColorVisionPreview({ background, textColor, palette }: { background: string; textColor: string; palette: string[] }) {
  const { language } = usePreferences(); const tr = language === 'tr'
  const [mode, setMode] = useState<VisionMode>('normal'); const [severity, setSeverity] = useState(100)
  const labels: Record<VisionMode, string> = tr
    ? { normal: 'Orijinal', protan: 'Protan', deutan: 'Deutan', tritan: 'Tritan' }
    : { normal: 'Original', protan: 'Protan', deutan: 'Deutan', tritan: 'Tritan' }
  const simulate = (color: string) => simulateColorVision(color, mode, severity) ?? color
  const colors = [...new Set([background, textColor, ...palette])]
  return <article className="panel vision-preview"><header><span><Eye size={17}/></span><div><div className="eyebrow">{tr ? 'GÖRSEL ERİŞİLEBİLİRLİK' : 'VISUAL ACCESSIBILITY'}</div><h3>{tr ? 'Renk görme önizlemesi' : 'Color vision preview'}</h3></div></header>
    <p>{tr ? 'Metin ve paleti farklı renk görme simülasyonlarında karşılaştır.' : 'Compare the text and palette under different color vision simulations.'}</p>
    <div className="vision-modes" role="group" aria-label={tr ? 'Görme modu' : 'Vision mode'}>{(Object.keys(labels) as VisionMode[]).map(item => <button type="button" key={item} aria-pressed={mode === item} className={mode === item ? 'selected' : ''} onClick={() => setMode(item)}>{labels[item]}</button>)}</div>
    <label className="vision-strength">{tr ? 'Simülasyon şiddeti' : 'Simulation severity'} <b>{severity}%</b><input type="range" min={0} max={100} step={5} value={severity} disabled={mode === 'normal'} onChange={event => setSeverity(Number(event.target.value))}/></label>
    <div className="vision-sample" style={{ backgroundColor: simulate(background), color: simulate(textColor) }}><b>{tr ? 'Metin örneği' : 'Text sample'}</b><span>{tr ? 'Renklerin yanında biçim ve metin de anlam taşımalı.' : 'Shape and text should also communicate meaning.'}</span></div>
    <div className="vision-swatches">{colors.map(color => <div key={color}><span style={{ backgroundColor: simulate(color) }}/><small>{color} → {simulate(color)}</small></div>)}</div>
    <p className="vision-method">{tr ? 'Yaklaşık bir simülasyondur. Gerçek kullanıcılarla erişilebilirlik testini destekler.' : 'This is an approximation. Validate accessibility with real users.'} <a href="https://doi.org/10.1109/TVCG.2009.113" target="_blank" rel="noreferrer">Machado vd. (2009)</a></p>
  </article>
}
