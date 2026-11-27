import { useCallback, useEffect, useRef } from 'react';

export function useAbort() {
  const controller = useRef(null);
  const begin = useCallback(() => {
    controller.current?.abort();
    controller.current = new AbortController();
    return controller.current;
  }, []);
  const abort = useCallback(() => controller.current?.abort(), []);
  const clear = useCallback(current => {
    if (!current || controller.current === current) controller.current = null;
  }, []);
  useEffect(() => () => controller.current?.abort(), []);
  return { begin, abort, clear };
}
