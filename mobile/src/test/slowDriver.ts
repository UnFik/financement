import type { Driver, SqlValue } from '@/data/database/types';
import { createNodeDriver } from './nodeDriver';

export function createSlowDriver() {
  const driver = createNodeDriver();
  let delay = 0;
  const wait = async () => {
    if (delay > 0) await new Promise<void>((resolve) => setTimeout(resolve, delay));
  };
  const slow: Driver = {
    execute: (source) => wait().then(() => driver.execute(source)),
    run: (source, params) => wait().then(() => driver.run(source, params)),
    first: <Row>(source: string, params?: readonly SqlValue[]) =>
      wait().then(() => driver.first<Row>(source, params)),
    all: <Row>(source: string, params?: readonly SqlValue[]) =>
      wait().then(() => driver.all<Row>(source, params)),
    close: driver.close,
  };
  return {
    driver: slow,
    setDelay: (milliseconds: number) => {
      delay = milliseconds;
    },
  };
}
