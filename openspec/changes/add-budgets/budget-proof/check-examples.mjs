import { createDecipheriv, createHash, createHmac, createPublicKey, hkdfSync, verify } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const one = read('../../add-account-and-sync/examples/format-1.json');
const two = read('../examples/format-2.json');
const hex = (text) => Buffer.from(text, 'hex');
const sha = (...parts) => createHash('sha256').update(Buffer.concat(parts)).digest('hex');
const label = (name) => Buffer.from(`financement/v1/${name}\0`);
const derive = (name) => Buffer.from(hkdfSync('sha256', hex(one.data_keys[0].key), hex(one.copy), label(name), 32));
const types = { wallet: 1, category: 2, record: 3, favorite: 4, ...two.types };
const signKey = createPublicKey({
  key: Buffer.concat([hex('302a300506032b6570032100'), hex(one.phones.A.sign_public)]), format: 'der', type: 'spki',
});

function check(two) {
  let bad = 0;
  let count = 0;
  const same = (first, second) => {
    count += 1;
    if (first !== second) bad += 1;
  };
  for (const { type, id, item } of two.items) {
    const bytes = Buffer.concat([label('item'), Buffer.from([types[type]]), hex(id.replaceAll('-', ''))]);
    same(createHmac('sha256', derive('items')).update(bytes).digest('hex'), item);
  }
  for (const change of Object.values(two.changes)) {
    const [header, box] = [hex(change.header), hex(change.box)];
    same(sha(box), change.box_hash);
    same(sha(header, hex(change.box_hash)), change.hash);
    const content = JSON.parse(change.content);
    const bytes = Buffer.concat([label('item'), Buffer.from([types[content.type]]), hex(content.id.replaceAll('-', ''))]);
    same(createHmac('sha256', derive('items')).update(bytes).digest('hex'), header.subarray(54, 86).toString('hex'));
    let text = '';
    try {
      const open = createDecipheriv('aes-256-gcm', derive('changes'), box.subarray(0, 12)).setAAD(header);
      open.setAuthTag(box.subarray(-16));
      const packed = Buffer.concat([open.update(box.subarray(12, -16)), open.final()]);
      const length = packed.readUInt32BE(0);
      same(packed.subarray(4 + length).every((byte) => byte === 0), true);
      text = packed.subarray(4, 4 + length).toString();
    } catch {
      text = 'not open';
    }
    same(text, change.content);
  }
  for (const send of Object.values(two.sends)) {
    const first = Buffer.alloc(6);
    first.writeUInt32BE(send.first);
    first.writeUInt16BE(send.hashes.length, 4);
    const message = Buffer.concat([label('send'), hex(one.account), hex(one.copy), hex(send.phone), first, ...send.hashes.map(hex)]);
    same(verify(null, message, signKey, hex(send.signature)), true);
    send.changes.forEach((name, i) => same(two.changes[name].hash, send.hashes[i]));
  }
  return { bad, count };
}
const { bad, count } = check(two);
console.log(`examples, second program: ${count - bad} passed, ${bad} failed`);
let missed = 0;
for (const name of Object.keys(two.changes)) {
  const copy = structuredClone(two);
  const { header } = copy.changes[name];
  copy.changes[name].header = `${header.slice(0, 11)}${header[11] === '1' ? '2' : '1'}${header.slice(12)}`;
  if (check(copy).bad === 0) missed += 1;
}
console.log(`control "other format number": ${missed} of ${Object.keys(two.changes).length} not found`);
if (bad > 0 || missed > 0) process.exitCode = 1;
