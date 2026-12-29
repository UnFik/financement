import type { QueryClient } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { hideAsync, preventAutoHideAsync } from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { openData, startNewData, type OpenedData } from '@/data/openData';
import { DomainError, type DomainErrorCode } from '@/domain/errors';
import { fontFiles } from '@/theme';
import { introductionKey, readIntroduction } from './queries/useIntroduction';
import { createQueryClient } from './queryClient';

interface AppData extends OpenedData {
  client: QueryClient;
}

type Replace = (opened: OpenedData) => Promise<void>;

export type AppStart =
  | { status: 'loading' }
  | { status: 'ready'; data: AppData; replaceCount: number; replaceData: Replace }
  | {
      status: 'failed';
      code: DomainErrorCode | 'unknown';
      isBusy: boolean;
      retry: () => Promise<void>;
      startNew: () => Promise<void>;
    };

type Result =
  | { status: 'loading' }
  | { status: 'ready'; data: AppData }
  | { status: 'failed'; code: DomainErrorCode | 'unknown' };

preventAutoHideAsync().catch(() => undefined);

async function prepare(data: OpenedData): Promise<AppData> {
  const client = createQueryClient();
  try {
    await client.fetchQuery({
      queryKey: introductionKey,
      queryFn: () => readIntroduction(data.context),
    });
  } catch (error) {
    await data.context.database.close();
    throw error;
  }
  return { ...data, client };
}

async function resultOf(open: () => Promise<OpenedData>): Promise<Result> {
  try {
    return { status: 'ready', data: await prepare(await open()) };
  } catch (error) {
    return { status: 'failed', code: error instanceof DomainError ? error.code : 'unknown' };
  }
}

export function useAppStart(): AppStart {
  const [areFontsLoaded, fontError] = useFonts(fontFiles);
  const [result, setResult] = useState<Result>({ status: 'loading' });
  const [isBusy, setIsBusy] = useState(false);
  const [replaceCount, setReplaceCount] = useState(0);
  const areFontsReady = areFontsLoaded || fontError !== null;
  const isLoading = result.status === 'loading' || !areFontsReady;

  useEffect(() => {
    let isMounted = true;
    const start = async () => {
      const opened = await resultOf(openData);
      if (isMounted) setResult(opened);
      else if (opened.status === 'ready') await opened.data.context.database.close();
    };
    void start();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isLoading) hideAsync().catch(() => undefined);
  }, [isLoading]);

  const openAgain = async (open: () => Promise<OpenedData>) => {
    if (isBusy) return;
    setIsBusy(true);
    setResult(await resultOf(open));
    setIsBusy(false);
  };

  if (result.status === 'loading' || !areFontsReady) return { status: 'loading' };
  if (result.status === 'ready') {
    const replaceData = async (opened: OpenedData) => {
      setResult(await resultOf(() => Promise.resolve(opened)));
      setReplaceCount((count) => count + 1);
    };
    return { ...result, replaceCount, replaceData };
  }
  return {
    ...result,
    isBusy,
    retry: () => openAgain(openData),
    startNew: () => openAgain(startNewData),
  };
}
