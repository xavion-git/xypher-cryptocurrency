import { mine, sha256 } from '../mining';
import { Block, Transaction, TxOut, UnspentTxOut } from '../models/block.model';
import { DEMO_FRIEND } from './demo';

/**
 * A one-visitor Xypher node that runs in the page and answers the same requests as the backend.
 * Blocks are really hashed, linked and mined. Payments are not signed, because nobody else can reach this chain.
 */
const STORAGE = 'xypher-demo';
const REWARD = 50;
const DIFFICULTY = 10;
const SEED_GAPS = [14, 8, 11, 6, 17, 9]; // seconds between the blocks a new visitor starts with

interface State { address: string; blocks: Block[]; pool: Transaction[]; }

export class DemoError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

// The backend's genesis block
const GENESIS: Block = {
  index: 0, previousHash: '', timestamp: 1465154705,
  data: [{
    txIns: [{ signature: '', txOutId: '', txOutIndex: 0 }],
    txOuts: [{ address: '04bfcab8722991ae774db48f934ca79cfb7dd991229153b9f732ba5334aafcd8e7266e47076996b55a14bf9913ee3145ce0cfc1372ada8ada74bd287450313534a', amount: 50 }],
    id: 'e655f6a5f26dc9b4cac6e46f52336428287759cf81ef5ff10854f69d68f43fa3'
  }],
  hash: '91a73664bc84c0baa1fc75ea6e4aa6d1d20c5df664c724e3159aefc2e1186627', difficulty: 0, nonce: 0
};

let memory: State | null = null; // used when the browser blocks storage
let seeding: Promise<State> | null = null;
let lastWrite: Promise<unknown> = Promise.resolve();

function read(): State | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE) ?? 'null');
    if (saved?.address && saved.blocks?.length && Array.isArray(saved.pool)) return saved;
  } catch { /* blocked or damaged: fall through */ }
  return memory;
}

function save(state: State): void {
  memory = state;
  try { localStorage.setItem(STORAGE, JSON.stringify(state)); } catch { /* lasts until the tab closes */ }
}

async function load(): Promise<State> {
  const state = read();
  if (state) return state;
  seeding ??= seed().finally(() => { seeding = null; });
  return seeding;
}

async function seed(): Promise<State> {
  const random = crypto.getRandomValues(new Uint8Array(64));
  const address = '04' + Array.from(random, b => b.toString(16).padStart(2, '0')).join('');
  const state: State = { address, blocks: [GENESIS], pool: [] };
  let time = now() - SEED_GAPS.reduce((a, b) => a + b);
  for (const gap of SEED_GAPS) {
    time += gap;
    if (state.blocks.length === 4) state.pool.push(await pay(state, DEMO_FRIEND, 12));
    await mineInto(state, time);
  }
  save(state);
  return state;
}

const now = () => Math.round(Date.now() / 1000);

async function transaction(txIns: Transaction['txIns'], txOuts: TxOut[]): Promise<Transaction> {
  const id = await sha256(txIns.map(i => i.txOutId + i.txOutIndex).join('') + txOuts.map(o => o.address + o.amount).join(''));
  return { txIns, txOuts, id };
}

function unspent(state: State): UnspentTxOut[] {
  const txs = state.blocks.flatMap(b => b.data);
  const spent = new Set(txs.flatMap(t => t.txIns).map(i => `${i.txOutId}:${i.txOutIndex}`));
  return txs
    .flatMap(t => t.txOuts.map((o, i) => ({ txOutId: t.id, txOutIndex: i, address: o.address, amount: o.amount })))
    .filter(u => !spent.has(`${u.txOutId}:${u.txOutIndex}`));
}

async function pay(state: State, address: unknown, amount: unknown): Promise<Transaction> {
  if (typeof address !== 'string' || !/^04[0-9a-f]{128}$/i.test(address)) throw new DemoError('invalid address');
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) throw new DemoError('Amount must be a number greater than 0');
  const waiting = new Set(state.pool.flatMap(t => t.txIns).map(i => `${i.txOutId}:${i.txOutIndex}`));
  const coins: UnspentTxOut[] = [];
  let total = 0;
  for (const u of unspent(state)) {
    if (total >= amount) break;
    if (u.address !== state.address || waiting.has(`${u.txOutId}:${u.txOutIndex}`)) continue;
    coins.push(u);
    total += u.amount;
  }
  if (total < amount) throw new DemoError('Cannot create transaction from the available unspent transaction outputs.');
  const outs: TxOut[] = [{ address, amount }];
  if (total > amount) outs.push({ address: state.address, amount: total - amount });
  return transaction(coins.map(u => ({ txOutId: u.txOutId, txOutIndex: u.txOutIndex, signature: '' })), outs);
}

async function mineInto(state: State, timestamp: number): Promise<Block> {
  const tip = state.blocks[state.blocks.length - 1];
  const index = tip.index + 1;
  const reward = await transaction([{ txOutId: '', txOutIndex: index, signature: '' }], [{ address: state.address, amount: REWARD }]);
  const block = (await mine({
    index, previousHash: tip.hash, timestamp, data: [reward, ...state.pool], difficulty: DIFFICULTY, nonce: 0, hash: ''
  }))!;
  state.blocks.push(block);
  state.pool = [];
  return block;
}

/** One change at a time, so two quick clicks can't mine the same block or spend the same coins. */
function change<T>(action: (state: State) => Promise<T>): Promise<T> {
  const result = lastWrite.then(async () => {
    const state = structuredClone(await load());
    const value = await action(state);
    save(state);
    return value;
  });
  lastWrite = result.catch(() => {});
  return result;
}

export async function answer(method: string, path: string, body: any): Promise<unknown> {
  const [, route, param] = path.split('/');
  if (method === 'POST') {
    switch (route) {
      case 'mineBlock': return change(s => mineInto(s, now()));
      case 'sendTransaction': return change(async s => {
        const tx = await pay(s, body?.address, body?.amount);
        s.pool.push(tx);
        return tx;
      });
      case 'mineTransaction': return change(async s => {
        s.pool.push(await pay(s, body?.address, body?.amount));
        return mineInto(s, now());
      });
    }
    throw new DemoError('The demo runs alone in your browser.');
  }
  const state = await load();
  const found = <T>(value: T | undefined): T => {
    if (value === undefined) throw new DemoError('Not found', 404);
    return value;
  };
  switch (route) {
    case 'blocks': return state.blocks;
    case 'block': return found(state.blocks.find(b => b.hash === param));
    case 'transaction': return found(state.blocks.flatMap(b => b.data).find(t => t.id === param));
    case 'transactionPool': return state.pool;
    case 'peers': return [];
    case 'address': return param
      ? { unspentTxOuts: unspent(state).filter(u => u.address === param) }
      : { address: state.address };
    case 'balance': return { balance: unspent(state).filter(u => u.address === state.address).reduce((sum, u) => sum + u.amount, 0) };
    case 'unspentTransactionOutputs': return unspent(state);
  }
  throw new DemoError('Not found', 404);
}
