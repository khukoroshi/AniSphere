import axios from "axios";

const CSRF_METHODS = ["post", "put", "patch", "delete"];

function getCookie(name) {
  const row = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${name}=`));

  return row ? decodeURIComponent(row.slice(name.length + 1)) : null;
}

export function hasCsrfCookie() {
  return getCookie("csrf_token") !== null;
}

/*
 * AuthProvider mendaftarkan fungsi ini agar 401 bisa mengosongkan
 * state user tanpa reload halaman.
 */
let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export const SERVER_WAKING_MESSAGE =
  "The server is waking up. Please try again in a minute.";

const GATEWAY_STATUSES = [502, 503, 504];

function isBackendError(data) {
  return data?.status === "error" && typeof data.message === "string";
}

function toWakingError(error) {
  const status = error.response?.status;

  error.isServerWaking = true;
  error.message = SERVER_WAKING_MESSAGE;
  error.response = {
    ...error.response,
    status: GATEWAY_STATUSES.includes(status) ? status : 503,
    data: { status: "error", message: SERVER_WAKING_MESSAGE },
  };

  return error;
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  // FormData: let the browser set multipart + boundary itself.
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }

  if (CSRF_METHODS.includes(config.method?.toLowerCase())) {
    const csrfToken = getCookie("csrf_token");

    if (csrfToken) {
      config.headers["X-CSRF-Token"] = csrfToken;
    }
  }

  return config;
});

api.interceptors.response.use(
  (response) => {
    // API tidak pernah membalas HTML: ini halaman tunggu atau rewrite yang salah.
    const contentType = String(response.headers["content-type"] ?? "");

    if (contentType.includes("text/html")) {
      const error = new Error();
      error.config = response.config;
      error.response = response;
      return Promise.reject(toWakingError(error));
    }

    return response;
  },
  (error) => {
    // Pengecekan sesi awal memakai skipUnauthorizedHandler: 401 di sana normal.
    if (
      error.response?.status === 401 &&
      !error.config?.skipUnauthorizedHandler
    ) {
      unauthorizedHandler?.();
    }

    const isGatewayFailure =
      GATEWAY_STATUSES.includes(error.response?.status) &&
      !isBackendError(error.response.data);
    const isNetworkFailure = !error.response && error.code !== "ERR_CANCELED";

    if (isGatewayFailure || isNetworkFailure) {
      toWakingError(error);
    }

    return Promise.reject(error);
  },
);

export default api;
