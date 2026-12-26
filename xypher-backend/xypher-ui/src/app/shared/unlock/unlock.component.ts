import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DEMO } from '../../core/demo/demo';
import { BlockchainService } from '../../core/services/blockchain.service';
import { NodeKeyService } from '../../core/services/node-key.service';

/** Asks for the node's key. Shows nothing once the node is unlocked. */
@Component({
  selector: 'app-unlock',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (!demo && !nodeKey.key()) {
      <form class="card" (ngSubmit)="unlock()">
        <h2>This node is locked</h2>
        <label for="node-key">Enter its key to mine, send XYP or add peers. The node prints it when it starts, unless you set NODE_KEY yourself.</label>
        <div>
          <input id="node-key" name="key" type="password" class="field" autocomplete="off" [(ngModel)]="typed" placeholder="Node key">
          <button class="btn" [disabled]="checking()">{{ checking() ? 'Checking' : 'Unlock' }}</button>
        </div>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      </form>
    }
  `,
  styles: [`
    :host:empty { display: none; }
    label { display: block; max-width: 75ch; line-height: 1.5; margin-bottom: calc(14 * var(--u)); }
    div { display: flex; gap: calc(12 * var(--u)); }
    .error { margin-top: calc(12 * var(--u)); font-weight: 500; }
  `]
})
export class UnlockComponent {
  private chain = inject(BlockchainService);
  protected nodeKey = inject(NodeKeyService);

  protected readonly demo = DEMO;
  typed = '';
  checking = signal(false);
  error = signal('');

  unlock(): void {
    const key = this.typed.trim();
    if (!key) { this.error.set('Enter the node key.'); return; }
    this.checking.set(true);
    this.error.set('');
    this.chain.checkKey(key).subscribe({
      next: () => {
        this.checking.set(false);
        this.typed = '';
        this.nodeKey.set(key);
      },
      error: (err) => {
        this.checking.set(false);
        this.error.set(err.status === 401 ? "That key doesn't match this node." : err.message);
      }
    });
  }
}
