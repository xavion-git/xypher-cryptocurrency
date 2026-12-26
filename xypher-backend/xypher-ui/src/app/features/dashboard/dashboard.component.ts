import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { timer } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DEMO } from '../../core/demo/demo';
import { BlockchainService } from '../../core/services/blockchain.service';
import { WalletService } from '../../core/services/wallet.service';
import { ago, blockTimes, shortTime, wavePath } from './block-times';

@Component({
  selector: 'app-dashboard',
  standalone: false,
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  host: { '[class.settled]': 'tick() > 0' }
})
export class DashboardComponent {
  private chain = inject(BlockchainService);
  private wallet = inject(WalletService);
  protected tick = toSignal(timer(0, 10000), { initialValue: 0 });

  blocks = toSignal(this.chain.blocks$, { initialValue: [] });
  pool = toSignal(this.chain.transactionPool$, { initialValue: [] });
  peers = toSignal(this.chain.peers$, { initialValue: [] });
  online = toSignal(this.chain.online$, { initialValue: null });
  balance = toSignal(this.wallet.balance$, { initialValue: 0 });

  readonly demo = DEMO;
  tip = computed(() => this.blocks().at(-1));

  headline = computed<[string, string]>(() => {
    if (this.online() === false) return ['No Signal', 'from the Node'];
    if (!this.tip()) return ['Connecting', 'to the Node'];
    const waiting = this.pool().length;
    const height = this.blocks().length - 1;
    if (waiting > 0) return [`${waiting} Waiting`, `for Block ${height + 1}`];
    return height === 0 ? ['Blank Chain', 'Ready to Mine'] : [`Block ${height}`, 'Joined the Chain'];
  });

  summary = computed(() => {
    this.tick();
    const tip = this.tip();
    if (this.online() === false) return `Can't reach ${environment.apiUrl}. Start the node and this page will reconnect by itself.`;
    if (!tip) return 'Fetching the chain from the node.';
    if (tip.index === 0) return 'Only the genesis block exists so far. Mine a block to start the chain.';
    const waiting = this.pool().length;
    const mempool = waiting === 0 ? 'No transactions are waiting.'
      : waiting === 1 ? 'One transaction is waiting for the next block.'
      : `${waiting} transactions are waiting for the next block.`;
    return `Block ${tip.index} was mined ${ago(tip.timestamp)} at difficulty ${tip.difficulty}. ${mempool}${DEMO ? ' This demo chain lives in your browser, so it is all yours.' : ''}`;
  });

  chart = computed(() => {
    const times = blockTimes(this.blocks()).slice(-6);
    return {
      key: this.tip()?.hash,
      blocks: times.map(t => ({ index: t.index, hash: t.hash, label: shortTime(t.seconds) })),
      ...wavePath(times.map(t => t.seconds))
    };
  });

  balanceText = computed(() => this.online() === false && !this.balance() ? '?' : this.balance().toLocaleString('en', { maximumFractionDigits: 2 }));
}
