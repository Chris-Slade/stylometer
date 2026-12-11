/** A run of consecutive values shown as one bar; `start` and `end` are inclusive indices. */
export interface ValueGroup {
  start: number;
  end: number;
  /** The mean of the grouped values, to one decimal place. */
  value: number;
}

/** Groups consecutive values into at most `maxGroups` equal-sized runs, keeping order. */
export function groupValues(
  values: readonly number[],
  maxGroups: number,
): ValueGroup[] {
  const size = Math.max(1, Math.ceil(values.length / Math.max(1, maxGroups)));
  const groups: ValueGroup[] = [];
  for (let start = 0; start < values.length; start += size) {
    const end = Math.min(start + size, values.length) - 1;
    let sum = 0;
    for (let i = start; i <= end; i++) sum += values[i];
    groups.push({
      start,
      end,
      value: Math.round((10 * sum) / (end - start + 1)) / 10,
    });
  }
  return groups;
}
