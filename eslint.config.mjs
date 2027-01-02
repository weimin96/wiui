import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/.next/**',
      '**/node_modules/**',
      'storybook-static/**',
      'playwright-report/**',
      'test-results/**',
      'coverage/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-irregular-whitespace': ['error', { skipJSXText: true }],
    },
  },
  {
    files: ['apps/playground/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXOpeningElement[name.name="select"]',
          message:
            'Playground 禁止使用原生 <select>，请使用 @weimin96/wiui 的 Select 或 Combobox 组件。',
        },
        {
          selector: 'JSXOpeningElement[name.name="input"]',
          message:
            'Playground 禁止使用原生 <input>，请使用 @weimin96/wiui 的 Input、Checkbox、RadioGroup、Slider 或 ColorPicker 组件。',
        },
        {
          selector: 'JSXOpeningElement[name.name="textarea"]',
          message:
            'Playground 禁止使用原生 <textarea>，请使用 @weimin96/wiui 的 Textarea 组件。',
        },
      ],
    },
  },
  {
    files: ['**/*.mjs'],
    languageOptions: {
      globals: globals.node,
    },
  },
)
