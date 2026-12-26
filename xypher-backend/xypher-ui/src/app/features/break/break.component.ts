import { DecimalPipe } from '@angular/common';
import { Component, OnDestroy, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Block } from '../../core/models/block.model';
import { BlockchainService } from '../../core/services/blockchain.service';
import { mine } from '../../core/mining';
import { LAB_DIFFICULTY, findProblems } from './lab-chain';

const SHOWN = 5;

/** A copy of the newest blocks to tamper with. Nothing here is ever sent to the node. */
@Component({
  selector: 'app-break',
  standalone: true,
  imports: [DecimalPipe, RouterLink],
  templateUrl: './break.component.html',
  styleUrl: './break.component.scss'
})
export class BreakComponent implements OnDestroy {
  private real = toSignal(inject(BlockchainService).blocks$, { initialValue: [] as Block[] });
  private run = 0;
  private check = 0;

  readonly difficulty = LAB_DIFFICULTY;
  online = toSignal(inject(BlockchainService).online$, { initialValue: null });
  blocks = signal<Block[]>([]);
  problems = signal<string[]>([]);
  mining = signal<number | null>(null);
  attempts = signal(0);
  totalAttempts = signal(0);
  rebuilt = signal(0);

  chainLength = computed(() => this.real().length);
  ready = computed(() => this.blocks().length > 1);
  firstBroken = computed(() => this.problems().findIndex(Boolean));
  brokenCount = computed(() => this.problems().filter(Boolean).length);
  changed = computed(() => this.rebuilt() > 0 || this.brokenCount() > 0);

  constructor() {
    // Copy the chain once. Later blocks must not wipe out what the visitor is doing.
    effect(() => {
      if (this.real().length > 2) untracked(() => { if (!this.ready()) this.reset(); });
    });
  }

  ngOnDestroy(): void { this.run++; }

  reset(): void {
    this.run++;
    this.mining.set(null);
    this.attempts.set(0);
    this.totalAttempts.set(0);
    this.rebuilt.set(0);
    this.update(structuredClone(this.real().slice(1).slice(-SHOWN)));
  }

  /** The payment shown on a card: the last transaction, which is the mining reward if it is the only one. */
  shownTx(b: Block) { return b.data[b.data.length - 1].txOuts[0]; }

  edit(i: number, value: string): void {
    this.update(this.blocks().map((b, n) => {
      if (n !== i) return b;
      const copy = structuredClone(b);
      this.shownTx(copy).amount = Number(value) || 0;
      return copy;
    }));
  }

  async remine(i: number): Promise<void> {
    const run = ++this.run;
    const block = this.blocks()[i];
    const previousHash = i ? this.blocks()[i - 1].hash : block.previousHash;
    this.attempts.set(0);
    this.mining.set(i);
    const mined = await mine({ ...block, previousHash, difficulty: LAB_DIFFICULTY }, n => { if (run === this.run) this.attempts.set(n); }, () => run !== this.run);
    if (!mined) return;
    this.totalAttempts.update(n => n + this.attempts());
    this.rebuilt.update(n => n + 1);
    await this.update(this.blocks().map((b, n) => n === i ? mined : b));
    if (run === this.run) this.mining.set(null);
  }

  private async update(blocks: Block[]): Promise<void> {
    const check = ++this.check;
    this.blocks.set(blocks);
    const problems = await findProblems(blocks);
    if (check === this.check) this.problems.set(problems);
  }
}
