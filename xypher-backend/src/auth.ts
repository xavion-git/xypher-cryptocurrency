import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import { NextFunction, Request, Response } from 'express';

const MIN_KEY_LENGTH = 16;
const READ_ONLY = ['GET', 'HEAD', 'OPTIONS'];

/** Uses NODE_KEY if it is set. Otherwise makes a new key for this run, so a node is never left open. */
const chooseNodeKey = (configured: string | undefined): { key: string; generated: boolean } => {
    if (!configured) return { key: randomBytes(24).toString('hex'), generated: true };
    if (configured.length < MIN_KEY_LENGTH) throw Error(`NODE_KEY must be at least ${MIN_KEY_LENGTH} characters`);
    return { key: configured, generated: false };
};

const sha256 = (text: string): Buffer => createHash('sha256').update(text).digest();

/** Anyone may read the chain. Everything else changes the node or spends its coins, so it needs the key. */
const requireNodeKey = (key: string) => {
    const expected = sha256(`Bearer ${key}`);
    return (req: Request, res: Response, next: NextFunction): void => {
        // Hashing first gives timingSafeEqual the equal lengths it needs.
        if (READ_ONLY.includes(req.method) || timingSafeEqual(sha256(req.headers.authorization ?? ''), expected)) next();
        else res.status(401).send('This node is locked. Its key is missing or wrong.');
    };
};

export { chooseNodeKey, requireNodeKey };
