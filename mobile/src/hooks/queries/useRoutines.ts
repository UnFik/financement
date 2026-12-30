import { confirmRoutinePeriod, type RoutineConfirmation } from '@/data/routines/confirm';
import {
  changeRoutineSchedule,
  listRoutines,
  saveRoutine,
  skipRoutinePeriod,
  stopRoutine,
  takeRoutineSkipBack,
  type NewRoutine,
  type RoutineChange,
  type RoutinePeriodRef,
} from '@/data/routines/routines';
import { useData } from '@/hooks/DataProvider';
import { useRead } from './useRead';
import { useSend } from './useSend';

export const useRoutines = () => useRead(['routines'], listRoutines);

export function useSaveRoutine() {
  const context = useData();
  return useSend((input: NewRoutine) => saveRoutine(context, input));
}

export function useChangeRoutine() {
  const context = useData();
  return useSend((input: RoutineChange) => changeRoutineSchedule(context, input));
}

export function useConfirmRoutinePeriod() {
  const context = useData();
  return useSend((input: RoutineConfirmation) => confirmRoutinePeriod(context, input));
}

export function useSkipRoutinePeriod() {
  const context = useData();
  return useSend((input: RoutinePeriodRef) => skipRoutinePeriod(context, input));
}

export function useTakeRoutineSkipBack() {
  const context = useData();
  return useSend((input: RoutinePeriodRef) => takeRoutineSkipBack(context, input));
}

export function useStopRoutine() {
  const context = useData();
  return useSend((routineId: string) => stopRoutine(context, routineId));
}
