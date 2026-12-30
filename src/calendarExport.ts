export type CalendarExportEvent = {
  id: string
  date: string
  title: string
  subtitle: string
  completed: boolean
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

const escapeText = (value: string) => value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,')

// Calendar content lines are limited to 75 UTF-8 octets, including continuation spaces.
function foldLine(line: string): string {
  const encoder = new TextEncoder()
  const parts: string[] = []
  let part = ''; let size = 0
  for (const character of line) {
    const length = encoder.encode(character).length
    if (size + length > 75) { parts.push(part); part = ' '; size = 1 }
    part += character; size += length
  }
  parts.push(part)
  return parts.join('\r\n')
}

export function buildCalendarIcs(events: CalendarExportEvent[], language: 'tr' | 'en', now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Piksel Studio//Calendar//EN', 'CALSCALE:GREGORIAN']
  for (const event of events) {
    if (!validDate(event.date)) continue
    const description = `${event.subtitle}${event.completed ? (language === 'tr' ? ' · Tamamlandı' : ' · Completed') : ''}`
    lines.push('BEGIN:VEVENT', `UID:${encodeURIComponent(event.id)}@piksel-studio`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${event.date.replace(/-/g, '')}`, `SUMMARY:${escapeText(event.title)}`, `DESCRIPTION:${escapeText(description)}`, 'END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(foldLine).join('\r\n') + '\r\n'
}
