import assert from 'node:assert/strict';
import { askVolt } from '../src/lib/ask-volt/client.ts';
// Authorized, low-volume, read-only smoke test against the very same endpoint used by the native app.
const first = await askVolt('What is the cash price and financing estimate for the Samsung Galaxy A37 5G?', [], undefined, AbortSignal.timeout(45_000));
assert.equal(first.mode, 'ai', 'expected actual live GPT response');
assert.match(first.answer, /A37/i);
assert.match(first.answer, /JMD|J\$|\$/i);
assert.ok(first.results.some(r => r.href.startsWith('/shop')));
const next = await askVolt('What colours and storage options can I choose for that phone?', [{role:'user',content:'What is the cash price and financing estimate for the Samsung Galaxy A37 5G?'},{role:'assistant',content:first.answer}], first.esimContext, AbortSignal.timeout(45_000));
assert.equal(next.mode, 'ai');
assert.match(next.answer, /128\s*GB/i);
assert.match(next.answer, /256\s*GB/i);
const travel = await askVolt('Do you provide unlimited data service to Africa?',[],undefined,AbortSignal.timeout(45_000));
assert.equal(travel.mode,'live-esim');
assert.match(travel.answer,/Africa/i);
assert.ok(travel.results.some(r=>r.href.startsWith('/esim')));
console.log('Passed: live GPT product pricing, follow-up, live eSIM catalogue. No customer session or payment requests used.');
