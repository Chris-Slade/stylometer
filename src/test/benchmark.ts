import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  test,
  type Bench,
  type BenchOptions,
  type BenchRunOptions,
} from 'vite-plus/test';

import { CORPUS, type Corpus } from './corpus';

const SAVE = process.env.BENCH_SAVE === '1';

function baselinePath(corpus: Corpus, name: string) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return resolve(corpus.baselineDir, `${slug}.json`);
}

/**
 * Runs a benchmark, comparing it against the corpus's stored baseline when one exists.
 * Run with `BENCH_SAVE=1` to record the current results as the new baseline.
 */
export async function measure(
  bench: Bench,
  corpus: Corpus,
  name: string,
  fn: () => unknown,
  options?: BenchRunOptions,
  hooks: BenchOptions = {},
) {
  const path = baselinePath(corpus, name);
  const current = bench(
    name,
    SAVE ? { ...hooks, writeResult: path } : hooks,
    fn,
  );
  if (!SAVE && existsSync(path)) {
    await bench.compare(bench.from(`${name} (baseline)`, path), current, {
      ...options,
    });
  } else {
    await current.run(options);
  }
}

/** For workloads that take hundreds of milliseconds per call. */
export const SLOW: BenchRunOptions = {
  iterations: 5,
  time: 0,
  warmupIterations: 1,
  warmupTime: 0,
};

/** Defines the benchmarks only when a corpus is available. */
export function withCorpus(define: (corpus: Corpus) => void) {
  if (CORPUS) define(CORPUS);
  else
    test.skip('needs a corpus: set STYLOMETER_CORPUS or add corpus/corpus.txt', () => {});
}
