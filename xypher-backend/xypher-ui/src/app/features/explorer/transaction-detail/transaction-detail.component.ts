import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';
import { BlockchainService } from '../../../core/services/blockchain.service';
import { Transaction } from '../../../core/models/block.model';

@Component({
  selector: 'app-transaction-detail',
  standalone: false,
  templateUrl: './transaction-detail.component.html',
  styles: `.amount { flex: none; }`
})
export class TransactionDetailComponent {
  private chain = inject(BlockchainService);
  transaction = signal<Transaction | null>(null);
  missing = signal(false);

  constructor() {
    inject(ActivatedRoute).paramMap.pipe(
      switchMap(params => this.chain.getTransaction(params.get('id') ?? '').pipe(catchError(() => of(null)))),
      takeUntilDestroyed()
    ).subscribe(tx => {
      this.transaction.set(tx);
      this.missing.set(!tx);
    });
  }
}
