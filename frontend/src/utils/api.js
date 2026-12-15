const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getToken() {
  return localStorage.getItem('buih_token');
}

export function setToken(token) {
  if (token) {
    localStorage.setItem('buih_token', token);
  } else {
    localStorage.removeItem('buih_token');
  }
}

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    if (
      res.status === 401 &&
      !['/auth/login', '/auth/register'].includes(path)
    ) {
      setToken(null);

      if (window.location.pathname !== '/login') {
        window.location.replace('/login?expired=1');
      }
    }

    const err = new Error(data?.message || `Permintaan gagal (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}
