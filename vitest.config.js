import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    exclude: ['**/node_modules/**'],
    coverage: {
      provider: 'v8',
      include: ['tools/**', 'src/**'],
    },
  },
})
