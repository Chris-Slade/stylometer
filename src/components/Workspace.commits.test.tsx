// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, describe, expect, it } from 'vite-plus/test';

import { SAMPLE_TEXT } from '#/content/sample';
import {
  mountWorkspace,
  PARAGRAPH_HEIGHT,
  type MountedWorkspace,
} from '#/test/workspace';

let workspace: MountedWorkspace;

afterEach(() => workspace.unmount());

async function settledWorkspace() {
  workspace = await mountWorkspace();
  workspace.paste(SAMPLE_TEXT);
  workspace.settle();
  return workspace;
}

describe('pane commits per interaction', () => {
  it('pasting and settling', async () => {
    workspace = await mountWorkspace();
    expect({
      paste: workspace.commitsDuring(() => workspace.paste(SAMPLE_TEXT)),
      frame: workspace.commitsDuring(() => workspace.nextFrame()),
      pause: workspace.commitsDuring(() => workspace.pause()),
      parses: workspace.commitsDuring(() => workspace.deliverParses()),
    }).toMatchInlineSnapshot(`
      {
        "frame": {
          "editor": 1,
          "metrics": 0,
          "structure": 1,
          "toolbar": 0,
        },
        "parses": {
          "editor": 1,
          "metrics": 4,
          "structure": 1,
          "toolbar": 0,
        },
        "paste": {
          "editor": 1,
          "metrics": 1,
          "structure": 1,
          "toolbar": 0,
        },
        "pause": {
          "editor": 0,
          "metrics": 0,
          "structure": 0,
          "toolbar": 0,
        },
      }
    `);
  });

  it('typing in a settled document', async () => {
    const ws = await settledWorkspace();
    ws.moveCaret(SAMPLE_TEXT.length);
    expect({
      type: ws.commitsDuring(() => ws.type('x')),
      typeAgain: ws.commitsDuring(() => ws.type('y')),
      backspace: ws.commitsDuring(() => ws.backspace()),
      pause: ws.commitsDuring(() => ws.pause()),
      parses: ws.commitsDuring(() => ws.deliverParses()),
    }).toMatchInlineSnapshot(`
      {
        "backspace": {
          "editor": 1,
          "metrics": 0,
          "structure": 0,
          "toolbar": 0,
        },
        "parses": {
          "editor": 1,
          "metrics": 2,
          "structure": 1,
          "toolbar": 0,
        },
        "pause": {
          "editor": 0,
          "metrics": 0,
          "structure": 0,
          "toolbar": 0,
        },
        "type": {
          "editor": 1,
          "metrics": 1,
          "structure": 1,
          "toolbar": 0,
        },
        "typeAgain": {
          "editor": 1,
          "metrics": 0,
          "structure": 0,
          "toolbar": 0,
        },
      }
    `);
  });

  it('moving the caret', async () => {
    const ws = await settledWorkspace();
    const second = SAMPLE_TEXT.indexOf('. ') + 2;
    ws.moveCaret(1);
    expect({
      withinSentence: ws.commitsDuring(() => ws.moveCaret(2)),
      toAnotherSentence: ws.commitsDuring(() => ws.moveCaret(second)),
      toSameOffset: ws.commitsDuring(() => ws.moveCaret(second)),
      selectRange: ws.commitsDuring(() => ws.select(second, second + 10)),
      collapse: ws.commitsDuring(() => ws.moveCaret(second)),
    }).toMatchInlineSnapshot(`
      {
        "collapse": {
          "editor": 0,
          "metrics": 2,
          "structure": 0,
          "toolbar": 0,
        },
        "selectRange": {
          "editor": 0,
          "metrics": 2,
          "structure": 0,
          "toolbar": 0,
        },
        "toAnotherSentence": {
          "editor": 0,
          "metrics": 0,
          "structure": 1,
          "toolbar": 0,
        },
        "toSameOffset": {
          "editor": 0,
          "metrics": 0,
          "structure": 0,
          "toolbar": 0,
        },
        "withinSentence": {
          "editor": 0,
          "metrics": 0,
          "structure": 0,
          "toolbar": 0,
        },
      }
    `);
    expect(ws.store.getState().selection).toEqual({
      start: second,
      end: second,
    });
    ws.select(second, second + 10);
    expect(ws.container.textContent).toContain('Selection · 1 sentence');
  });

  it('highlighting and hovering', async () => {
    const ws = await settledWorkspace();
    const { toggleHighlight, setHover } = ws.store.getState();
    const highlight = { id: 'test', spans: [{ start: 0, end: 20 }] };
    expect({
      highlight: ws.commitsDuring(() => act(() => toggleHighlight(highlight))),
      unhighlight: ws.commitsDuring(() =>
        act(() => toggleHighlight(highlight)),
      ),
      hover: ws.commitsDuring(() => act(() => setHover({ tokenKey: '0.0.1' }))),
      unhover: ws.commitsDuring(() => act(() => setHover(null))),
    }).toMatchInlineSnapshot(`
      {
        "highlight": {
          "editor": 1,
          "metrics": 0,
          "structure": 1,
          "toolbar": 0,
        },
        "hover": {
          "editor": 1,
          "metrics": 0,
          "structure": 1,
          "toolbar": 0,
        },
        "unhighlight": {
          "editor": 1,
          "metrics": 0,
          "structure": 1,
          "toolbar": 0,
        },
        "unhover": {
          "editor": 1,
          "metrics": 0,
          "structure": 1,
          "toolbar": 0,
        },
      }
    `);
  });

  it('scrolling a long document', async () => {
    workspace = await mountWorkspace();
    workspace.paste(
      Array.from({ length: 1000 }, (_, i) => `Sentence ${i}.`).join('\n'),
    );
    workspace.settle();
    const viewport = Math.ceil(window.innerHeight / PARAGRAPH_HEIGHT);
    expect({
      quarterViewport: workspace.commitsDuring(() =>
        workspace.scrollToParagraph(Math.floor(viewport / 4)),
      ),
      fiveViewports: workspace.commitsDuring(() =>
        workspace.scrollToParagraph(5 * viewport),
      ),
    }).toMatchInlineSnapshot(`
      {
        "fiveViewports": {
          "editor": 1,
          "metrics": 0,
          "structure": 1,
          "toolbar": 0,
        },
        "quarterViewport": {
          "editor": 0,
          "metrics": 0,
          "structure": 0,
          "toolbar": 0,
        },
      }
    `);
  });
});
