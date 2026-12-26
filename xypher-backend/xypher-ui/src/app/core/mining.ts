import { Block } from './models/block.model';

const BATCH = 500;

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

/** Must stay identical to calculateHash in the backend's src/blockchain.ts. */
export function hashBlock(b: Block): Promise<string> {
  return sha256(b.index + b.previousHash + b.timestamp + JSON.stringify(b.data) + b.difficulty + b.nonce);
}

export function meetsDifficulty(hash: string, difficulty: number): boolean {
  const bits = Array.from(hash, c => parseInt(c, 16).toString(2).padStart(4, '0')).join('');
  return bits.startsWith('0'.repeat(difficulty));
}

/** Tries nonces until the hash meets the block's difficulty. Returns null if cancelled. */
export async function mine(block: Block, onAttempts?: (n: number) => void, cancelled = () => false): Promise<Block | null> {
  for (let start = 0; !cancelled(); start += BATCH) {
    const tries = Array.from({ length: BATCH }, (_, i) => ({ ...block, nonce: start + i }));
    const hashes = await Promise.all(tries.map(hashBlock));
    const won = hashes.findIndex(h => meetsDifficulty(h, block.difficulty));
    onAttempts?.(won < 0 ? start + BATCH : start + won + 1);
    if (won >= 0) return cancelled() ? null : { ...tries[won], hash: hashes[won] };
    await new Promise(r => setTimeout(r)); // let the page paint
  }
  return null;
}
