export const SIZE_LEVELS = [2048, 4096, 8192, 16_384, 32_768, 65_536, 131_072, 262_144] as const;

export function levelFor(size: number) {
  return SIZE_LEVELS.find((level) => level >= size) ?? null;
}
