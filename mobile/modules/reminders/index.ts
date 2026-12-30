import { requireOptionalNativeModule } from 'expo';

const native = requireOptionalNativeModule('Reminders');

export const isAvailable = native !== null;
