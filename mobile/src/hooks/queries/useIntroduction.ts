import {
  completeIntroduction,
  getIntroduction,
  skipIntroduction,
} from '@/data/settings/introduction';
import { useRead } from './useRead';
import { useWrite } from './useWrite';

export const introductionKey = ['introduction'];

export const useIntroduction = () => useRead(introductionKey, getIntroduction);

export const useCompleteIntroduction = () => useWrite(completeIntroduction);

export const useSkipIntroduction = () => useWrite(skipIntroduction);
