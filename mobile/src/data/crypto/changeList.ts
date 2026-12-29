import { type Bytes, ZERO_HASH, ZERO_ID } from './bytes';
import { type ChainEnds, hasPhone, lastCheckpoint } from './checkpoints';
import {
  type KeyBox,
  lockDataKey,
  lockDataKeyForList,
  lockOldKey,
  type OldKeyBox,
  requireKey,
} from './keyBox';
import {
  type CopyIdentity,
  type DataKeys,
  KEY_BYTES,
  keyCheck,
  type PhoneKeys,
  publicKeys,
  type SecretKeys,
  sign,
} from './keys';
import { randomBytes } from './native';
import {
  checkEntry,
  encodeEntry,
  type EntryFields,
  KINDS,
  type ListedPhone,
  type ListEntry,
  type ListRefusal,
  type SignedEntry,
} from './phoneList';

type Refused = { code: ListRefusal };
type NewEntry = { code: 'ok'; signed: SignedEntry; list: ListEntry[] };
export type AddedPhone = NewEntry & { keyBox: KeyBox };
export type NewKeys = NewEntry & { dataKeys: DataKeys; keyBoxes: KeyBox[] };

export type ListAccess = {
  own: CopyIdentity;
  list: readonly ListEntry[];
  dataKeys: DataKeys;
};

export async function startList(
  own: CopyIdentity,
  phone: PhoneKeys,
  code: SecretKeys,
): Promise<NewKeys | Refused> {
  const dataKey = newDataKey();
  const made = makeEntry(
    own,
    [],
    {
      kind: KINDS.start,
      ...own,
      number: 1,
      previous: ZERO_HASH,
      signer: phone.id,
      key: 1,
      keyCheck: keyCheck(dataKey, own.copy),
      code: publicKeys(code),
      phones: [listedPhone(phone)],
      checkpoints: [],
    },
    phone.signSecret,
    code.signSecret,
  );
  if (made.code !== 'ok') return made;
  return {
    ...made,
    dataKeys: new Map([[1, dataKey]]),
    keyBoxes: await lockDataKeyForList(own, newestOf(made.list), dataKey),
  };
}

export async function addPhone(
  { own, list, dataKeys }: ListAccess,
  added: ListedPhone,
  signer: { phone: PhoneKeys; chainEnds: ChainEnds } | { code: SecretKeys },
): Promise<AddedPhone | Refused> {
  const before = newestOf(list);
  const isPhone = 'phone' in signer;
  const made = makeEntry(
    own,
    list,
    {
      ...following(list, isPhone ? signer.chainEnds : new Map()),
      kind: KINDS.add,
      signer: isPhone ? signer.phone.id : ZERO_ID,
      phones: [...before.phones, added],
    },
    isPhone ? signer.phone.signSecret : signer.code.signSecret,
  );
  if (made.code !== 'ok') return made;
  const keyBox = await lockDataKey(own, requireKey(dataKeys, before.key), {
    key: before.key,
    receiver: added.id,
    boxKey: added.boxKey,
  });
  return { ...made, keyBox };
}

export async function replaceKeys(
  { own, list, dataKeys }: ListAccess,
  phone: PhoneKeys,
  chainEnds: ChainEnds,
  code: SecretKeys,
  removed?: string,
): Promise<(NewKeys & { oldKeyBox: OldKeyBox }) | Refused> {
  const before = newestOf(list);
  if (removed !== undefined && !hasPhone(before, removed)) {
    throw new Error('The phone is not in the list');
  }
  const dataKey = newDataKey();
  const key = before.key + 1;
  const made = makeEntry(
    own,
    list,
    {
      ...following(list, chainEnds),
      kind: KINDS.newKeys,
      signer: phone.id,
      key,
      keyCheck: keyCheck(dataKey, own.copy),
      code: publicKeys(code),
      phones: before.phones.filter(({ id }) => id !== removed),
    },
    phone.signSecret,
    code.signSecret,
  );
  if (made.code !== 'ok') return made;
  const nextKeys = new Map(dataKeys).set(key, dataKey);
  return {
    ...made,
    dataKeys: nextKeys,
    keyBoxes: await lockDataKeyForList(own, newestOf(made.list), dataKey),
    oldKeyBox: await lockOldKey(own, { oldKey: before.key, newKey: key }, nextKeys),
  };
}

export function leaveList(
  own: CopyIdentity,
  list: readonly ListEntry[],
  phone: PhoneKeys,
  chainEnds: ChainEnds,
): NewEntry | Refused {
  return makeEntry(
    own,
    list,
    {
      ...following(list, chainEnds),
      kind: KINDS.leave,
      signer: phone.id,
      phones: newestOf(list).phones.filter(({ id }) => id !== phone.id),
    },
    phone.signSecret,
  );
}

export function listedPhone(phone: PhoneKeys): ListedPhone {
  return { id: phone.id, ...publicKeys(phone) };
}

function makeEntry(
  own: CopyIdentity,
  list: readonly ListEntry[],
  fields: EntryFields,
  signSecret: Bytes,
  codeSecret?: Bytes,
): NewEntry | Refused {
  const entry = encodeEntry(fields);
  const signed = {
    entry,
    signature: sign('list', entry, signSecret),
    codeSignature: codeSecret ? sign('code', entry, codeSecret) : null,
  };
  const checked = checkEntry(list, signed, own);
  return checked.code === 'ok' ? { code: 'ok', signed, list: [...list, checked.entry] } : checked;
}

function following(list: readonly ListEntry[], chainEnds: ChainEnds): EntryFields {
  const before = newestOf(list);
  return {
    ...before,
    number: before.number + 1,
    previous: before.hash,
    checkpoints: before.phones.map(({ id }) => {
      const earlier = lastCheckpoint(list, id);
      const known = chainEnds.get(id);
      const { number, hash } = known && known.number >= earlier.number ? known : earlier;
      return { phone: id, number, hash };
    }),
  };
}

function newestOf(list: readonly ListEntry[]) {
  const newest = list.at(-1);
  if (!newest) throw new Error('The phone list is empty');
  return newest;
}

function newDataKey() {
  return randomBytes(KEY_BYTES);
}
