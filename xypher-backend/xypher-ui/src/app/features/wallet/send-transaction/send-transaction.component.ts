import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { DEMO, DEMO_FRIEND } from '../../../core/demo/demo';
import { BlockchainService } from '../../../core/services/blockchain.service';
import { WalletService } from '../../../core/services/wallet.service';

@Component({
  selector: 'app-send-transaction',
  standalone: false,
  templateUrl: './send-transaction.component.html',
  styleUrls: ['./send-transaction.component.scss']
})
export class SendTransactionComponent {
  recipientAddress = new FormControl('', [
    Validators.required,
    Validators.minLength(130),
    Validators.maxLength(130),
    Validators.pattern('^[a-fA-F0-9]+$')
  ]);
  amount = new FormControl<number | null>(null, [Validators.required, Validators.min(1)]);
  mineImmediately = new FormControl(false);
  form = new FormGroup({
    recipientAddress: this.recipientAddress,
    amount: this.amount,
    mineImmediately: this.mineImmediately
  });

  readonly demo = DEMO;
  loading = signal(false);
  result = signal<{ text: string; failed: boolean } | null>(null);

  constructor(
    private blockchainService: BlockchainService,
    private walletService: WalletService
  ) {}

  onSubmit(): void {
    if (this.recipientAddress.invalid || this.amount.invalid) {
      this.recipientAddress.markAsTouched();
      this.amount.markAsTouched();
      return;
    }

    this.loading.set(true);
    this.result.set(null);

    const address = this.recipientAddress.value!;
    const amt = Number(this.amount.value);

    if (this.mineImmediately.value) {
      this.blockchainService.mineTransaction(address, amt).subscribe({
        next: (block) => {
          this.result.set({ text: `Sent. It was mined in block ${block.index}.`, failed: false });
          this.loading.set(false);
          this.resetForm();
          this.walletService.loadWalletData();
        },
        error: (err) => {
          this.result.set({ text: this.explain(err.message), failed: true });
          this.loading.set(false);
        }
      });
    } else {
      this.blockchainService.sendTransaction(address, amt).subscribe({
        next: (tx) => {
          this.result.set({ text: `Sent. Transaction ${tx.id.slice(0, 16)} is waiting for the next block.`, failed: false });
          this.loading.set(false);
          this.resetForm();
        },
        error: (err) => {
          this.result.set({ text: this.explain(err.message), failed: true });
          this.loading.set(false);
        }
      });
    }
  }

  useDemoAddress(): void { this.recipientAddress.setValue(DEMO_FRIEND); }

  private explain(message: string): string {
    return message.startsWith('Cannot create transaction from the available')
      ? 'Not enough spendable XYP. Coins in a pending transaction free up once it is mined.'
      : message;
  }

  private resetForm(): void {
    this.recipientAddress.reset('');
    this.amount.reset(null);
    this.mineImmediately.reset(false);
  }
}
