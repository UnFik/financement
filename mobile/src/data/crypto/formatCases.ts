import {
  type Bytes,
  bytesToId,
  fromHex,
  idToBytes,
  join,
  label,
  toHex,
  ZERO_HASH,
  ZERO_ID,
} from './bytes';
import { itemNumber, type ItemType, packContent } from './content';
import { changeHash, decodeHeader, encodeHeader } from './header';
import { approvalOf, readJoinQr, showJoinQr } from './joinByQr';
import { lockDataKey, lockOldKey, openKeyBox, openOldKey } from './keyBox';
import { deriveKey, isSigned, keyCheck, publicKeys, sign } from './keys';
import { hashBox } from './native';
import { checkEntry, decodeEntry, encodeEntry, extendList, type ListEntry } from './phoneList';
import { type ChainLink, receiveChanges } from './receive';
import { readRecoveryCode, recoveryKeys, showRecoveryCode } from './recoveryCode';
import { lockChain, type Send, sendMessage } from './send';
import { sessionMessage } from './session';

type Named = { name: string };
type Keys = { sign_secret: string; sign_public: string; box_secret: string; box_public: string };
type KeyBoxCase = Named & { key: number; receiver: string; box: string };
type OldKeyCase = { old_key: number; new_key: number; box: string };
type ApprovalCase = {
  join: string;
  secret: string;
  list_number: number;
  list_hash: string;
  value: string;
};
type SessionCase = { phone: string; token: string; signature: string };
type ChangeExample = {
  header: string;
  box: string;
  box_hash: string;
  hash: string;
  content: string | null;
};
type SendExample = {
  phone: string;
  first: number;
  hashes: string[];
  signature: string;
  changes: string[];
  exchange?: Record<string, string>;
  empty?: string[];
};
type EntryExample = { entry: string; signature: string; code_signature?: string | null };

export type FormatExamples = {
  labels: Record<string, string>;
  account: string;
  copy: string;
  data_keys: {
    number: number;
    key: string;
    changes_key: string;
    key_check: string;
    old_key_key: string;
  }[];
  items_key: string;
  phones: Record<string, Keys & { id: string }>;
  recovery_codes: (Keys & { secret: string; text: string })[];
  recovery_codes_accept: { secret: string; text: string }[];
  recovery_codes_refuse: (Named & { text: string })[];
  items: { type: string; id: string; item: string }[];
  key_boxes: (KeyBoxCase & { ephemeral: string; nonce: string })[];
  key_boxes_refuse: (KeyBoxCase & { opens: string; expect: string })[];
  old_key_box: OldKeyCase & { nonce: string };
  old_key_boxes_refuse: (OldKeyCase & Named & { expect: string })[];
  qr: { text: string; phone: string; join: string; secret: string };
  approval: ApprovalCase;
  approvals_refuse: (ApprovalCase & Named)[];
  session: SessionCase & { message: string };
  sessions_refuse: (SessionCase & Named)[];
  boxes: Record<string, string>;
  changes: Record<string, ChangeExample>;
  sends: Record<string, SendExample>;
  entries: Record<string, EntryExample>;
  list: { entry: string; hash: string }[];
  list_refuse: (Named & { after: number; entry: string; expect: string })[];
  receive: (Named & { list: number; before: string[]; page: string[]; expect: string[] })[];
};

export type FormatCase = { group: string; name: string; run: () => Promise<void> };

const CORRECT_CHANGES = ['a1', 'a2', 'b1', 'c1', 'c2', 'a3', 'a4'];

export function formatCases(examples: FormatExamples): FormatCase[] {
  const cases: FormatCase[] = [];
  const add = (group: string, name: string, run: () => unknown) =>
    cases.push({ group, name, run: async () => void (await run()) });

  const id = (hex: string) => bytesToId(fromHex(hex));
  const own = { account: id(examples.account), copy: id(examples.copy) };
  const dataKeys = new Map(examples.data_keys.map(({ number, key }) => [number, fromHex(key)]));
  const checkOf = (number: number) =>
    examples.data_keys.find((key) => key.number === number)?.key_check ?? ZERO_HASH;
  const secrets = (keys: Keys) => ({
    signSecret: fromHex(keys.sign_secret),
    boxSecret: fromHex(keys.box_secret),
  });
  const phoneOf = (hex: string) =>
    Object.values(examples.phones).find((phone) => phone.id === hex) as Keys & { id: string };

  const entryOf = (name: string) => {
    const { entry, signature, code_signature: code } = examples.entries[name]!;
    return {
      entry: fromHex(entry),
      signature: fromHex(signature),
      codeSignature: code ? fromHex(code) : null,
    };
  };
  const lists = new Map<number, ListEntry[]>();
  const listOf = (length: number) => {
    const known = lists.get(length);
    if (known) return known;
    const entries = examples.list.slice(0, length).map(({ entry }) => entryOf(entry));
    const checked = extendList([], entries, own);
    if (checked.code !== 'ok') throw new Error(`The list is refused: ${checked.code}`);
    lists.set(length, checked.list);
    return checked.list;
  };
  const sendOf = (name: string): Send => {
    const send = examples.sends[name]!;
    return {
      phone: id(send.phone),
      first: send.first,
      hashes: send.hashes.map(fromHex),
      signature: fromHex(send.signature),
      changes: send.changes.map((change) => {
        const { header, box, box_hash: boxHash } = examples.changes[change]!;
        const isEmpty = send.empty?.includes(change) ?? false;
        return {
          header: fromHex(header),
          box: isEmpty
            ? new Uint8Array(0)
            : fromHex(examples.boxes[send.exchange?.[change] ?? box]!),
          boxHash: fromHex(boxHash),
        };
      }),
    };
  };

  for (const [name, bytes] of Object.entries(examples.labels)) {
    add('label', name, () => same(toHex(label(name as Parameters<typeof label>[0])), bytes));
  }

  for (const { number, key, ...expected } of examples.data_keys) {
    const derived = (name: 'changes' | 'old-key') => toHex(deriveKey(fromHex(key), own.copy, name));
    add('data key', `${number}`, () => {
      same(derived('changes'), expected.changes_key);
      same(derived('old-key'), expected.old_key_key);
      same(keyCheck(fromHex(key), own.copy), expected.key_check);
    });
  }

  add('item', 'key', () =>
    same(toHex(deriveKey(dataKeys.get(1)!, own.copy, 'items')), examples.items_key),
  );
  for (const { type, id: item, item: number } of examples.items) {
    add('item', type, () =>
      same(
        itemNumber(fromHex(examples.items_key), { type: type as ItemType, id: id(item) }),
        number,
      ),
    );
  }

  for (const [name, phone] of Object.entries(examples.phones)) {
    add('public keys', name, () =>
      same(publicKeys(secrets(phone)), { signKey: phone.sign_public, boxKey: phone.box_public }),
    );
  }

  examples.recovery_codes.forEach((code, i) => {
    add('recovery code', `${i + 1}`, () => {
      same(showRecoveryCode(fromHex(code.secret)), code.text);
      same(hexOrNull(readRecoveryCode(code.text)), code.secret);
      const keys = recoveryKeys(fromHex(code.secret), own);
      same(toHex(keys.signSecret), code.sign_secret);
      same(toHex(keys.boxSecret), code.box_secret);
      same(publicKeys(keys), { signKey: code.sign_public, boxKey: code.box_public });
    });
  });
  examples.recovery_codes_accept.forEach(({ text, secret }, i) =>
    add('recovery code', `other form ${i + 1}`, () =>
      same(hexOrNull(readRecoveryCode(text)), secret),
    ),
  );
  for (const { name, text } of examples.recovery_codes_refuse) {
    add('recovery code refused', name, () => same(readRecoveryCode(text), null));
  }

  for (const { name, key, receiver, ephemeral, nonce, box } of examples.key_boxes) {
    const target = id(receiver) === ZERO_ID ? examples.recovery_codes[key - 1]! : phoneOf(receiver);
    add('key box', name, async () => {
      const locked = await lockDataKey(
        own,
        dataKeys.get(key)!,
        { key, receiver: id(receiver), boxKey: target.box_public },
        { ephemeral: fromHex(ephemeral), nonce: fromHex(nonce) },
      );
      same(toHex(locked.box), box);
      const opened = await openKeyBox(own, locked, fromHex(target.box_secret), checkOf(key));
      same(opened.code === 'ok' && toHex(opened.key), toHex(dataKeys.get(key)!));
    });
  }
  for (const { name, key, receiver, opens, box, expect } of examples.key_boxes_refuse) {
    const opener = opens.startsWith('code-')
      ? examples.recovery_codes[Number(opens.slice(5)) - 1]!
      : examples.phones[opens]!;
    add('key box refused', name, async () => {
      const locked = { key, receiver: id(receiver), box: fromHex(box) };
      const opened = await openKeyBox(own, locked, fromHex(opener.box_secret), checkOf(key));
      same(opened.code, expect);
    });
  }

  const openOld = ({ old_key: oldKey, new_key: newKey, box }: OldKeyCase) =>
    openOldKey(own, { oldKey, newKey, box: fromHex(box) }, dataKeys.get(2)!, checkOf(oldKey));
  add('old key box', '1', async () => {
    const { old_key: oldKey, new_key: newKey, nonce, box } = examples.old_key_box;
    const locked = await lockOldKey(own, { oldKey, newKey }, dataKeys, fromHex(nonce));
    same(toHex(locked.box), box);
    const opened = await openOld(examples.old_key_box);
    same(opened.code === 'ok' && toHex(opened.key), toHex(dataKeys.get(oldKey)!));
  });
  for (const refused of examples.old_key_boxes_refuse) {
    add('old key box refused', refused.name, async () =>
      same((await openOld(refused)).code, refused.expect),
    );
  }

  add('qr', 'text', () => {
    const phone = examples.phones[examples.qr.phone]!;
    const listed = { id: id(phone.id), signKey: phone.sign_public, boxKey: phone.box_public };
    const request = {
      id: id(examples.qr.join),
      secret: fromHex(examples.qr.secret),
      phone: listed,
    };
    same(showJoinQr(own, request), examples.qr.text);
    const read = readJoinQr(examples.qr.text, own, listOf(1));
    if (read.code !== 'ok') throw new Error(read.code);
    same(read.request.id, request.id);
    same(read.request.phone, listed);
    same(toHex(read.request.secret), examples.qr.secret);
  });

  const approval = (value: ApprovalCase) =>
    toHex(
      approvalOf(
        own,
        { id: id(value.join), secret: fromHex(value.secret) },
        { number: value.list_number, hash: value.list_hash },
      ),
    );
  add('approval', 'correct', () => same(approval(examples.approval), examples.approval.value));
  for (const refused of examples.approvals_refuse) {
    add('approval refused', refused.name, () => same(approval(refused) === refused.value, false));
  }

  const sessionBytes = ({ phone, token }: SessionCase) =>
    sessionMessage(own, id(phone), fromHex(token));
  add('session', 'correct', () => {
    const { phone, message, signature } = examples.session;
    const bytes = sessionBytes(examples.session);
    same(toHex(join(label('session'), bytes)), message);
    same(toHex(sign('session', bytes, secrets(phoneOf(phone)).signSecret)), signature);
  });
  for (const refused of examples.sessions_refuse) {
    add('session refused', refused.name, () =>
      same(
        isSigned(
          'session',
          sessionBytes(refused),
          fromHex(refused.signature),
          phoneOf(refused.phone).sign_public,
        ),
        false,
      ),
    );
  }

  for (const [name, change] of Object.entries(examples.changes)) {
    const header = fromHex(change.header);
    add('change', name, async () => {
      same(toHex(await hashBox(fromHex(examples.boxes[change.box]!))), change.box_hash);
      same(changeHash(header, fromHex(change.box_hash)), change.hash);
      const fields = decodeHeader(header);
      if (fields && !fields.hasTail) same(toHex(encodeHeader(fields)), change.header);
    });
  }
  for (const name of CORRECT_CHANGES) {
    const { header, box, content } = examples.changes[name]!;
    add('locked change', name, async () => {
      const fields = decodeHeader(fromHex(header))!;
      const packed = packContent(JSON.parse(content!))!;
      const nonce = fromHex(examples.boxes[box]!).slice(0, 12);
      const [locked] = await lockChain(
        { own, list: listOf(fields.listNumber), dataKeys, phone: fields.phone },
        { number: fields.number - 1, hash: fields.previous },
        [{ change: fields.change, item: fields.item, removes: fields.removes, packed, nonce }],
      );
      same(toHex(locked!.header), header);
      same(toHex(locked!.box), examples.boxes[box]);
    });
  }

  for (const name of new Set(correctSends(examples))) {
    add('send', name, () => {
      const send = sendOf(name);
      const { signSecret } = secrets(phoneOf(examples.sends[name]!.phone));
      same(toHex(sign('send', sendMessage(own, send), signSecret)), toHex(send.signature));
    });
  }

  examples.list.forEach(({ entry: name, hash }, i) => {
    add('list', name, () => {
      const signed = entryOf(name);
      const decoded = decodeEntry(signed.entry)!;
      same(listOf(i + 1).at(-1)!.hash, hash);
      same(toHex(encodeEntry(decoded)), toHex(signed.entry));
      const signer =
        decoded.signer === ZERO_ID
          ? examples.recovery_codes[decoded.key - 1]!
          : phoneOf(toHex(idToBytes(decoded.signer)));
      same(toHex(sign('list', signed.entry, secrets(signer).signSecret)), toHex(signed.signature));
      if (!signed.codeSignature) return;
      const code = secrets(examples.recovery_codes[decoded.key - 1]!);
      same(toHex(sign('code', signed.entry, code.signSecret)), toHex(signed.codeSignature));
    });
  });
  for (const { name, after, entry, expect } of examples.list_refuse) {
    add('list refused', name, () =>
      same(checkEntry(listOf(after), entryOf(entry), own).code, expect),
    );
  }

  for (const { name, list: length, before, page, expect } of examples.receive) {
    add('receive', name, async () => {
      const list = listOf(length);
      const known: ChainLink[] = [];
      const receive = async (names: string[]) => {
        const received = await receiveChanges({
          own,
          list,
          dataKeys,
          readKnown: async () => ({ links: [...known], emptied: [] }),
          sends: names.map(sendOf),
        });
        known.push(...received.flatMap(({ link }) => link ?? []));
        return received.map(({ code }) => code);
      };
      if (before.length > 0) same(new Set(await receive(before)), new Set(['accept']));
      same(await receive(page), expect);
    });
  }
  return cases;
}

function correctSends({ receive, sends }: FormatExamples) {
  return receive
    .filter(({ expect }) => expect.every((code) => code === 'accept'))
    .flatMap(({ before, page }) => [...before, ...page])
    .filter((name) => sends[name]!.empty === undefined);
}

const hexOrNull = (bytes: Bytes | null) => bytes && toHex(bytes);

function same(value: unknown, expected: unknown) {
  const [actual, wanted] = [value, expected].map((it) =>
    JSON.stringify(it instanceof Set ? [...it] : it),
  );
  if (actual !== wanted) {
    throw new Error(`Got ${actual?.slice(0, 300)}, expected ${wanted?.slice(0, 300)}`);
  }
}
