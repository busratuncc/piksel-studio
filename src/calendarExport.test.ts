import { describe, expect, it } from 'vitest'
import { buildCalendarIcs, type CalendarExportEvent } from './calendarExport'

const event: CalendarExportEvent = { id: 'task-p1-t1', date: '2028-02-29', title: 'Logo, renk; çizim', subtitle: 'Minoa', completed: false }
const now = new Date('2027-01-02T03:04:05.678Z')

describe('calendar export', () => {
  it('exports stable identifiers, UTC timestamps and all-day dates', () => {
    const ics = buildCalendarIcs([event], 'tr', now)
    expect(ics).toContain('BEGIN:VCALENDAR\r\n')
    expect(ics).toContain('UID:task-p1-t1@piksel-studio\r\n')
    expect(ics).toContain('DTSTAMP:20270102T030405Z\r\n')
    expect(ics).toContain('DTSTART;VALUE=DATE:20280229\r\n')
    expect(ics).toContain('SUMMARY:Logo\\, renk\\; çizim\r\n')
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
  })

  it('escapes text and folds long Unicode lines without splitting characters', () => {
    const ics = buildCalendarIcs([{ ...event, title: 'İ🎨'.repeat(40) + '\nEND:VEVENT', subtitle: 'A\\B', completed: true }], 'en', now)
    const encoder = new TextEncoder()
    expect(ics.split('\r\n').every(line => encoder.encode(line).length <= 75)).toBe(true)
    const unfolded = ics.replace(/\r\n /g, '')
    expect(unfolded).toContain('\\nEND:VEVENT')
    expect(unfolded).toContain('DESCRIPTION:A\\\\B · Completed')
    expect(ics.split('\r\n').filter(line => line === 'END:VEVENT')).toHaveLength(1)
  })

  it('skips invalid and impossible dates', () => {
    const ics = buildCalendarIcs([{ ...event, date: '2027-02-29' }, { ...event, date: '' }], 'tr', now)
    expect(ics).not.toContain('BEGIN:VEVENT')
  })
})
