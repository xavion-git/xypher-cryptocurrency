import { Block } from '../../core/models/block.model';

export interface BlockTime { index: number; hash: string; seconds: number; }

/** Seconds each block took. Genesis has a fixed 2016 timestamp, so block 1 has no meaningful time. */
export function blockTimes(blocks: Block[]): BlockTime[] {
  return blocks.slice(2).map((b, i) => ({
    index: b.index,
    hash: b.hash,
    seconds: Math.max(0, b.timestamp - blocks[i + 1].timestamp)
  }));
}

export function shortTime(s: number): string {
  if (s < 60) return `${Math.round(s)}s`;
  if (s < 3600) return `${Math.round(s / 60)}m`;
  if (s < 86400) return `${Math.round(s / 3600)}h`;
  return `${Math.round(s / 86400)}d`;
}

export function ago(timestamp: number, now = Date.now() / 1000): string {
  const s = Math.max(0, now - timestamp);
  return s < 10 ? 'just now' : `${shortTime(s)} ago`;
}

/** A smooth curve through the block times, on an 835 x 230 canvas. Log scale: gaps run from seconds to days. */
export function wavePath(seconds: number[]): { line: string; fill: string } {
  if (!seconds.length) return { line: '', fill: '' };
  const logs = seconds.map(s => Math.log1p(s));
  const lo = Math.min(...logs), span = Math.max(...logs) - lo;
  const ys = logs.map(v => span ? 150 - (v - lo) / span * 110 : 95);
  const pts = [
    [0, ys[0] + 8],
    ...ys.map((y, i) => [(i + 0.5) / ys.length * 835, y]),
    [835, ys[ys.length - 1] + 8]
  ];
  const r = (n: number) => +n.toFixed(1);
  let line = `M0,${r(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mid = r((x0 + x1) / 2);
    line += ` C${mid},${r(y0)} ${mid},${r(y1)} ${r(x1)},${r(y1)}`;
  }
  return { line, fill: `${line} L835,230 L0,230 Z` };
}
