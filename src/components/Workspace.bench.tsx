// @vitest-environment happy-dom
import { afterAll, beforeAll, describe, test } from 'vite-plus/test';

import { measure, SLOW, withCorpus } from '#/test/benchmark';
import { parsed } from '#/test/corpus';
import { mountWorkspace, type MountedWorkspace } from '#/test/workspace';

/** happy-dom runs out of memory well before a novel's worth of DOM, so the panes get an excerpt. */
const LINES = Number(process.env.STYLOMETER_UI_LINES ?? 2000);

withCorpus((corpus) => {
  const excerpt = corpus.text.split('\n').slice(0, LINES).join('\n');
  const label = (name: string) => `${name} (first ${LINES} lines)`;
  let ws: MountedWorkspace;

  describe('workspace', () => {
    beforeAll(async () => {
      ws = await mountWorkspace(parsed(corpus).parses);
    });
    afterAll(() => ws.unmount());

    const clear = () => {
      ws.paste('');
      ws.settle();
    };

    test('paste into an empty document', async ({ bench }) => {
      await measure(
        bench,
        corpus,
        label('workspace paste'),
        () => ws.paste(excerpt),
        SLOW,
        { beforeEach: clear },
      );
    });

    test('deliver parses after a paste', async ({ bench }) => {
      await measure(
        bench,
        corpus,
        label('workspace parse delivery after paste'),
        () => ws.deliverParses(),
        SLOW,
        {
          beforeEach: () => {
            clear();
            ws.paste(excerpt);
            ws.pause();
          },
        },
      );
    });

    test('type in a settled document', async ({ bench }) => {
      ws.paste(excerpt);
      ws.settle();
      ws.moveCaret(excerpt.length);
      let typed = false;
      await measure(
        bench,
        corpus,
        label('workspace keystroke'),
        () => {
          if (typed) ws.backspace();
          else ws.type('x');
          typed = !typed;
        },
        SLOW,
      );
    });

    test('move the caret between sentences', async ({ bench }) => {
      ws.paste(excerpt);
      ws.settle();
      const offsets = [
        Math.floor(excerpt.length * 0.25),
        Math.floor(excerpt.length * 0.75),
      ];
      let next = 0;
      await measure(
        bench,
        corpus,
        label('workspace caret move'),
        () => {
          ws.moveCaret(offsets[next]);
          next = 1 - next;
        },
        SLOW,
      );
    });
  });
});
