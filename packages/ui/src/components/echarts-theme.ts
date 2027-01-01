export interface WiUIEChartsTheme {
  color: string[]
  backgroundColor: string
  textStyle: { color: string; fontFamily: string }
  title: { textStyle: { color: string } }
  legend: { textStyle: { color: string } }
  tooltip: {
    backgroundColor: string
    borderColor: string
    textStyle: { color: string }
  }
  categoryAxis: {
    axisLine: { lineStyle: { color: string } }
    axisLabel: { color: string }
    splitLine: { lineStyle: { color: string } }
  }
  valueAxis: {
    axisLine: { lineStyle: { color: string } }
    axisLabel: { color: string }
    splitLine: { lineStyle: { color: string } }
  }
}

/**
 * Produces an ECharts-compatible theme object aligned with WiUI light/dark semantic tokens.
 */
export function createWiUIEChartsTheme(mode: 'light' | 'dark' = 'light'): WiUIEChartsTheme {
  const isDark = mode === 'dark'
  const text = isDark ? '#e6eeea' : '#13241e'
  const muted = isDark ? '#9ab0a6' : '#52665e'
  const border = isDark ? '#273832' : '#d8e2dd'
  const surface = isDark ? '#141e1a' : '#ffffff'
  const palette = isDark
    ? ['#34d399', '#60a5fa', '#fbbf24', '#f87171', '#a78bfa', '#2dd4bf']
    : ['#0f766e', '#2563eb', '#d97706', '#dc2626', '#7c3aed', '#0d9488']

  return {
    color: palette,
    backgroundColor: 'transparent',
    textStyle: { color: text, fontFamily: 'system-ui, -apple-system, sans-serif' },
    title: { textStyle: { color: text } },
    legend: { textStyle: { color: muted } },
    tooltip: {
      backgroundColor: surface,
      borderColor: border,
      textStyle: { color: text },
    },
    categoryAxis: {
      axisLine: { lineStyle: { color: border } },
      axisLabel: { color: muted },
      splitLine: { lineStyle: { color: border } },
    },
    valueAxis: {
      axisLine: { lineStyle: { color: border } },
      axisLabel: { color: muted },
      splitLine: { lineStyle: { color: border } },
    },
  }
}
