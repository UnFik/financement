import { useState } from 'react';
import type { DueState } from '@/domain/bills/dueStates';
import { isCreditCard } from '@/domain/wallets/walletType';
import { useDefaultWallets, useWallets } from '@/hooks/queries/useWallets';
import { useWalletAddition } from '@/hooks/useWalletAddition';

export function usePaymentWallets(due: DueState) {
  const isCard = due.categoryId === null;
  const { data: wallets = [], isSuccess: isLoaded } = useWallets();
  const { data: defaults } = useDefaultWallets();
  const [sourceId, setSourceId] = useState<string>();
  const [cardId, setCardId] = useState<string>();

  const cards = wallets.filter(({ type }) => isCreditCard(type));
  const defaultCardId = defaults?.destinationWalletId;
  const card = isCard
    ? (cards.find(({ id }) => id === cardId) ??
      cards.find(({ id }) => id === defaultCardId) ??
      cards[0])
    : undefined;
  const defaultId = isCard ? defaults?.walletIds.transfer : defaults?.walletIds.expense;
  const usable = wallets.filter(({ id }) => id !== card?.id);
  const source =
    usable.find(({ id }) => id === sourceId) ??
    usable.find(({ id }) => id === defaultId) ??
    usable[0];

  const add = useWalletAddition(wallets, (side, id) => {
    if (side === 'destination') setCardId(id);
    else setSourceId(id);
  });

  return {
    isCard,
    isCardMissing: isCard && isLoaded && cards.length === 0,
    wallets,
    cards,
    source,
    card,
    selectSource: setSourceId,
    selectCard: setCardId,
    addSource: () => add('wallet'),
    addCard: () => add('destination'),
  };
}

export type PaymentWallets = ReturnType<typeof usePaymentWallets>;
