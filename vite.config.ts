import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react';
import { defineConfig, lazyPlugins } from 'vite-plus';

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  fmt: {
    ignorePatterns: ['src/routeTree.gen.ts', 'src/test/pins/**'],
    arrowParens: 'always',
    printWidth: 80,
    semi: true,
    singleQuote: true,
    sortImports: true,
    tabWidth: 2,
    trailingComma: 'all',
    useTabs: false,
  },
  lint: {
    ignorePatterns: ['src/routeTree.gen.ts'],
    jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
    rules: { 'vite-plus/prefer-vite-plus-imports': 'error' },
    options: { typeAware: true, typeCheck: true },
  },
  test: {
    include: ['src/**/*.test.ts?(x)'],
  },
  resolve: { tsconfigPaths: true },
  worker: { format: 'es' },
  plugins: lazyPlugins(() => [
    tanstackStart({
      spa: { enabled: true, prerender: { outputPath: '/index.html' } },
    }),
    viteReact(),
  ]),
});
