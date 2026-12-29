import { LockedPage } from './LockedPage';
import { OpenGate } from './OpenGate';

export function OpenScreen() {
  return (
    <OpenGate>
      <LockedPage />
    </OpenGate>
  );
}
