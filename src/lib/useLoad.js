import { useCallback, useEffect, useRef, useState } from 'react';
import { friendlyDbError } from './dbErrors.js';

// Runs an async "loader" function and keeps track of loading, error and data.
//   const { data, loading, error, reload } = useLoad(() => listMyProducts(), []);
// "deps" works like the list in useEffect: when it changes, the data is loaded again.
// reload() loads again on demand and keeps showing the old data while it does.
// "loading" is worked out by comparing which request was asked for with which one has finished.
export function useLoad(loader, deps = []) {
  const depsKey = JSON.stringify(deps);
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({ data: null, error: '', depsKey: null, requestKey: null });

  const requestKey = `${depsKey}#${reloadCount}`;

  // Always call the newest loader function without making it a dependency of the effect below.
  const loaderRef = useRef(loader);
  useEffect(() => {
    loaderRef.current = loader;
  });

  useEffect(() => {
    let cancelled = false; // ignore the answer if the page was left before it arrived

    loaderRef
      .current()
      .then((data) => {
        if (!cancelled) {
          setResult({ data, error: '', depsKey, requestKey });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setResult({ data: null, error: friendlyDbError(error), depsKey, requestKey });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [depsKey, requestKey]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  const finished = result.requestKey === requestKey;
  return {
    // Old data is kept during a reload, but data that belongs to different "deps" is hidden.
    data: result.depsKey === depsKey ? result.data : null,
    loading: !finished,
    error: finished ? result.error : '',
    reload,
  };
}
