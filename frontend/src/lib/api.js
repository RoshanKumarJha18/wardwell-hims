import { useCallback, useEffect, useState } from 'react';

export async function api(path, method = 'GET', body) {
  let response;
  try {
    response = await fetch('/api' + path, {
      method,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Wardwell-Client': 'web' },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error('Could not reach the server. Check your connection and retry.');
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/'))
      window.dispatchEvent(new Event('wardwell:expired'));
    throw new Error(data.error || 'The server could not complete this request.');
  }
  return data;
}
export function useData(path, revision = 0) {
  const [tick, setTick] = useState(0);
  const [state, setState] = useState({ path: null });
  const reload = useCallback(() => setTick((x) => x + 1), []);
  useEffect(() => {
    let active = true;
    if (!path) return;
    setState((s) => (s.path === path ? { ...s, error: null } : { path }));
    api(path)
      .then((data) => {
        if (active) setState({ path, data });
      })
      .catch((error) => {
        if (active) setState({ path, error: error.message });
      });
    return () => {
      active = false;
    };
  }, [path, revision, tick]);
  return { ...(state.path === path ? state : {}), reload };
}
