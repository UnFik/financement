import { rupiah } from '@/domain/money';
import { budgetUse, type BudgetLevel, type BudgetUse } from './budgetUse';
import { noWarnings, warningAfter, type WarningCause, type WarningState } from './budgetWarning';

type Step = readonly [used: number, limit: number, cause?: WarningCause];

function run(
  steps: readonly Step[],
  state: WarningState = noWarnings,
  levelOf: (use: BudgetUse) => BudgetLevel = (use) => use.level,
) {
  const warnings = [];
  let current = state;
  for (const [used, limit, cause = 'record'] of steps) {
    const use = budgetUse({ used: rupiah(used), limit: rupiah(limit) });
    const result = warningAfter(current, levelOf(use), cause);
    current = result.state;
    warnings.push(result.warning && { at: result.warning, percentage: use.percentage });
  }
  return { warnings, state: current };
}

const given80: WarningState = { ...noWarnings, near: { status: 'given' } };
const givenBoth: WarningState = { near: { status: 'given' }, reached: { status: 'given' } };
const near = (percentage: number) => ({ at: 'near', percentage });
const reached = (percentage: number) => ({ at: 'reached', percentage });
const limit = 1_000_000;

describe('one warning for each threshold', () => {
  it('ANG-2: gives one warning when the use reaches 80%', () => {
    const { warnings, state } = run([
      [750_000, limit],
      [800_000, limit],
    ]);
    expect(warnings).toEqual([null, near(80)]);
    expect(state).toEqual(given80);
  });

  it('ANG-2: gives no new warning for more expenses after 80%', () => {
    const steps: Step[] = [
      [830_000, limit],
      [870_000, limit],
    ];
    expect(run(steps, given80).warnings).toEqual([null, null]);
  });

  it('ANG-2: gives one warning when the use reaches 100% later', () => {
    const { warnings, state } = run(
      [
        [1_000_000, limit],
        [1_010_000, limit],
      ],
      given80,
    );
    expect(warnings).toEqual([reached(100), null]);
    expect(state).toEqual(givenBoth);
  });

  it('ANG-2: gives no second warning after the use goes below 80%', () => {
    const steps: Step[] = [
      [700_000, limit],
      [800_000, limit],
    ];
    expect(run(steps, given80).warnings).toEqual([null, null]);
  });

  it('ANG-2: gives the warning again in a new period', () => {
    expect(run([[800_000, limit]], givenBoth).warnings).toEqual([null]);
    expect(run([[800_000, limit]], noWarnings).warnings).toEqual([near(80)]);
  });

  it('ANG-2: gives a warning for each category of a split expense', () => {
    const food = run([
      [750_000, limit],
      [820_000, limit],
    ]);
    const house = run([
      [220_000, 300_000],
      [250_000, 300_000],
    ]);
    expect(food.warnings).toEqual([null, near(82)]);
    expect(house.warnings).toEqual([null, near(83)]);
  });
});

describe('one record that passes two thresholds', () => {
  const jump = run([
    [700_000, limit],
    [1_050_000, limit],
  ]);

  it('ANG-3: gives only the 100% warning', () => {
    expect(jump.warnings).toEqual([null, reached(105)]);
    expect(jump.state).toEqual({
      near: { status: 'not_sent', reason: 'same_record' },
      reached: { status: 'given' },
    });
  });

  it('ANG-3: gives no 80% warning later', () => {
    const steps: Step[] = [
      [850_000, limit],
      [860_000, limit],
    ];
    expect(run(steps, jump.state).warnings).toEqual([null, null]);
  });
});

describe('a lower limit', () => {
  const moved = run([
    [860_000, 1_200_000],
    [860_000, 1_020_000, 'limit_moved'],
  ]);

  it('ANG-11: gives no warning when a move takes the use from 72% to 84%', () => {
    expect(moved.warnings).toEqual([null, null]);
    expect(moved.state).toEqual({
      near: { status: 'not_sent', reason: 'limit_moved' },
      reached: { status: 'waiting' },
    });
  });

  it('ANG-11: gives no 80% warning for a later record', () => {
    expect(run([[900_000, 1_020_000]], moved.state)).toEqual({
      warnings: [null],
      state: moved.state,
    });
  });

  it('ANG-11: gives the 100% warning one time after the move', () => {
    const steps: Step[] = [
      [900_000, 1_020_000],
      [1_020_000, 1_020_000],
      [1_030_000, 1_020_000],
    ];
    expect(run(steps, moved.state).warnings).toEqual([null, reached(100), null]);
  });

  it('ANG-11: gives only the 100% warning when the new limit is below the use', () => {
    const { warnings, state } = run([
      [860_000, 1_200_000],
      [860_000, 800_000, 'limit_changed'],
    ]);
    expect(warnings).toEqual([null, reached(108)]);
    expect(state.near).toEqual({ status: 'not_sent', reason: 'limit_changed' });
  });

  it('ANG-11: gives no 80% warning after the limit goes down and up again', () => {
    const { warnings } = run([
      [860_000, 1_200_000],
      [860_000, 1_020_000, 'limit_changed'],
      [860_000, 1_200_000, 'limit_changed'],
      [960_000, 1_200_000],
    ]);
    expect(warnings).toEqual([null, null, null, null]);
  });

  it.each(['limit_added', 'limit_copied'] as const)(
    'ANG-11: gives no 80%% warning for the cause %s',
    (cause) => {
      const { warnings, state } = run([
        [850_000, limit, cause],
        [860_000, limit],
      ]);
      expect(warnings).toEqual([null, null]);
      expect(state.near).toEqual({ status: 'not_sent', reason: cause });
    },
  );

  it('ANG-12: gives no second warning when the user adds a deleted limit again', () => {
    expect(run([[850_000, limit, 'limit_added']], given80)).toEqual({
      warnings: [null],
      state: given80,
    });
  });

  it('ANG-10: gives no warning for a limit of Rp 0 without use', () => {
    const empty = run([[0, 0, 'limit_moved']]);
    expect(empty).toEqual({ warnings: [null], state: noWarnings });
    expect(run([[10_000, 0]], empty.state).warnings).toEqual([{ at: 'reached', percentage: null }]);
  });
});

describe('real amounts', () => {
  const almost: Step[] = [
    [799_999, limit],
    [999_999, limit],
  ];

  it('UANG-7: gives no warning at Rp 799.999 and no 100% warning at Rp 999.999', () => {
    expect(run(almost.slice(0, 1)).warnings).toEqual([null]);
    expect(run(almost.slice(1), given80).warnings).toEqual([null]);
  });

  it('UANG-7: a control with the rounded percentage gives two wrong warnings', () => {
    const rounded = ({ percentage }: BudgetUse): BudgetLevel => {
      if (percentage === null || percentage >= 100) return 'reached';
      return percentage >= 80 ? 'near' : 'below';
    };
    expect(run(almost.slice(0, 1), noWarnings, rounded).warnings).toEqual([near(80)]);
    expect(run(almost.slice(1), given80, rounded).warnings).toEqual([reached(100)]);
  });
});
