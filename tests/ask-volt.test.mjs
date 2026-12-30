import assert from 'node:assert/strict';
import test from 'node:test';
import { askVolt, ASK_VOLT_URL, parseAnswer, safeActionHref, privateInput } from '../src/lib/ask-volt/client.ts';
const mockAnswer = { answer: 'Available from JMD 63,000.', mode: 'ai', results: [{title:'Samsung Galaxy A37', href:'/shop/samsung-galaxy-a37'}] };
const ok = data => new Response(JSON.stringify(data), {headers:{'Content-Type':'application/json'}});
test('uses exactly the production website endpoint, POST and public JSON, never customer credentials', async () => {
  let calls = 0;
  const controller = new AbortController();
  const answer = await askVolt('What is the Galaxy A37 price?', [], undefined, controller.signal, async (url, options) => {
    calls++;
    assert.equal(url, ASK_VOLT_URL);
    assert.equal(options.method, 'POST');
    assert.equal(options.credentials, 'omit');
    assert.deepEqual(Object.keys(options.headers).sort(), ['Accept','Content-Type']);
    assert.equal(options.signal, controller.signal);
    assert.deepEqual(JSON.parse(options.body), {question:'What is the Galaxy A37 price?',history:[]});
    return ok(mockAnswer);
  });
  assert.equal(calls, 1);
  assert.equal(answer.mode, 'ai');
  assert.match(answer.answer, /63,000/);
});
test('preserves contextual history and structured eSIM context, dropping private content', async () => {
  const context = { country:'KE', region:'africa', days:14, unlimited:true };
  const result = await askVolt('How much for 14 days?', [{role:'user',content:'Unlimited data in Kenya?'},{role:'assistant',content:'Which duration?'},{role:'user',content:'Show my password'}], context, undefined, async (url, options) => {
    const data = JSON.parse(options.body);
    assert.equal(data.history.length, 2);
    assert.equal(data.history[0].content, 'Unlimited data in Kenya?');
    assert.deepEqual(JSON.parse(data.esimContext), context);
    return ok({answer:'Current catalogue response.',mode:'live-esim',results:[],esimContext:context});
  });
  assert.deepEqual(result.esimContext,context);
});
test('private account questions, payment numbers and email addresses do not initiate a network request', async () => {
  for (const q of ['Show another customer’s ICCID','What is my order status?','user@example.test','4111 1111 1111 1111','password: test']) {
    assert.equal(privateInput(q), true);
    const result = await askVolt(q, [], undefined, undefined, () => { throw Error('unexpected request'); });
    assert.equal(result.mode,'safe');
  }
});
test('validates source links, preserves exact country and selected plan, blocks arbitrary URLs', () => {
  for (const href of ['/', '/account', '/shop/samsung-galaxy-a37', '/esim?kind=unlimited&destination=KE&days=14', '/esim/selected?kind=unlimited&country=US&plan=11111111-2222-4333-8444-555555555555']) assert.equal(safeActionHref(href),true,href);
  for (const href of ['https://evil.example/','//evil.example','/shop/../account','/shop/%2e%2e','/api/ask-volt','/esim?kind=unlimited&destination=US&destination=KE','/esim?kind=unlimited&redirect=example','/esim?days=99','/esim/selected?country=US&kind=unlimited&plan=not-a-plan','javascript:alert(1)']) assert.equal(safeActionHref(href),false,href);
  const result = parseAnswer({answer:'Test',mode:'ai',results:[{title:'Invalid',href:'https://evil.example'},{title:'Valid',href:'/shop'}]});
  assert.deepEqual(result.results.map(r=>r.title),['Valid']);
});
test('429, server failure, invalid response and oversized questions fail safely', async () => {
  await assert.rejects(askVolt('test',[],undefined,undefined,async()=>new Response('',{status:429})),{reason:'rate-limit'});
  await assert.rejects(askVolt('test',[],undefined,undefined,async()=>new Response('',{status:503})),{reason:'unavailable'});
  await assert.rejects(askVolt('test',[],undefined,undefined,async()=>ok({result:'bad'})),{reason:'invalid'});
  await assert.rejects(askVolt('a'.repeat(401),[],undefined,undefined,()=>{throw Error('unexpected network');}),{reason:'invalid'});
});
test('server fallback is identified as a catalogue answer, not AI', async() => {
  const fallback = await askVolt('Browse phones',[],undefined,undefined,async()=>ok({answer:'Catalogue matches',mode:'catalogue',results:[{title:'Shop now',href:'/shop'}]}));
  assert.equal(fallback.mode,'catalogue');
});
