import { useLayoutEffect, useReducer, useRef } from 'react';

export function useNewestReducer<State, Action>(
  reduce: (state: State, action: Action) => State,
  start: State,
) {
  const [state, dispatch] = useReducer(reduce, start);
  const newest = useRef(state);
  useLayoutEffect(() => {
    newest.current = state;
  }, [state]);

  const change = (action: Action) => {
    newest.current = reduce(newest.current, action);
    dispatch(action);
  };
  const readNewest = () => newest.current;
  return { state, change, changeInRender: dispatch, readNewest };
}
