import { useState } from 'react';
import { usePhones } from '@/hooks/queries/useSyncState';
import { useGoTo } from '@/hooks/useGoTo';
import { useBack } from '@/hooks/useLeaveAccount';
import { ActiveGate } from './ActiveGate';
import { CodeEnd } from './CodeEnd';
import type { RemovedPhone } from './codeTexts';
import { NewCodeSteps, type StepsEnd } from './NewCodeSteps';
import { shownPhones } from './phoneNames';

export function RemovePhoneScreen({ id }: { id: string }) {
  return <ActiveGate>{() => <FindPhone id={id} />}</ActiveGate>;
}

function FindPhone({ id }: { id: string }) {
  const { data: phones, error } = usePhones();
  const [found, setFound] = useState<RemovedPhone | null>(null);
  if (error) throw error;
  if (found) return <Removal phone={found} />;
  if (!phones) return null;
  const phone = shownPhones(phones).find((shown) => shown.id === id && !shown.isThisPhone);
  if (!phone) return <ToPhones />;
  setFound(phone);
  return null;
}

function ToPhones() {
  useGoTo('/account/sync/phones');
  return null;
}

function Removal({ phone }: { phone: RemovedPhone }) {
  const goBack = useBack();
  const [end, setEnd] = useState<StepsEnd | null>(null);
  if (!end) return <NewCodeSteps phone={phone} onEnd={setEnd} onLeave={goBack} />;
  return (
    <CodeEnd end={end} phone={phone} onEnd={setEnd} onRetry={() => setEnd(null)} onLeave={goBack} />
  );
}
