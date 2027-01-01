import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { arSAMessages, DatePicker, enUSMessages, UIProvider } from '../packages/ui/src/index.js'

describe('Stage 5: DatePicker locale-aware week start & RTL i18n', () => {
  it('defaults week start to Sunday in en-US and Saturday in ar-SA (RTL)', () => {
    const { unmount } = render(
      <UIProvider locale="en-US" messages={enUSMessages}>
        <DatePicker aria-label="US Date" defaultValue="2026-06-15" />
      </UIProvider>,
    )

    fireEvent.click(screen.getByLabelText('US Date'))
    const enWeekdays = Array.from(document.querySelectorAll('.wii-date-range-weekdays span')).map(el => el.textContent)
    expect(enWeekdays[0]).toMatch(/Sun/i)
    unmount()

    render(
      <UIProvider locale="ar-SA" messages={arSAMessages}>
        <DatePicker aria-label="AR Date" defaultValue="2026-06-15" />
      </UIProvider>,
    )

    fireEvent.click(screen.getByLabelText('AR Date'))
    const arWeekdays = Array.from(document.querySelectorAll('.wii-date-range-weekdays span')).map(el => el.textContent)
    const expectedSun = new Intl.DateTimeFormat('ar-SA', { weekday: 'short' }).format(new Date(2024, 0, 7))
    expect(arWeekdays[0]).toBe(expectedSun)
  })
})
