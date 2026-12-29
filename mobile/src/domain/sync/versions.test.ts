import { randomFrom } from './testRandom';
import { TestCopies, type ResolveRule } from './testCopies';
import { mustSendComplete, parentsOfEdit, resolveVersions, type Version } from './versions';

const randomCases = 4_000;

function run(rule: ResolveRule, seed: number) {
  const random = randomFrom(seed);
  const copies = new TestCopies(rule, random);
  copies.start();
  const steps = 4 + random(16);
  for (let count = 0; count < steps; count += 1) copies.step();
  copies.synchronize();
  return copies.views();
}

const countDifferent = (rule: ResolveRule, cases: number) =>
  Array.from({ length: cases }, (_, seed) => run(rule, seed + 1)).filter(
    (views) => new Set(views).size > 1,
  ).length;

const kept = (id: string, place: number | null, parents: string[] = [], key = id): Version => ({
  id,
  key,
  place,
  parents,
  phone: 'A',
  number: 1,
  kind: 'kept',
  isOnlyUse: false,
});
const none = new Set<string>();

describe('the shown version', () => {
  it(`SINK-5, SINK-6: three phones and a new phone agree in ${randomCases} random cases`, () => {
    const all = Array.from({ length: randomCases }, (_, seed) => run(resolveVersions, seed + 1));
    const different = all.flatMap((views, index) =>
      new Set(views).size > 1 ? [{ seed: index + 1, views }] : [],
    );
    expect(different.slice(0, 2)).toEqual([]);
    const questions = all.filter((views) => views[0]?.includes('"isQuestion":true')).length;
    expect(questions).toBeGreaterThan(randomCases / 20);
  });

  it('SINK-6: the control without the list of a removal fails', () => {
    expect(countDifferent((versions) => resolveVersions(versions, none), 1_000)).toBeGreaterThan(
      20,
    );
  });

  it('SINK-6: the control that shows the newest number of a phone fails', () => {
    const wrong: ResolveRule = (versions, removed) =>
      resolveVersions(
        versions.map((version) => ({ ...version, place: null })),
        removed,
      );
    expect(countDifferent(wrong, 1_000)).toBeGreaterThan(20);
  });

  it('SINK-6: two changes of one version make a question and show the first', () => {
    const versions = [kept('first', 1), kept('b', 3, ['first']), kept('a', 2, ['first'])];
    const resolution = resolveVersions(versions, none);
    expect(resolution).toMatchObject({ state: 'kept', shown: { id: 'a' }, isQuestion: true });
    const answer = kept('answer', 4, ['a', 'b']);
    expect(resolveVersions([...versions, answer], none)).toMatchObject({
      shown: { id: 'answer' },
      isQuestion: false,
    });
  });

  it('SINK-6: equal values make no question, and the next edit replaces both', () => {
    const versions = [kept('a', 1, [], 'same'), kept('b', 2, [], 'same')];
    const resolution = resolveVersions(versions, none);
    expect(resolution.isQuestion).toBe(false);
    expect(parentsOfEdit(resolution)).toEqual(['a', 'b']);
  });

  it('SINK-6: an own change that is not sent comes after the received changes', () => {
    const versions = [kept('first', 1), kept('own', null, ['first']), kept('other', 9, ['first'])];
    expect(resolveVersions(versions, none).shown?.id).toBe('other');
  });

  it('SINK-6: a deletion against a change keeps the changed version visible', () => {
    const deletion: Version = { ...kept('gone', 2, ['first'], 'deleted'), kind: 'deleted' };
    const versions = [kept('first', 1), deletion, kept('edit', 3, ['first'])];
    expect(resolveVersions(versions, none)).toMatchObject({
      state: 'kept',
      shown: { id: 'edit' },
      isQuestion: true,
    });
  });

  const removal: Version = { ...kept('removal', 3, [], 'removed'), kind: 'removed' };

  it('SINK-6: a favorite that was only used goes away without a question', () => {
    const versions = [kept('first', 1), removal];
    const removed = new Set(['first']);
    const use: Version = { ...kept('use', 2, ['first'], 'first'), isOnlyUse: true };
    expect(resolveVersions([...versions, use], removed)).toMatchObject({
      state: 'gone',
      isQuestion: false,
    });
    const rename = kept('rename', 4, ['use']);
    expect(resolveVersions([...versions, use, rename], removed)).toMatchObject({
      state: 'kept',
      shown: { id: 'rename' },
      isQuestion: true,
    });
  });

  it('CAT-6: a restore that knew the deletion wins, and its phone sends the record again', () => {
    const deletion: Version = { ...kept('trash', 1, ['first'], 'deleted'), kind: 'deleted' };
    const versions = [
      deletion,
      { ...removal, parents: ['trash'] },
      { ...kept('restore', 4, ['trash']), phone: 'B' },
    ];
    const removed = new Set(['first', 'trash']);
    expect(resolveVersions(versions, removed)).toMatchObject({
      state: 'kept',
      shown: { id: 'restore' },
      isQuestion: false,
    });
    expect(mustSendComplete(versions, removed, 'A')).toBe(false);
    expect(mustSendComplete(versions, removed, 'B')).toBe(true);
    const again = { ...kept('again', 5, ['restore', 'removal']), phone: 'B' };
    expect(mustSendComplete([...versions, again], removed, 'B')).toBe(false);
  });
});
