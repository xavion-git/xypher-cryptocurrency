import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    getCoinbaseTransaction, getPublicKey, processTransactions, signTxIn,
    Transaction, TxIn, TxOut, UnspentTxOut, validateTransaction
} from '../src/transaction';
import { addToTransactionPool, getTransactionPool } from '../src/transactionPool';
import { createTransaction, generatePrivateKey, getBalance } from '../src/wallet';

console.log = () => {}; // the validators explain every rejection; keep the test output readable

const key = generatePrivateKey().padStart(64, '0');
const me = getPublicKey(key);
const them = getPublicKey(generatePrivateKey().padStart(64, '0'));
const coins = [new UnspentTxOut('a'.repeat(64), 0, me, 50)];

/** A correctly signed payment built by hand, as a dishonest node could send it. */
const forge = (...amounts: number[]): Transaction => {
    const tx = new Transaction(
        [new TxIn(coins[0].txOutId, 0, '')],
        amounts.map((amount, i) => new TxOut(i === 0 ? them : me, amount))
    );
    tx.txIns[0].signature = signTxIn(tx, 0, key, coins);
    return tx;
};

const bad: [string, number][] = [
    ['negative', -1000], ['a negative fraction', -0.01], ['zero', 0], ['NaN', NaN], ['Infinity', Infinity]
];

for (const [name, amount] of bad) {
    test(`the wallet refuses to send ${name}`, () => {
        assert.throws(() => createTransaction(them, amount, key, coins, []), /greater than 0/);
    });

    test(`a forged payment of ${name} is invalid`, () => {
        assert.equal(validateTransaction(forge(amount), coins), false);
    });
}

test('a negative payment cannot be hidden behind larger change', () => {
    const tx = forge(-1000, 1050); // adds up to exactly the 50 that went in
    assert.equal(validateTransaction(tx, coins), false);
    assert.throws(() => addToTransactionPool(tx, coins), /invalid tx/);
    assert.equal(getTransactionPool().length, 0);
});

test('a block containing a negative payment is rejected', () => {
    const reward = getCoinbaseTransaction(me, 1, [], coins);
    assert.equal(processTransactions([reward, forge(-1000, 1050)], coins, 1), null);
});

test('normal payments still work and no coins appear or vanish', () => {
    for (const amount of [0.5, 20, 50]) {
        const tx = createTransaction(them, amount, key, coins, []);
        assert.equal(validateTransaction(tx, coins), true);
        const after = processTransactions([getCoinbaseTransaction(me, 1, [tx], coins), tx], coins, 1);
        assert.ok(after);
        assert.equal(getBalance(them, after), amount);
        assert.equal(getBalance(me, after), 50 - amount + 50); // change plus the block reward
    }
});
