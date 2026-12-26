import { Component, OnDestroy, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DEMO } from './core/demo/demo';
import { BlockchainService } from './core/services/blockchain.service';

const BACKGROUNDS = ['greywaves', 'dawnvalley', 'blacklines', 'minetunnel'];
const BACKGROUND_SECONDS = 20;

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnDestroy {
  private chain = inject(BlockchainService);
  online = toSignal(this.chain.online$, { initialValue: null });
  pool = toSignal(this.chain.transactionPool$, { initialValue: [] });

  readonly links = [
    { path: '/dashboard', label: 'Dashboard', icon: '#i-grid' },
    { path: '/explorer', label: 'Explorer', icon: '#i-blocks' },
    { path: '/wallet', label: 'Wallet', icon: '#i-wallet' },
    { path: '/network', label: 'Network', icon: '#i-globe' },
    { path: '/mining', label: 'Mining', icon: '#i-pick' },
    { path: '/break', label: 'Break the Chain', icon: '#i-break' }
  ];

  readonly demo = DEMO;
  readonly backgrounds = BACKGROUNDS;
  /** Backgrounds shown so far. Keeps counting up, so each photo loads one turn before it is needed. */
  turn = signal(0);
  private timer?: ReturnType<typeof setInterval>;

  constructor() { this.startCycle(); }
  ngOnDestroy(): void { clearInterval(this.timer); }

  nextBackground(): void {
    this.turn.update(n => n + 1);
    this.startCycle();
  }

  private startCycle(): void {
    clearInterval(this.timer);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.timer = setInterval(() => this.turn.update(n => n + 1), BACKGROUND_SECONDS * 1000);
  }
}
