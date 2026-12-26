import assert from 'node:assert/strict';
import { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import express from 'express';
import { Server } from 'node:http';
import { chooseNodeKey, requireNodeKey } from '../src/auth';

const KEY = 'test-only-key-0123456789';
let server: Server;
let url: string;
let calls = 0;

before(async () => {
    const app = express();
    app.use(requireNodeKey(KEY));
    app.all('*', (req, res) => { calls++; res.send('done'); });
    await new Promise<void>(ready => { server = app.listen(0, ready); });
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => { server.close(); });

const ask = async (method: string, authorization?: string) => {
    calls = 0;
    const res = await fetch(url + '/stop', { method, headers: authorization === undefined ? {} : { authorization } });
    return { status: res.status, reached: calls };
};

test('reading needs no key', async () => {
    assert.deepEqual(await ask('GET'), { status: 200, reached: 1 });
});

for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    test(`${method} without a key never reaches the route`, async () => {
        assert.deepEqual(await ask(method), { status: 401, reached: 0 });
    });
}

test('wrong or malformed keys are refused', async () => {
    for (const header of ['', 'Bearer', 'Bearer ', 'Bearer wrong', KEY, `Basic ${KEY}`, `Bearer ${KEY}x`, `Bearer ${KEY.slice(0, -1)}`]) {
        assert.deepEqual(await ask('POST', header), { status: 401, reached: 0 }, header);
    }
});

test('the right key is let through', async () => {
    assert.deepEqual(await ask('POST', `Bearer ${KEY}`), { status: 200, reached: 1 });
});

test('without a configured key, each start gets its own random one', () => {
    const [a, b] = [chooseNodeKey(undefined), chooseNodeKey('')];
    assert.ok(a.generated && b.generated);
    assert.ok(a.key.length >= 32);
    assert.notEqual(a.key, b.key);
});

test('a configured key is used, unless it is short enough to guess', () => {
    assert.deepEqual(chooseNodeKey(KEY), { key: KEY, generated: false });
    assert.throws(() => chooseNodeKey('short'), /at least 16/);
});
