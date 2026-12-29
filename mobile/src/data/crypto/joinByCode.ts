import { ZERO_ID, type Bytes } from './bytes';
import { addPhone, type AddedPhone, listedPhone } from './changeList';
import { type KeyBox, type KeyRefusal, type OldKeyBox, openDataKeys } from './keyBox';
import type { CopyIdentity, DataKeys, PhoneKeys } from './keys';
import type { ListEntry, ListRefusal } from './phoneList';
import { isCurrentCode, recoveryKeys } from './recoveryCode';

export async function joinByCode(input: {
  own: CopyIdentity;
  list: readonly ListEntry[];
  code: Bytes;
  phone: PhoneKeys;
  keyBoxes: readonly KeyBox[];
  oldKeyBoxes: readonly OldKeyBox[];
}): Promise<
  (AddedPhone & { dataKeys: DataKeys }) | { code: 'code_wrong' | KeyRefusal | ListRefusal }
> {
  const { own, list, phone, keyBoxes, oldKeyBoxes } = input;
  const code = recoveryKeys(input.code, own);
  if (!isCurrentCode(list, code)) return { code: 'code_wrong' };
  const opened = await openDataKeys({
    own,
    list,
    receiver: { id: ZERO_ID, boxSecret: code.boxSecret },
    keyBoxes,
    oldKeyBoxes,
  });
  if (opened.code !== 'ok') return opened;
  const { dataKeys } = opened;
  const added = await addPhone({ own, list, dataKeys }, listedPhone(phone), { code });
  return added.code === 'ok' ? { ...added, dataKeys } : added;
}
