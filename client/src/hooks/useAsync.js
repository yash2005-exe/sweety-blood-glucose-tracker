import { useCallback, useEffect, useRef, useState } from 'react';
import { getApiError } from '../services/api.js';

/** Runs `fn` on mount and whenever `deps` change; exposes { data, loading, error, reload }. */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const latest = useRef(0);

  const run = useCallback(() => {
    const id = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    return fn().then(
      (data) => id === latest.current && setState({ data, loading: false, error: null }),
      (err) => id === latest.current && setState({ data: null, loading: false, error: getApiError(err).message })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
  }, [run]);

  return { ...state, reload: run };
}
