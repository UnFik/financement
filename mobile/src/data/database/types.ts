export type SqlValue = string | number | null;

export interface Sql {
  run(source: string, params?: readonly SqlValue[]): Promise<{ changes: number }>;
  first<Row>(source: string, params?: readonly SqlValue[]): Promise<Row | null>;
  all<Row>(source: string, params?: readonly SqlValue[]): Promise<Row[]>;
}

export interface Driver extends Sql {
  execute(source: string): Promise<void>;
  close(): Promise<void>;
}

export type Connect = (name: string) => Promise<Driver>;

export interface Database extends Sql {
  write<Result>(task: (sql: Sql) => Promise<Result>): Promise<Result>;
  close(): Promise<void>;
}
