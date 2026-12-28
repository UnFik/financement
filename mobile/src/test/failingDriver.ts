import type { Driver, SqlValue } from '@/data/database/types';
import { createNodeDriver } from './nodeDriver';

export function createFailingDriver() {
  const driver = createNodeDriver();
  let callsBeforeFailure = Infinity;
  const check = async () => {
    callsBeforeFailure -= 1;
    if (callsBeforeFailure === -1) throw new Error('disk I/O error');
  };
  const failing: Driver = {
    execute: (source) => check().then(() => driver.execute(source)),
    run: (source, params) => check().then(() => driver.run(source, params)),
    first: <Row>(source: string, params?: readonly SqlValue[]) =>
      check().then(() => driver.first<Row>(source, params)),
    all: <Row>(source: string, params?: readonly SqlValue[]) =>
      check().then(() => driver.all<Row>(source, params)),
    close: driver.close,
  };
  return {
    driver: failing,
    failAfter: (calls: number) => {
      callsBeforeFailure = calls;
    },
  };
}
