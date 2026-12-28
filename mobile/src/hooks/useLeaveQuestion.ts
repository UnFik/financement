import { usePreventRemove } from 'expo-router';
import { useState } from 'react';

export type LeaveQuestionState = ReturnType<typeof useLeaveQuestion>;

export function useLeaveQuestion(hasInput: boolean) {
  const [repeat, setRepeat] = useState<(() => void) | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const disablePrevention = usePreventRemove(hasInput && !isLeaving, (prevented) =>
    setRepeat(() => prevented.repeat),
  );
  const close = () => {
    setIsLeaving(true);
    setRepeat(null);
  };

  return {
    isAsking: repeat !== null,
    stay: () => setRepeat(null),
    leave: () => {
      close();
      repeat?.();
    },
    allowLeave: () => {
      close();
      disablePrevention();
    },
  };
}
