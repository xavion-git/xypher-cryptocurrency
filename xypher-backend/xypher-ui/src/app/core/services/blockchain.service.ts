import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, forkJoin, of, timer } from 'rxjs';
import { tap, catchError, exhaustMap, filter } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Block, Transaction, UnspentTxOut } from '../models/block.model';

@Injectable({ providedIn: 'root' })
export class BlockchainService {
  private apiUrl = environment.apiUrl;

  private blocksSubject = new BehaviorSubject<Block[]>([]);
  public blocks$ = this.blocksSubject.asObservable();

  private transactionPoolSubject = new BehaviorSubject<Transaction[]>([]);
  public transactionPool$ = this.transactionPoolSubject.asObservable();

  private peersSubject = new BehaviorSubject<string[]>([]);
  public peers$ = this.peersSubject.asObservable();

  // null until the first answer, so the UI can tell "connecting" from "offline"
  private onlineSubject = new BehaviorSubject<boolean | null>(null);
  public online$ = this.onlineSubject.asObservable();

  constructor(private http: HttpClient) {
    // Other nodes can mine at any time, so keep the chain, mempool and peers fresh.
    timer(0, 5000).pipe(
      filter(() => !document.hidden),
      exhaustMap(() => forkJoin([this.getBlockchain(), this.getTransactionPool(), this.getPeers()]))
    ).subscribe();
  }

  getBlockchain(): Observable<Block[]> {
    return this.http.get<Block[]>(`${this.apiUrl}/blocks`).pipe(
      tap(blocks => {
        const tip = this.blocksSubject.value.at(-1)?.hash;
        if (blocks.at(-1)?.hash !== tip) this.blocksSubject.next(blocks);
        this.onlineSubject.next(true);
      }),
      catchError(() => {
        this.onlineSubject.next(false);
        return of([]);
      })
    );
  }

  loadBlockchain(): void { this.getBlockchain().subscribe(); }

  getBlock(hash: string): Observable<Block> {
    return this.http.get<Block>(`${this.apiUrl}/block/${hash}`);
  }

  getTransaction(id: string): Observable<Transaction> {
    return this.http.get<Transaction>(`${this.apiUrl}/transaction/${id}`);
  }

  getUnspentTxOuts(): Observable<UnspentTxOut[]> {
    return this.http.get<UnspentTxOut[]>(`${this.apiUrl}/unspentTransactionOutputs`);
  }

  getAddressUnspentTxOuts(address: string): Observable<{ unspentTxOuts: UnspentTxOut[] }> {
    return this.http.get<{ unspentTxOuts: UnspentTxOut[] }>(`${this.apiUrl}/address/${address}`);
  }

  mineBlock(): Observable<Block> {
    return this.http.post<Block>(`${this.apiUrl}/mineBlock`, {}).pipe(
      tap(() => {
        this.loadBlockchain();
        this.loadTransactionPool();
      })
    );
  }

  mineTransaction(address: string, amount: number): Observable<Block> {
    return this.http.post<Block>(`${this.apiUrl}/mineTransaction`, { address, amount }).pipe(
      tap(() => {
        this.loadBlockchain();
        this.loadTransactionPool();
      })
    );
  }

  sendTransaction(address: string, amount: number): Observable<Transaction> {
    return this.http.post<Transaction>(`${this.apiUrl}/sendTransaction`, { address, amount }).pipe(
      tap(() => this.loadTransactionPool())
    );
  }

  getTransactionPool(): Observable<Transaction[]> {
    return this.http.get<Transaction[]>(`${this.apiUrl}/transactionPool`).pipe(
      tap(pool => this.transactionPoolSubject.next(pool)),
      catchError(() => of([]))
    );
  }

  loadTransactionPool(): void { this.getTransactionPool().subscribe(); }

  getPeers(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/peers`).pipe(
      tap(peers => this.peersSubject.next(peers)),
      catchError(() => of([]))
    );
  }

  /** Succeeds only if the key fits. Changes nothing on the node. */
  checkKey(key: string): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/unlock`, {}, { headers: { Authorization: `Bearer ${key}` } });
  }

  addPeer(peer: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/addPeer`, { peer });
  }
}
