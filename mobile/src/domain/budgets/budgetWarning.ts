import type { BudgetLevel } from './budgetUse';

export type LimitCause = 'limit_moved' | 'limit_changed' | 'limit_added' | 'limit_copied';
export type WarningCause = 'record' | LimitCause;
export type Threshold = Exclude<BudgetLevel, 'below'>;

export type ThresholdState =
  | { readonly status: 'waiting' }
  | { readonly status: 'given' }
  | { readonly status: 'not_sent'; readonly reason: 'same_record' | LimitCause };

export type WarningState = Readonly<Record<Threshold, ThresholdState>>;

export interface WarningResult {
  readonly state: WarningState;
  readonly warning: Threshold | null;
}

export const noWarnings: WarningState = {
  near: { status: 'waiting' },
  reached: { status: 'waiting' },
};

export function warningAfter(
  state: WarningState,
  level: BudgetLevel,
  cause: WarningCause,
): WarningResult {
  if (level === 'below') return { state, warning: null };
  const near = nearAfter(state.near, level, cause);
  if (level === 'reached' && state.reached.status === 'waiting') {
    return { state: { near, reached: { status: 'given' } }, warning: 'reached' };
  }
  const isNew = state.near.status === 'waiting' && near.status === 'given';
  return { state: { ...state, near }, warning: isNew ? 'near' : null };
}

function nearAfter(near: ThresholdState, level: Threshold, cause: WarningCause): ThresholdState {
  if (near.status !== 'waiting') return near;
  if (cause !== 'record') return { status: 'not_sent', reason: cause };
  return level === 'near' ? { status: 'given' } : { status: 'not_sent', reason: 'same_record' };
}
