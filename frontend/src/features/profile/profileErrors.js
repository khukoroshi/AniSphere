/*
 * Messages for actions (save profile, follow). 401 returns null because
 * the interceptor already handles it (clears the user, redirects to /login).
 */
import { SERVER_WAKING_MESSAGE } from "../../services/api";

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

// Messages for avatar/banner upload and remove (by status code, not text).
export function toImageActionMessage(error) {
  if (error?.isServerWaking) return SERVER_WAKING_MESSAGE;
  const status = error?.response?.status;
  const serverMessage = error?.response?.data?.message;

  if (status === 401) return null;

  if (!error?.response) {
    return "Can't reach the server. Check your connection and try again.";
  }

  switch (status) {
    case 400:
      return (
        serverMessage ||
        "This file can't be used. Choose a JPG, PNG, or WebP image."
      );
    case 413:
      return "That image is too large. Choose a smaller one.";
    case 429:
      return serverMessage || "Too many image changes. Try again later.";
    case 502:
    case 504:
      return "The image service isn't responding. Try again in a moment.";
    case 503:
      return "Image uploads aren't available right now. Try again later.";
    default:
      return toActionMessage(error);
  }
}
