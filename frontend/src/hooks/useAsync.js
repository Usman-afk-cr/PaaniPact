import { useCallback, useEffect, useRef, useState } from 'react';
import { subscribeToData } from '../services/dataEvents';

/**
 * Runs an async function (usually a service call) and tracks its state.
 *
 *   const { data, loading, error, reload, setData } = useAsync(() => requestService.listMine(), [], {
 *     refreshOn: ['requests'],   // reload automatically when request data changes anywhere
 *   });
 *
 * - `loading` is true only for the first load (and manual reloads) – background refreshes
 *   triggered by `refreshOn` keep showing the current data, so the screen doesn't flicker.
 * - `reload()` runs the request again (e.g. a "Try again" button).
 * - `setData()` updates the data locally after add/edit/delete.
 *
 * `deps` works like useEffect's dependency array: when a value changes, the request re-runs.
 */
export function useAsync(asyncFn, deps = [], { refreshOn } = {}) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const latestRequest = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const execute = useCallback(asyncFn, deps);

  const run = useCallback(
    async (silent) => {
      const requestId = ++latestRequest.current;
      if (!silent) setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const data = await execute();
        if (requestId === latestRequest.current) setState({ data, loading: false, error: null });
        return data;
      } catch (error) {
        if (requestId === latestRequest.current) setState((prev) => ({ ...prev, loading: false, error: silent && prev.data ? prev.error : error }));
        return undefined;
      }
    },
    [execute],
  );

  const reload = useCallback(() => run(false), [run]);

  useEffect(() => {
    run(false);
    return () => {
      latestRequest.current += 1;
    };
  }, [run]);

  const refreshKey = refreshOn?.join('|') ?? '';
  useEffect(() => {
    if (!refreshKey) return undefined;
    return subscribeToData(refreshKey.split('|'), () => run(true));
  }, [refreshKey, run]);

  const setData = useCallback((updater) => {
    setState((prev) => ({ ...prev, data: typeof updater === 'function' ? updater(prev.data) : updater }));
  }, []);

  return { ...state, reload, setData };
}
