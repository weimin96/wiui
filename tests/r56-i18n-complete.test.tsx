import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  arSAMessages,
  CopyButton,
  createLocaleValue,
  createTranslator,
  enUSMessages,
  jaJPMessages,
  SearchInput,
  UIProvider,
  zhCNMessages,
} from '../packages/ui/src/index.js'

describe('R56: complete four-language i18n catalog and formatting APIs', () => {
  it('keeps all four bundles key-complete, non-empty and free of untranslated Chinese in en/ar', () => {
    const bundles = [zhCNMessages, enUSMessages, jaJPMessages, arSAMessages]
    const keys = Object.keys(zhCNMessages)
    expect(keys.length).toBeGreaterThan(400)
    for (const bundle of bundles) {
      expect(Object.keys(bundle).sort()).toEqual([...keys].sort())
      for (const key of keys as Array<keyof typeof zhCNMessages>) {
        expect(bundle[key].trim().length, `${key} should not be empty`).toBeGreaterThan(0)
      }
    }
    for (const key of keys as Array<keyof typeof zhCNMessages>) {
      expect(enUSMessages[key], `en ${key}`).not.toMatch(/[\u4e00-\u9fff]/)
      expect(arSAMessages[key], `ar ${key}`).not.toMatch(/[\u4e00-\u9fff]/)
    }
  })

  it('interpolates placeholders and resolves plural categories by locale', () => {
    const en = createTranslator('en-US', enUSMessages)
    const ar = createTranslator('ar-SA', arSAMessages)
    const zh = createTranslator('zh-CN', zhCNMessages)
    expect(zh('selectAll', 12)).toBe('选择全部 12 项')
    expect(en.plural('selectionCount', 1, 1)).toBe('Selected 1 item')
    expect(en.plural('selectionCount', 2, 2)).toBe('Selected 2 items')
    expect(ar.plural('selectionCount', 2, 2)).toBe('تم تحديد عنصرين')
    expect(zh.plural('selectionCount', 3, 3)).toBe('已选 3 项')
  })

  it('exposes locale-aware numbers, currency, date, relative time and list formatting', () => {
    const en = createLocaleValue('en-US', 'ltr', enUSMessages)
    const ja = createLocaleValue('ja-JP', 'ltr', jaJPMessages)
    const ar = createLocaleValue('ar-SA', 'rtl', arSAMessages)
    expect(en.dir).toBe('ltr')
    expect(ar.dir).toBe('rtl')
    expect(en.formatNumber(1234567.89)).toBe('1,234,567.89')
    expect(ja.formatNumber(1234)).toBe('1,234')
    expect(ar.formatNumber(1234)).not.toBe('1234')
    expect(en.formatCurrency(1234.5, 'USD')).toContain('1,234.50')
    const date = new Date(Date.UTC(2026, 0, 15))
    expect(en.formatDate(date, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })).toBe('January 15, 2026')
    expect(ja.formatDate(date, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })).toBe('2026年1月15日')
    expect(ar.formatDate(date, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })).toContain('يناير')
    expect(en.formatRelativeTime(-1, 'day', { numeric: 'auto' })).toBe('yesterday')
    expect(en.formatList(['a', 'b', 'c'])).toBe('a, b, and c')
  })

  it('switches component defaults live across English, Japanese and Arabic RTL', () => {
    const { rerender } = render(
      <UIProvider locale="en-US" messages={enUSMessages}>
        <CopyButton value="x" />
        <SearchInput />
      </UIProvider>,
    )
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Search…')).toBeInTheDocument()

    rerender(
      <UIProvider locale="ja-JP" messages={jaJPMessages}>
        <CopyButton value="x" />
        <SearchInput />
      </UIProvider>,
    )
    expect(screen.getByRole('button', { name: 'コピー' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText('検索…')).toBeInTheDocument()

    rerender(
      <UIProvider locale="ar-SA" messages={arSAMessages}>
        <CopyButton value="x" />
        <SearchInput />
      </UIProvider>,
    )
    expect(screen.getByRole('button', { name: 'نسخ' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText('بحث…')).toBeInTheDocument()
    expect(document.querySelector('[data-wii][dir="rtl"][lang="ar-SA"]')).not.toBeNull()
  })
})
