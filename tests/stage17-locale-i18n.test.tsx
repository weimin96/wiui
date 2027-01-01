import { describe, expect, it } from 'vitest'
import {
  arSAMessages,
  createLocaleValue,
  enUSMessages,
  jaJPMessages,
  zhCNMessages,
} from '../packages/ui/src/index.js'

describe('Stage 17: Locale i18n data formatters (compact, plain date, timezone, currency)', () => {
  it('formats compact numbers, currencies, plain calendar dates without TZ shift, and explicit timezones', () => {
    const en = createLocaleValue('en-US', 'ltr', enUSMessages)
    const zh = createLocaleValue('zh-CN', 'ltr', zhCNMessages)
    const ja = createLocaleValue('ja-JP', 'ltr', jaJPMessages)
    const ar = createLocaleValue('ar-SA', 'rtl', arSAMessages)

    expect(en.formatCompactNumber(12500)).toMatch(/12\.5K/i)
    expect(zh.formatCompactNumber(12500)).toContain('万')
    expect(en.formatCurrency(99.5, 'USD')).toContain('$99.50')
    expect(ja.formatCurrency(1500, 'JPY')).toMatch(/1,500/)

    // Pure calendar date '2026-03-01' always formats as March 1 regardless of host timezone
    expect(en.formatPlainDate('2026-03-01', { year: 'numeric', month: '2-digit', day: '2-digit' })).toBe('03/01/2026')

    // Explicit IANA timezone formatting (UTC midnight -> previous day in America/Los_Angeles)
    const ts = '2026-06-15T01:00:00.000Z'
    expect(
      en.formatDateInTimeZone(ts, 'America/Los_Angeles', { year: 'numeric', month: '2-digit', day: '2-digit' }),
    ).toBe('06/14/2026')
    expect(
      en.formatDateInTimeZone(ts, 'Asia/Tokyo', { year: 'numeric', month: '2-digit', day: '2-digit' }),
    ).toBe('06/15/2026')

    // RTL direction & relative time
    expect(ar.dir).toBe('rtl')
    expect(en.formatRelativeTime(-2, 'hour')).toMatch(/2 hours ago/i)
  })
})
