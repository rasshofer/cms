import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/*.ts'],
    coverage: {
      include: ['cms.ts', 'react.ts', 'lib/**/*.ts'],
      reporter: ['text', 'lcov'],
    },
  },
});
