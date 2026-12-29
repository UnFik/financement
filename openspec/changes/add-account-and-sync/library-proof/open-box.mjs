import { readFileSync } from 'node:fs';
const [,, vectors, log] = process.argv; const { node: n } = JSON.parse(readFileSync(vectors));
const b = Buffer.from(/BOX=([0-9a-f]+)/.exec(readFileSync(log, 'utf8'))[1], 'hex');
const k = await crypto.subtle.importKey('raw', Buffer.from(n.key, 'hex'), 'AES-GCM', false, ['decrypt']);
const o = (aad) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: aad }, k, b.subarray(12));
console.log(Buffer.from(await o(Buffer.from(n.header))).toString());
await o(Buffer.from('x')).then(() => console.log('ACCEPTED'), (e) => console.log('refused', e.name));
