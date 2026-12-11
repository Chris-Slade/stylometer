// @vitest-environment happy-dom
import { fireEvent, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vite-plus/test';

import { SAMPLE_TEXT } from '#/content/sample';
import { mountWorkspace, type MountedWorkspace } from '#/test/workspace';

let workspace: MountedWorkspace;

afterEach(() => workspace.unmount());

function distributionValues(title: string) {
  const heading = within(workspace.container).getByText(title);
  return [
    ...heading.parentElement!.querySelectorAll('.MuiButtonBase-root'),
  ].map((row) => row.lastElementChild!.textContent);
}

describe('distribution values', () => {
  it('switches between counts and percentages of the total', async () => {
    workspace = await mountWorkspace();
    workspace.paste(SAMPLE_TEXT);
    workspace.settle();

    const counts = distributionValues('Sentence types').map(Number);
    expect(counts.every((count) => Number.isInteger(count) && count > 0)).toBe(
      true,
    );

    fireEvent.click(within(workspace.container).getByText('Percent'));
    const total = counts.reduce((sum, count) => sum + count, 0);
    const format = new Intl.NumberFormat(undefined, {
      style: 'percent',
      maximumSignificantDigits: 2,
    });
    expect(distributionValues('Sentence types')).toEqual(
      counts.map((count) => format.format(count / total)),
    );

    fireEvent.click(within(workspace.container).getByText('Count'));
    expect(distributionValues('Sentence types').map(Number)).toEqual(counts);
  });
});
