import { newTextOverlay, overlayAlignments, overlayFonts, overlayPanels, overlayPositions, type TextOverlay } from './assetStudio'

const labels: Record<string, [string, string]> = {
  sans: ['Tırnaksız', 'Sans serif'], serif: ['Tırnaklı', 'Serif'], mono: ['Sabit genişlik', 'Monospace'],
  left: ['Sol', 'Left'], center: ['Orta', 'Center'], right: ['Sağ', 'Right'],
  top: ['Üst', 'Top'], bottom: ['Alt', 'Bottom'], none: ['Yok', 'None'], dark: ['Koyu', 'Dark'], light: ['Açık', 'Light'], custom: ['Özel renk', 'Custom color']
}
export function OverlayFields({ overlay, onChange, en }: { overlay?: TextOverlay; onChange: (value?: TextOverlay) => void; en: boolean }) {
  const label = (value: string) => labels[value]?.[en ? 1 : 0] ?? value
  return <div className="asset-overlay-fields">
    <label className="asset-guide-toggle"><input type="checkbox" checked={!!overlay}
      onChange={event => onChange(event.target.checked ? newTextOverlay() : undefined)}/> {en ? 'Add text overlay' : 'Metin yerleşimi ekle'}</label>
    {overlay && <>
      <label>{en ? 'Headline' : 'Başlık'}<textarea maxLength={120} rows={3} value={overlay.text}
        onChange={event => onChange({ ...overlay, text: event.target.value })}/></label>
      <div className="asset-size"><label>{en ? 'Typeface' : 'Yazı tipi'}<select value={overlay.font} onChange={event => onChange({ ...overlay, font: event.target.value as TextOverlay['font'] })}>
        {overlayFonts.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label>
        <label>{en ? 'Alignment' : 'Hizalama'}<select value={overlay.align} onChange={event => onChange({ ...overlay, align: event.target.value as TextOverlay['align'] })}>
          {overlayAlignments.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label></div>
      <div className="asset-size"><label>{en ? 'Position' : 'Konum'}<select value={overlay.position} onChange={event => onChange({ ...overlay, position: event.target.value as TextOverlay['position'] })}>
        {overlayPositions.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label>
        <label>{en ? 'Background panel' : 'Metin zemini'}<select value={overlay.panel} onChange={event => onChange({ ...overlay, panel: event.target.value as TextOverlay['panel'], panelColor: overlay.panelColor ?? '#141414' })}>
          {overlayPanels.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label></div>
      <label>{en ? 'Text size' : 'Metin boyutu'} · %{overlay.size}<input type="range" min={3} max={14} step={0.5} value={overlay.size}
        onChange={event => onChange({ ...overlay, size: Number(event.target.value) })}/></label>
      <label>{en ? 'Text color' : 'Metin rengi'}<input type="color" value={overlay.color} onChange={event => onChange({ ...overlay, color: event.target.value })}/></label>
      {overlay.panel === 'custom' && <label>{en ? 'Panel color' : 'Zemin rengi'}<input type="color" value={overlay.panelColor ?? '#141414'}
        onChange={event => onChange({ ...overlay, panelColor: event.target.value })}/></label>}
    </>}
  </div>
}
