import js from '@eslint/js'
import ts from 'typescript-eslint'

export default ts.config(
  { ignores: ['dist/**', 'coverage/**'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  { files: ['scripts/*.mjs', 'e2e/*.mjs'], languageOptions: { globals: {
    URL: 'readonly', process: 'readonly', console: 'readonly', Buffer: 'readonly',
  } } },
  { files: ['scripts/offline-worker.js'], languageOptions: { globals: {
    URL: 'readonly', Request: 'readonly', Response: 'readonly', fetch: 'readonly',
  } } },
  { files: ['e2e/*.mjs'], languageOptions: { globals: {
    document: 'readonly', localStorage: 'readonly', navigator: 'readonly', window: 'readonly',
  } } },
)
