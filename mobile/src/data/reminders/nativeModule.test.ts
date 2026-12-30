const mockNative = { setPlan: jest.fn(), plannedIds: jest.fn(), isAllowed: jest.fn() };
let mockModule: typeof mockNative | null = mockNative;

jest.mock('expo', () => ({ requireOptionalNativeModule: () => mockModule }));

const texts = { title: 'title', body: 'body', channel: 'channel' };
const reminders = [{ id: 'a1', remindOn: '2026-12-28', dueOn: '2026-12-31' }];

function load() {
  let loaded: typeof import('./nativeModule') | undefined;
  jest.isolateModules(() => {
    loaded = jest.requireActual<typeof import('./nativeModule')>('./nativeModule');
  });
  return loaded as typeof import('./nativeModule');
}

describe('reminders module', () => {
  it('gives the whole plan to Android', async () => {
    mockModule = mockNative;
    const module = load();

    await module.setPlan(reminders, texts);

    expect(module.isAvailable).toBe(true);
    expect(mockNative.setPlan).toHaveBeenCalledWith(reminders, texts);
  });

  it('reads the last plan and the permission from Android', async () => {
    mockModule = mockNative;
    mockNative.plannedIds.mockResolvedValue(['a1']);
    mockNative.isAllowed.mockResolvedValue(true);
    const module = load();

    await expect(module.plannedIds()).resolves.toEqual(['a1']);
    await expect(module.isAllowed()).resolves.toBe(true);
  });

  it('says not available without the Android module', async () => {
    mockModule = null;
    const module = load();

    await expect(module.setPlan(reminders, texts)).resolves.toBeUndefined();
    await expect(module.plannedIds()).resolves.toEqual([]);
    await expect(module.isAllowed()).resolves.toBe(false);
    expect(module.isAvailable).toBe(false);
  });
});
