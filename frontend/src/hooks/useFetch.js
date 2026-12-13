import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '../utils/api';

export function useFetch(path, { interval } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latest = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      const id = ++latest.current;
      try {
        if (!silent) setLoading(true);
        setError('');
        const res = await apiFetch(path);
        if (id === latest.current) setData(res);
      } catch (err) {
        if (id === latest.current) setError(err.message);
      } finally {
        if (id === latest.current) setLoading(false);
      }
    },
    [path]
  );

  useEffect(() => {
    load();
    if (!interval) return undefined;
    const timer = setInterval(() => load(true), interval);
    return () => clearInterval(timer);
  }, [load, interval]);

  const reload = useCallback(() => load(false), [load]);

  return { data, loading, error, reload };
}