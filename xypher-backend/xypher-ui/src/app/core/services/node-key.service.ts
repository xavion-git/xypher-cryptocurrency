import { Injectable, signal } from '@angular/core';

const STORAGE = 'xypher-node-key';

/** The key that unlocks mining, sending and adding peers. Kept for this tab only, and gone once it closes. */
@Injectable({ providedIn: 'root' })
export class NodeKeyService {
  private stored = signal(sessionStorage.getItem(STORAGE) ?? '');
  readonly key = this.stored.asReadonly();

  set(key: string): void {
    sessionStorage.setItem(STORAGE, key);
    this.stored.set(key);
  }

  clear(): void {
    sessionStorage.removeItem(STORAGE);
    this.stored.set('');
  }
}
