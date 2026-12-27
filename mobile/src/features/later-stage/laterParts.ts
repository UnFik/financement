import type { TextKey } from '@/i18n';

export const laterParts = {
  account: 'laterStage.account',
  aiFeatures: 'laterStage.aiFeatures',
  bills: 'laterStage.bills',
  budget: 'laterStage.budget',
  camera: 'laterStage.camera',
  dataInfo: 'laterStage.dataInfo',
  import: 'laterStage.import',
  notifications: 'laterStage.notifications',
  receiptPhotos: 'laterStage.receiptPhotos',
  recurring: 'laterStage.recurring',
  reports: 'laterStage.reports',
  security: 'laterStage.security',
  sharedWallets: 'laterStage.sharedWallets',
  startDay: 'laterStage.startDay',
  wealth: 'laterStage.wealth',
} as const satisfies Record<string, TextKey>;

export type LaterPart = keyof typeof laterParts;

export function isLaterPart(part: string): part is LaterPart {
  return Object.hasOwn(laterParts, part);
}
