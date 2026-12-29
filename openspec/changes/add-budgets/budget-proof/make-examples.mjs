import { createHash, createHmac } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { load, root } from './product.mjs';
import { contents } from './contents.mjs';

const { fromHex, idToBytes, bytesToId, join, label, toHex, toUtf8, u32, u8 } = await load('data/crypto/bytes');
const { encodeHeader, changeHash } = await load('data/crypto/header');
const { deriveKey } = await load('data/crypto/keys');
const { hashBox, sealBox } = await load('data/crypto/native');
const { signSend } = await load('data/crypto/send');
const { levelFor } = await load('domain/sync/contentSize');

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const one = read(`${root}openspec/changes/add-account-and-sync/examples/format-1.json`);
const target = new URL('../examples/format-2.json', import.meta.url);
const id = (hex) => bytesToId(fromHex(hex));
const own = { account: id(one.account), copy: id(one.copy) };
const numbers = { wallet: 1, category: 2, record: 3, favorite: 4, phone: 5, note: 6, limit: 7, move: 8, start_day: 9, refund: 10, warning: 11 };
const dataKey = fromHex(one.data_keys[0].key);
const boxKey = deriveKey(dataKey, own.copy, 'changes');
const itemsKey = fromHex(one.items_key);
const phone = one.phones.A;
const keys = { id: id(phone.id), signSecret: fromHex(phone.sign_secret), boxSecret: fromHex(phone.box_secret) };
const fixed = (name, length) => new Uint8Array(createHash('sha256').update(`format-2/${name}`).digest().subarray(0, length));
const itemOf = ({ type, id: item }) =>
  createHmac('sha256', itemsKey).update(join(label('item'), u8(numbers[type]), idToBytes(item))).digest('hex');

async function lock(name, content, last, { format = 2, tail = '' } = {}) {
  const json = toUtf8(JSON.stringify(content));
  const packed = new Uint8Array(levelFor(4 + json.length));
  packed.set(u32(json.length));
  packed.set(json, 4);
  const fields = {
    format, ...own, change: bytesToId(fixed(`change/${name}`, 16)), item: itemOf(content), phone: keys.id,
    number: last.number + 1, previous: last.hash, key: 1, listNumber: 1, listHash: one.list[0].hash, removes: [],
  };
  const header = join(encodeHeader(fields), fromHex(tail));
  const box = await sealBox(packed, boxKey, header, fixed(`nonce/${name}`, 12));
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
const changes = {};
const sends = {};
let last = start;
const locked = [];
const old = { name: 'record-format-1', content: JSON.parse(one.changes.a1.content), options: { format: 1 } };
for (const { name, content, options } of [old, ...contents]) {
  const made = await lock(name, content, last, options);
  changes[name] = made.shown;
  locked.push(made.locked);
  last = made.last;
}
sends.all = { ...sendOf(locked), changes: Object.keys(changes) };
const refused = [
  ['limit-in-format-1', contents[0].content, { format: 1 }, 'content_bad', 'content_bad'],
  ['record-in-format-2', old.content, {}, 'format_new', 'content_bad'],
  ['limit-in-format-3', contents[0].content, { format: 3 }, 'format_new', 'format_new'],
  ['format-2-with-a-tail', contents[0].content, { tail: 'd4372055d43fa443' }, 'format_new', 'header_bad'],
];
const receive = [{
  name: 'all-types', send: 'all',
  stage_2: Object.keys(changes).map((_, i) => (i === 0 ? 'accept' : 'format_new')),
  stage_3: Object.keys(changes).map(() => 'accept'),
}];
for (const [name, content, options, stage2, stage3] of refused) {
  const made = await lock(name, content, start, options);
  changes[name] = made.shown;
  sends[name] = { ...sendOf([made.locked]), changes: [name] };
  receive.push({ name, send: name, stage_2: [stage2], stage_3: [stage3] });
}
const result = {
  about: 'Fixed examples for format 2 of the locked data. design.md of add-budgets, decision 2, describes the bytes. The account, the copy, the keys and the phone list are those of format-1.json. The keys are public and only for tests.',
  types: Object.fromEntries(Object.entries(numbers).slice(6)),
  items: contents.map(({ content }) => ({ type: content.type, id: content.id, item: itemOf(content) })),
  changes, sends, receive,
};
writeFileSync(target, `${JSON.stringify(result, null, 2)}\n`);
console.log(`format-2.json: ${Object.keys(changes).length} changes`);
