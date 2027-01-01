/**
 * Vitest config for the unit's own specs.
 *
 * Runs every *.spec.ts the lib and its faces hold in node. A spec that needs a DOM opts in to jsdom with a pragma at
 * the top of its file. The framework's specs stay with the framework, so paf/ is never searched.
 *
 * It sits in config/ with the unit's other configs, and sets the unit's root as the one its paths are
 * read from. Run through paf test, or npm run test:watch and test:coverage.
 */
import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: path.resolve(import.meta.dirname, '..'),
  // the settings app is Preact, so a spec that reaches one of its .tsx files reads its JSX the same way
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  test: {
    // the faces sit beside the lib under watchfaces/, so each is named rather than matched
    include: ['src/**/*.spec.ts', '../../watchfaces/gridlock/src/**/*.spec.ts', '../../watchfaces/sidereel/src/**/*.spec.ts'],
    exclude: ['**/node_modules/**', 'paf/**', 'targets/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      reportsDirectory: 'coverage',
      // the faces sit outside this root, and coverage leaves out files there unless told to keep them
      allowExternal: true,
      include: [
        'src/pkjs/**',
        'src/settings-app/**',
        '../../watchfaces/gridlock/src/pkjs/**',
        '../../watchfaces/gridlock/src/settings-app/**',
        '../../watchfaces/sidereel/src/pkjs/**',
        '../../watchfaces/sidereel/src/settings-app/**',
      ],
      exclude: ['**/*.spec.ts', '**/*.d.ts', '**/*.g.js', '**/*.g.ts'],
    },
  },
});
