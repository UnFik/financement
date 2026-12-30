import type { LocalDate } from '@/domain/localDate';

export type MonthKey = `${number}-${number}`;
export type BillKind = 'once' | 'monthly' | 'yearly';
export type ReminderDays = 0 | 1 | 3 | 7;

export interface ScheduleRule {
  readonly from: MonthKey;
  readonly first: MonthKey;
  readonly day: number;
}

export interface BillTerm extends ScheduleRule {
  readonly kind: BillKind;
  readonly name: string;
  readonly is_changing: boolean;
  readonly amount: number | null;
  readonly category_id: string | null;
  readonly adds_to_limit: boolean;
  readonly reminder: ReminderDays | null;
}

export interface BillValues {
  readonly terms: readonly BillTerm[];
  readonly payments: number | null;
  readonly made_category: boolean;
  readonly stopped_from: LocalDate | null;
  readonly created_at: number;
  readonly updated_at: number;
}

export interface DueFields {
  readonly name?: string;
  readonly date?: LocalDate;
  readonly amount?: number;
  readonly category_id?: string | null;
  readonly adds_to_limit?: boolean;
  readonly reminder?: ReminderDays | null;
}

export interface DueValues extends DueFields {
  readonly bill_id: string;
  readonly due_key: MonthKey;
  readonly is_skipped: boolean;
  readonly created_at: number;
  readonly updated_at: number;
}

export interface PaymentValues {
  readonly bill_id: string;
  readonly due_key: MonthKey;
  readonly record_id: string;
  readonly total: number | null;
  readonly known: readonly string[];
  readonly created_at: number;
}
