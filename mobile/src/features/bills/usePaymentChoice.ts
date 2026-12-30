import { useState } from 'react';
import { useBillQuestionItems } from '@/hooks/queries/useBills';
import { useOpenQuestion } from '@/hooks/queries/useQuestions';

export function usePaymentChoice(billId: string) {
  const open = useOpenQuestion();
  const { data: items, error } = useBillQuestionItems();
  const [openedId, setOpenedId] = useState<string>();
  if (error) throw error;
  const asked = items?.find(({ id }) => id.startsWith(`payments:${billId}:`))?.id;
  const skipId = openedId?.replace(/^payments:/, 'skip:');
  const isChosen =
    openedId !== undefined && !items?.some(({ id }) => id === openedId || id === skipId);

  return {
    isAsked: asked !== undefined,
    isChosen,
    choose: () => {
      if (!asked) return;
      setOpenedId(asked);
      open({ type: 'payments', id: asked });
    },
    close: () => setOpenedId(undefined),
  };
}
