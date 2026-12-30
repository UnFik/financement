import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { load, root } from '../../add-budgets/budget-proof/product.mjs';

const { fromHex, idToBytes, bytesToId, join, toHex } = await load('data/crypto/bytes');
const { formatOf, itemNumber, packContent } = await load('data/crypto/content');
const { encodeHeader, changeHash } = await load('data/crypto/header');
const { deriveKey } = await load('data/crypto/keys');
const { hashBox, sealBox } = await load('data/crypto/native');
const { signSend } = await load('data/crypto/send');
const { namedId } = await load('data/budgets/ids');

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const one = read(`${root}openspec/changes/add-account-and-sync/examples/format-1.json`);
const target = new URL('../examples/format-3.json', import.meta.url);
const id = (hex) => bytesToId(fromHex(hex));
const own = { account: id(one.account), copy: id(one.copy) };
const boxKey = deriveKey(fromHex(one.data_keys[0].key), own.copy, 'changes');
const itemsKey = fromHex(one.items_key);
const phone = one.phones.A;
const keys = { id: id(phone.id), signSecret: fromHex(phone.sign_secret), boxSecret: fromHex(phone.box_secret) };
const fixed = (name, length) => new Uint8Array(createHash('sha256').update(`format-3/${name}`).digest().subarray(0, length));

const at = 1_798_000_000_000;
const times = { created_at: at, updated_at: at };
const category = '5c65a6bf-8240-5934-879c-7ddb7f102258';
const wallet = '0b6b0c2e-1111-4a4a-8a8a-000000000001';
const expense = '1d9112a8-93ce-0915-4428-1358c9a6de13';
const billId = '7d0c4c52-0b0e-4f0c-9d0e-3a5f5f6f1b01';
const routineId = '7d0c4c52-0b0e-4f0c-9d0e-3a5f5f6f1c01';
const term = {
  from: '2026-12', first: '2026-12', day: 19, kind: 'monthly', name: 'Listrik', is_changing: true,
  amount: 48_500_000, category_id: category, adds_to_limit: true, reminder: 3,
};
const bill = { terms: [term], payments: null, made_category: false, stopped_from: null, ...times };
const later = { ...term, from: '2027-01', first: '2027-01', day: 20, is_changing: false, amount: 50_000_000 };
const due = { bill_id: billId, due_key: '2026-12', is_skipped: false, ...times };
const skipped = { bill_id: billId, due_key: '2027-01', is_skipped: true, ...times };
const payment = {
  bill_id: billId, due_key: '2026-12', record_id: expense, total: 48_500_000, known: [], created_at: at + 1,
};
const routine = {
  type: 'income',
  terms: [{
    from: '2026-12', first: '2026-12', day: 25, name: 'Gaji', amount: 500_000_000,
    category_id: category, wallet_id: wallet, to_wallet_id: null,
  }],
  time_zone: 'Asia/Jakarta', stopped_on: null, ...times,
};
const period = { routine_id: routineId, period_key: '2026-12', is_skipped: true, ...times };
const dueIdOf = (key) => namedId('due', `${billId}\n${key}`, 'v3');
const paymentIdOf = (record) => namedId('payment', record, 'v3');

const contents = [
  ['bill', 'bill', billId, bill],
  ['bill-changed', 'bill', billId, { ...bill, terms: [term, later], updated_at: at + 2 }],
  ['due', 'due', dueIdOf('2026-12'), { ...due, date: '2026-12-28', amount: 47_000_000 }],
  ['due-skipped', 'due', dueIdOf('2027-01'), skipped],
  ['payment', 'payment', paymentIdOf(expense), payment],
  ['payment-removed', 'payment', paymentIdOf(expense), null],
  ['routine', 'routine', routineId, routine],
  ['routine-period', 'routine_period', namedId('routine-period', `${routineId}\n2026-12`, 'v3'), period],
].map(([name, type, item, values]) => ({
  name, content: { type, id: item, parents: [], seen: [], values, history: [] },
}));

async function lock(name, content, last, { format = formatOf(content.type), tail = '' } = {}) {
  const fields = {
    format, ...own, change: bytesToId(fixed(`change/${name}`, 16)), item: itemNumber(itemsKey, content),
    phone: keys.id, number: last.number + 1, previous: last.hash, key: 1, listNumber: 1,
    listHash: one.list[0].hash, removes: [],
  };
  const header = join(encodeHeader(fields), fromHex(tail));
  const box = await sealBox(packContent(content), boxKey, header, fixed(`nonce/${name}`, 12));
  const boxHash = await hashBox(box);
  const hash = changeHash(header, boxHash);
  return {
    locked: { header, box, boxHash },
    last: { number: last.number + 1, hash },
    shown: { header: toHex(header), box: toHex(box), box_hash: toHex(boxHash), hash, content: JSON.stringify(content) },
  };
}
const start = { number: 0, hash: '00'.repeat(32) };
const sendOf = (changes) => {
  const { phone: sender, first, hashes, signature } = signSend(own, keys, changes);
  return { phone: toHex(idToBytes(sender)), first, hashes: hashes.map(toHex), signature: toHex(signature) };
};

const old = JSON.parse(one.changes.a1.content);
const limit = JSON.parse(read(`${root}openspec/changes/add-budgets/examples/format-2.json`).changes.limit.content);
const changes = {};
const sends = {};
let last = start;
const locked = [];
for (const { name, content } of [{ name: 'record-format-1', content: old }, ...contents]) {
  const made = await lock(name, content, last);
  changes[name] = made.shown;
  locked.push(made.locked);
  last = made.last;
}
sends.all = { ...sendOf(locked), changes: Object.keys(changes) };

const first = contents[0].content;
const refused = [
  ['bill-in-format-2', first, { format: 2 }, 'content_bad', 'content_bad'],
  ['record-in-format-3', old, { format: 3 }, 'format_new', 'content_bad'],
  ['limit-in-format-3', limit, { format: 3 }, 'format_new', 'content_bad'],
  ['bill-in-format-4', first, { format: 4 }, 'format_new', 'format_new'],
  ['format-3-with-a-tail', first, { tail: 'd4372055d43fa443' }, 'format_new', 'header_bad'],
];
const receive = [{
  name: 'all-types', send: 'all',
  stage_3: Object.keys(changes).map((_, i) => (i === 0 ? 'accept' : 'format_new')),
  stage_4: Object.keys(changes).map(() => 'accept'),
}];
for (const [name, content, options, stage3, stage4] of refused) {
  const made = await lock(name, content, start, options);
  changes[name] = made.shown;
  sends[name] = { ...sendOf([made.locked]), changes: [name] };
  receive.push({ name, send: name, stage_3: [stage3], stage_4: [stage4] });
}
const result = {
  about: 'Fixed examples for format 3 of the locked data. design.md of add-bills, decision 1, describes the types. The envelope is the one of format-1.json. The account, the copy, the keys and the phone list are those of format-1.json. The keys are public and only for tests.',
  types: { bill: 12, due: 13, payment: 14, routine: 15, routine_period: 16 },
  items: contents.map(({ content }) => ({ type: content.type, id: content.id, item: itemNumber(itemsKey, content) })),
  changes, sends, receive,
};
writeFileSync(target, `${JSON.stringify(result, null, 2)}\n`);
console.log(`format-3.json: ${Object.keys(changes).length} changes`);
