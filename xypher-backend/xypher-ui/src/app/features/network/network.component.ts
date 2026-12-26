import { Component, inject, signal } from '@angular/core';
import { DEMO } from '../../core/demo/demo';
import { BlockchainService } from '../../core/services/blockchain.service';

@Component({
  selector: 'app-network',
  standalone: false,
  templateUrl: './network.component.html',
  styleUrls: ['./network.component.scss']
})
export class NetworkComponent {
  private chain = inject(BlockchainService);

  readonly demo = DEMO;
  peers$ = this.chain.peers$;
  newPeerAddress = '';
  result = signal<{ text: string; failed: boolean } | null>(null);

  addPeer(): void {
    const peer = this.newPeerAddress.trim();
    if (!/^wss?:\/\/\S+$/.test(peer)) {
      this.result.set({ text: 'Enter an address that starts with ws:// or wss://', failed: true });
      return;
    }
    this.chain.addPeer(peer).subscribe({
      next: () => {
        this.newPeerAddress = '';
        this.result.set({ text: `Connecting to ${peer}. It shows up above once the connection opens.`, failed: false });
      },
      error: (err) => this.result.set({ text: `Couldn't add that peer: ${err.message}`, failed: true })
    });
  }
}
