import type { AssetVariant, VisualAnnotation } from './assetStudio'
import { annotationIsCurrent } from './visualAnnotations'

export function annotationReportEntries(variant: AssetVariant, hash: string, includeResolved: boolean) {
  const entries: Array<{ number: number; annotation: VisualAnnotation }> = []
  let stale = 0, resolved = 0
  for (const [index, annotation] of (variant.annotations ?? []).entries()) {
    if (!annotationIsCurrent(annotation, variant, hash)) { stale++; continue }
    if (annotation.resolved && !includeResolved) { resolved++; continue }
    entries.push({ number: index + 1, annotation })
  }
  return { entries, stale, resolved }
}

// Preserve long unbroken words without dropping characters.
export function wrapReportText(text: string, width: number, measure: (text: string) => number) {
  const words = text.trim().split(/\s+/u).filter(Boolean)
  if (width <= 0 || !words.length) return []
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const joined = line ? line + ' ' + word : word
    if (measure(joined) <= width) { line = joined; continue }
    if (line) { lines.push(line); line = '' }
    for (const char of Array.from(word)) {
      if (line && measure(line + char) > width) { lines.push(line); line = '' }
      line += char
    }
  }
  if (line) lines.push(line)
  return lines
}
