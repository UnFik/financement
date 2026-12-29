export interface LimitValues {
  readonly category_id: string;
  readonly period_start: string;
  readonly tag: string;
  readonly made_in: string;
  readonly amount: number;
  readonly moves: readonly string[];
  readonly without: readonly string[];
  readonly created_at: number;
  readonly updated_at: number;
  readonly deleted_at: number | null;
}

export interface MoveBase {
  readonly typed: number;
  readonly limit: number;
  readonly moves: readonly string[];
  readonly is_deleted: boolean;
}

export interface MoveWin {
  readonly limit_id: string;
  readonly typed: number;
  readonly moves: readonly string[];
  readonly is_deleted: boolean;
}

export interface MoveValues {
  readonly source_id: string;
  readonly target_id: string;
  readonly amount: number;
  readonly bases: Readonly<Record<string, MoveBase>>;
  readonly over: readonly MoveWin[];
  readonly instead_of: readonly string[];
  readonly turn: number;
  readonly is_based_again: boolean;
  readonly created_at: number;
  readonly updated_at: number;
  readonly deleted_at: number | null;
}

export interface PlacedLimit {
  readonly id: string;
  readonly values: LimitValues;
  readonly place: number | null;
  readonly firstPlace: number | null;
}

export interface PlacedMove {
  readonly id: string;
  readonly values: MoveValues;
  readonly place: number | null;
  readonly firstPlace: number | null;
}
