import { useMemo } from 'react'
import { Download, Palette } from 'lucide-react'
import type { StoryboardScene } from './storyboard'
import { storyboardColorFlow, storyboardColorSheet } from './storyboardColorFlow'
import './storyboardColorFlow.css'

export function StoryboardColorFlow({ scenes, activeId, onSelect, en }: {
  scenes: StoryboardScene[]; activeId: string; onSelect: (id: string) => void; en: boolean
}) {
  const flow = useMemo(() => storyboardColorFlow(scenes), [scenes])
  const active = flow.find(item => item.scene.id === activeId)
  const download = () => {
    const url = URL.createObjectURL(new Blob([storyboardColorSheet(scenes)], { type: 'image/svg+xml;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = 'storyboard-color-flow.svg'; link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const transitionLabel = { soft: en ? 'Soft' : 'Yumuşak', medium: en ? 'Medium' : 'Orta', strong: en ? 'Strong' : 'Güçlü' }
  return <section className="panel color-flow-panel">
    <div className="color-flow-head"><div><h2><Palette size={16}/> {en ? 'Color flow' : 'Renk akışı'}</h2>
      <p>{en ? 'Compare scene colors in timeline order.' : 'Sahne renklerini zaman sırasıyla karşılaştır.'}</p></div>
      <button className="button button-quiet" disabled={!scenes.length} onClick={download}><Download size={14}/> SVG</button></div>
    {flow.length ? <>
      <div className="color-flow-scroll"><div className="color-flow-strip" style={{ minWidth: flow.length * 30 }}>
        {flow.map(({ scene, textColor }, i) => <button key={scene.id} type="button" aria-pressed={scene.id === activeId}
          title={scene.title} onClick={() => onSelect(scene.id)}
          style={{ backgroundColor: scene.color, color: textColor, flexGrow: Math.max(1, scene.seconds || 1) }}>
          <span>{i + 1}</span>
        </button>)}
      </div></div>
      {active && <div className="color-flow-detail">
        <span className="color-flow-swatch" style={{ backgroundColor: active.scene.color }}/><b>{active.scene.title}</b>
        <span>{active.scene.color.toUpperCase()}</span>
        <span>{en ? 'Text contrast' : 'Metin kontrastı'} {active.contrast?.toFixed(2) ?? '—'}:1 · {active.textColor}</span>
        {active.transition && <span>{en ? 'Previous transition' : 'Önceki geçiş'} · {transitionLabel[active.transition]} ({active.distance?.toFixed(2)})</span>}
      </div>}
      <small>{en ? 'Contrast assumes a solid background. Transition strength is an approximate OKLab color distance.' : 'Kontrast düz renk içindir. Geçiş gücü yaklaşık OKLab renk farkına dayanır.'}</small>
    </> : <p>{en ? 'Add scenes to see the color flow.' : 'Renk akışını görmek için sahne ekle.'}</p>}
  </section>
}
