import { setInternetBeforeStart } from './signals';
import { startApp } from './startApp';
import type { Phone } from './sync/phones';

export async function startPhone({ context }: Pick<Phone, 'context'>, url = '/', isOnline = true) {
  setInternetBeforeStart(isOnline);
  await startApp(context, url);
}
