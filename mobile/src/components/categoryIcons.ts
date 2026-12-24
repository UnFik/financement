import { categoryIconPaths, type CategoryIconName } from './iconPaths';
import type { IconTone } from './IconTile';

export type { CategoryIconName } from './iconPaths';

export const categoryIconTones: Record<CategoryIconName, IconTone> = {
  category: 'lilac',
  food: 'rose',
  shopping: 'orange',
  transport: 'mint',
  music: 'lilac',
  house: 'lilac',
  health: 'rose',
  education: 'orange',
  sport: 'mint',
  gift: 'rose',
  star: 'orange',
  motorbike: 'lilac',
  laptop: 'lilac',
  internet: 'mint',
  phone: 'lilac',
  other: 'lilac',
  fee: 'mint',
  salary: 'mint',
};

export const categoryIconChoices = [
  'category',
  'food',
  'shopping',
  'transport',
  'music',
  'house',
  'health',
  'education',
  'sport',
  'gift',
  'star',
  'motorbike',
  'laptop',
  'internet',
  'phone',
  'other',
] as const satisfies readonly CategoryIconName[];

export function isCategoryIconName(value: string): value is CategoryIconName {
  return Object.hasOwn(categoryIconPaths, value);
}
