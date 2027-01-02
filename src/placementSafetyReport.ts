import { validVariantSize, type AssetVariant, type SubjectRegion } from './assetStudio'
import { rectCoverage, safetyPresets, safetyRect, validPlacementSafety } from './placementSafety'
import { subjectVisibility } from './subjectCrop'
import { projectedSubject } from './subjectTextPlacement'
import type { CropRect } from './sharedCropGuide'

export type SafetyIssue = 'invalid' | 'text-layout' | 'text-outside' | 'subject-cropped' | 'subject-outside'
export type SafetyAssessment = {
  id: string; name: string; width: number; height: number
  settings: NonNullable<AssetVariant['placementSafety']>
  status: 'ready' | 'attention' | 'unmeasured'
  issues: SafetyIssue[]; textInside: number | null; subjectVisible: number | null; visibleSubjectInside: number | null
}

// textBox is the rendered text boundary in output pixels, including its panel.
export function assessPlacementSafety(sourceWidth: number, sourceHeight: number, variant: AssetVariant,
  subject: SubjectRegion | undefined, textBox: CropRect | null): SafetyAssessment {
  const settings = variant.placementSafety ?? { preset: 'balanced' as const, insets: { ...safetyPresets.balanced } }
  const result: SafetyAssessment = { id: variant.id, name: variant.name, width: variant.width, height: variant.height,
    settings, status: 'unmeasured', issues: [], textInside: null, subjectVisible: null, visibleSubjectInside: null }
  const safe = validPlacementSafety(settings) && validVariantSize(variant.width, variant.height)
    ? safetyRect(variant.width, variant.height, settings.insets) : null
  if (!safe || ![sourceWidth, sourceHeight, variant.x, variant.y, variant.zoom].every(Number.isFinite)
    || sourceWidth <= 0 || sourceHeight <= 0 || variant.x < 0 || variant.x > 1 || variant.y < 0 || variant.y > 1
    || variant.zoom < 1 || variant.zoom > 3) {
    return { ...result, status: 'attention', issues: ['invalid'] }
  }
  const issues: SafetyIssue[] = []
  const hasText = !!variant.overlay?.text.trim()
  const textInside = hasText && textBox ? rectCoverage(textBox, safe) : null
  if (hasText && textInside === null) issues.push('text-layout')
  else if (textInside !== null && textInside < 1 - 1e-8) issues.push('text-outside')
  const subjectVisible = subject ? subjectVisibility(sourceWidth, sourceHeight, variant, subject) : null
  const projected = subject ? projectedSubject(sourceWidth, sourceHeight, variant, subject) : null
  const visibleSubjectInside = projected ? rectCoverage(projected, safe) : null
  if (subject && subjectVisible === null) issues.push('invalid')
  else if (subjectVisible !== null && subjectVisible < 1 - 1e-8) issues.push('subject-cropped')
  if (visibleSubjectInside !== null && visibleSubjectInside < 1 - 1e-8) issues.push('subject-outside')
  return { ...result, issues, textInside, subjectVisible, visibleSubjectInside,
    status: issues.length ? 'attention' : hasText || !!subject ? 'ready' : 'unmeasured' }
}

export function placementSafetyReport(hash: string, width: number, height: number, assessments: SafetyAssessment[]) {
  return { format: 'piksel-placement-safety-report', version: 1, source: { sha256: hash, width, height },
    outputs: assessments, summary: {
      ready: assessments.filter(a => a.status === 'ready').length,
      attention: assessments.filter(a => a.status === 'attention').length,
      unmeasured: assessments.filter(a => a.status === 'unmeasured').length,
    } }
}
