import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';
import { BlockchainService } from '../../../core/services/blockchain.service';
import { Block } from '../../../core/models/block.model';

@Component({
  selector: 'app-block-detail',
  standalone: false,
  templateUrl: './block-detail.component.html'
})
export class BlockDetailComponent {
  private chain = inject(BlockchainService);
  block = signal<Block | null>(null);
  missing = signal(false);

  constructor() {
    // Follows the URL, so "previous hash" links work without leaving the page.
    inject(ActivatedRoute).paramMap.pipe(
      switchMap(params => this.chain.getBlock(params.get('hash') ?? '').pipe(catchError(() => of(null)))),
      takeUntilDestroyed()
    ).subscribe(block => {
      this.block.set(block);
      this.missing.set(!block);
    });
  }
}
