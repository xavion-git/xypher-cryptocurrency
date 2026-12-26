import { Block } from '../../core/models/block.model';

/** Low enough to finish in a moment, high enough to see the attempts climb. */
export const LAB_DIFFICULTY = 14;
const BATCH = 500;

/** Must stay identical to calculateHash in the backend's src/blockchain.ts. */
export async function hashBlock(b: Block): Promise<string> {
  const text = b.index + b.previousHash + b.timestamp + JSON.stringify(b.data) + b.difficulty + b.nonce;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function meetsDifficulty(hash: string, difficulty: number): boolean {
  const bits = Array.from(hash, c => parseInt(c, 16).toString(2).padStart(4, '0')).join('');
  return bits.startsWith('0'.repeat(difficulty));
}

/** Why each block is invalid, or '' if it is fine. The same checks a node makes, in chain order. */
export async function findProblems(blocks: Block[]): Promise<string[]> {
  const hashes = await Promise.all(blocks.map(hashBlock));
  let brokenAt: number | null = null;
  return blocks.map((b, i) => {
    let problem = '';
    if (brokenAt !== null) problem = `Builds on block ${brokenAt}, which is broken`;
    else if (i > 0 && b.previousHash !== blocks[i - 1].hash) problem = `Points to the old hash of block ${b.index - 1}`;
    else if (hashes[i] !== b.hash) problem = 'Contents no longer match the hash';
    else if (!meetsDifficulty(b.hash, b.difficulty)) problem = 'Hash does not meet the difficulty';
    if (problem && brokenAt === null) brokenAt = b.index;
    return problem;
  });
}

/** Tries nonces until the hash has enough leading zeros. Returns null if cancelled. */
export async function mine(block: Block, onAttempts: (n: number) => void, cancelled: () => boolean): Promise<Block | null> {
  for (let start = 0; !cancelled(); start += BATCH) {
    const tries = Array.from({ length: BATCH }, (_, i) => ({ ...block, difficulty: LAB_DIFFICULTY, nonce: start + i }));
    const hashes = await Promise.all(tries.map(hashBlock));
    const won = hashes.findIndex(h => meetsDifficulty(h, LAB_DIFFICULTY));
    onAttempts(won < 0 ? start + BATCH : start + won + 1);
    if (won >= 0) return cancelled() ? null : { ...tries[won], hash: hashes[won] };
    await new Promise(r => setTimeout(r)); // let the page paint the counter
  }
  return null;
}
