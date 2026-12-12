/*
 * Messages for actions (save profile, follow). 401 returns null because
 * the interceptor already handles it (clears the user, redirects to /login).
 */
export function toActionMessage(error) {
  const status = error?.response?.status;

  if (status === 401) return null;

  if (status === 403) {
    return "Your session is invalid. Reload the page and try again.";
  }

  if (!error?.response) {
    return "Can't reach the server. Check your connection and try again.";
  }

  return (
    error.response.data?.message || "Something went wrong. Try again later."
  );
}

// Neutral mapper for load (GET) errors in all profile hooks.
export function toLoadError(error) {
  return {
    status: error.response?.status ?? null,
    message: error.response?.data?.message ?? null,
  };
}
