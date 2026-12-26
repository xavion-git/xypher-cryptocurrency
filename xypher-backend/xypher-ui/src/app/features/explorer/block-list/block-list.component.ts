import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BlockchainService } from '../../../core/services/blockchain.service';

@Component({
  selector: 'app-block-list',
  standalone: false,
  templateUrl: './block-list.component.html',
  styleUrls: ['./block-list.component.scss']
})
export class BlockListComponent {
  private blocks = toSignal(inject(BlockchainService).blocks$, { initialValue: [] });

  term = signal('');
  limit = signal(50);

  matches = computed(() => {
    const term = this.term().trim().toLowerCase();
    const newestFirst = [...this.blocks()].reverse();
    if (!term) return newestFirst;
    // A short number means a block number; anything longer is part of a hash.
    if (/^\d{1,7}$/.test(term)) return newestFirst.filter(b => b.index === Number(term));
    return newestFirst.filter(b => b.hash.includes(term) || b.previousHash.includes(term));
  });
  shown = computed(() => this.matches().slice(0, this.limit()));

  search(term: string): void {
    this.term.set(term);
    this.limit.set(50);
  }
}
