const LARGE_PERCENT = 130;

export const isLargeText = (fontScale: number) => Math.round(fontScale * 100) >= LARGE_PERCENT;
