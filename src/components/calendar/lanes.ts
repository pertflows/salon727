/**
 * Greedy lane assignment for overlapping calendar events so simultaneous
 * appointments render side-by-side instead of stacking.
 */
export interface LanedEvent<T> {
  item: T;
  lane: number;
  laneCount: number;
}

export function assignLanes<T>(
  items: T[],
  getStart: (item: T) => number,
  getEnd: (item: T) => number
): LanedEvent<T>[] {
  const sorted = [...items].sort((a, b) => getStart(a) - getStart(b));
  const laneEnds: number[] = [];
  const placed: Array<{ item: T; lane: number }> = [];

  for (const item of sorted) {
    const start = getStart(item);
    let lane = laneEnds.findIndex((end) => end <= start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(0);
    }
    laneEnds[lane] = getEnd(item);
    placed.push({ item, lane });
  }

  // Compute the number of lanes each event actually overlaps with, so a
  // solo event still spans the full column width.
  return placed.map((entry) => {
    const start = getStart(entry.item);
    const end = getEnd(entry.item);
    const overlapping = placed.filter(
      (other) => getStart(other.item) < end && getEnd(other.item) > start
    );
    const laneCount = Math.max(...overlapping.map((o) => o.lane)) + 1;
    return { item: entry.item, lane: entry.lane, laneCount };
  });
}
