import { Component, inject, signal } from '@angular/core';
import { BlockchainService } from '../../core/services/blockchain.service';
import { WalletService } from '../../core/services/wallet.service';

@Component({
  selector: 'app-mining',
  standalone: false,
  templateUrl: './mining.component.html',
  styleUrls: ['./mining.component.scss']
})
export class MiningComponent {
  private chain = inject(BlockchainService);
  private wallet = inject(WalletService);

  transactionPool$ = this.chain.transactionPool$;
  mining = signal(false);
  result = signal<{ text: string; failed: boolean } | null>(null);

  startMining(): void {
    this.mining.set(true);
    this.result.set(null);

    this.chain.mineBlock().subscribe({
      next: (block) => {
        this.mining.set(false);
        this.result.set({ text: `Block ${block.index} mined. You earned ${block.data[0].txOuts[0].amount} XYP.`, failed: false });
        this.wallet.loadWalletData();
      },
      error: (err) => {
        this.mining.set(false);
        this.result.set({ text: `Mining failed: ${err.message}`, failed: true });
      }
    });
  }
}
