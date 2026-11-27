const base = (import.meta.env?.VITE_API_URL || '').replace(/\/$/, '');
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}
export async function request(path, {
  body,
  form = false,
  ...options
} = {}) {
  let response;
  try {
    response = await fetch(`${base}${path}`, {
      ...options,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(body ? {
          'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json'
        } : {})
      },
      ...(body ? {
        body: form ? new URLSearchParams(body) : JSON.stringify(body)
      } : {})
    });
  } catch {
    throw new ApiError('Unable to connect. Check your connection and try again.', 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = data?.detail;
    throw new ApiError(typeof detail === 'string' ? detail : Array.isArray(detail) ? detail.map(item => item.msg).join(' ') : 'Something went wrong. Please try again.', response.status);
  }
  if (!data) throw new ApiError('The server returned an unexpected response. Please try again.', response.status);
  return data;
}
let refreshPromise;
export function refreshSession() {
  if (!refreshPromise) refreshPromise = request('/auth/refresh', {
    method: 'POST'
  }).finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}
export async function authenticatedRequest(path, options) {
  try {
    return await request(path, options);
  } catch (error) {
    if (error.status !== 401) throw error;
    await refreshSession();
    return request(path, options);
  }
}
export const authApi = {
  me: () => authenticatedRequest('/auth/me'),
  login: (email, password) => request('/auth/user_login', {
    method: 'POST',
    form: true,
    body: {
      username: email,
      password
    }
  }),
  register: body => request('/auth/user_registration', {
    method: 'POST',
    body
  }),
  forgot: email => request('/auth/forgot-password', {
    method: 'POST',
    body: {
      email
    }
  }),
  reset: (token, password) => request('/auth/reset-password', {
    method: 'POST',
    form: true,
    body: {
      token,
      new_password: password
    }
  }),
  verify: token => request(`/auth/verify-email?token=${encodeURIComponent(token)}`),
  logout: () => authenticatedRequest('/auth/logout', {
    method: 'POST'
  })
};
