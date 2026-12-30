const mockNative = { setPlan: jest.fn() };
let mockModule: typeof mockNative | null = mockNative;

jest.mock('expo', () => ({ requireOptionalNativeModule: () => mockModule }));

const texts = { title: 'title', body: 'body', channel: 'channel' };
const reminders = [{ id: 'a1', remindOn: '2026-12-28', dueOn: '2026-12-31' }];

function load() {
  let loaded: typeof import('./index') | undefined;
  jest.isolateModules(() => {
    loaded = jest.requireActual<typeof import('./index')>('./index');
  });
  return loaded as typeof import('./index');
}

describe('reminders module', () => {
  it('gives the whole plan to Android', async () => {
    mockModule = mockNative;
    const module = load();

    await module.setPlan(reminders, texts);

    expect(module.isAvailable).toBe(true);
    expect(mockNative.setPlan).toHaveBeenCalledWith(reminders, texts);
  });

  it('says not available without the Android module', async () => {
    mockModule = null;
    const module = load();

    await expect(module.setPlan(reminders, texts)).resolves.toBeUndefined();
    expect(module.isAvailable).toBe(false);
  });
});
