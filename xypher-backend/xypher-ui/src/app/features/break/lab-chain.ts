import { hashBlock, meetsDifficulty } from '../../core/mining';
import { Block } from '../../core/models/block.model';

/** Low enough to finish in a moment, high enough to see the attempts climb. */
export const LAB_DIFFICULTY = 14;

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
