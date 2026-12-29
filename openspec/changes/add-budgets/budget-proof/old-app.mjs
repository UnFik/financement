import { readFileSync } from 'node:fs';
import { createReport, load } from './product.mjs';

const { fromHex, bytesToId } = await load('data/crypto/bytes');
const receiveModule = await load('data/crypto/receive');
const { extendList } = await load('data/crypto/phoneList');
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const one = read('../../add-account-and-sync/examples/format-1.json');
const two = read('../examples/format-2.json');
const report = createReport('app of stage 2');
const id = (hex) => bytesToId(fromHex(hex));
const own = { account: id(one.account), copy: id(one.copy) };
const entry = one.entries[one.list[0].entry];
const list = extendList([], [{
  entry: fromHex(entry.entry), signature: fromHex(entry.signature),
  codeSignature: entry.code_signature ? fromHex(entry.code_signature) : null,
}], own);
const dataKeys = new Map([[1, fromHex(one.data_keys[0].key)]]);
for (const { name, send: sendName, stage_2: expected } of two.receive) {
  const send = two.sends[sendName];
  const page = [{
    phone: id(send.phone), first: send.first, hashes: send.hashes.map(fromHex), signature: fromHex(send.signature),
    changes: send.changes.map((change) => ({
      header: fromHex(two.changes[change].header), box: fromHex(two.changes[change].box), boxHash: fromHex(two.changes[change].box_hash),
    })),
  }];
  const found = await receiveModule.receiveChanges({ own, list: list.list, dataKeys, sends: page, readKnown: async () => ({ links: [], emptied: [] }) });
  report.same(name, found.map(({ code }) => code), expected);
}
report.end();
