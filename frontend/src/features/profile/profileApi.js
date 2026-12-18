import api from "../../services/api";

export async function getProfile(username, { signal } = {}) {
  const response = await api.get(`/users/${encodeURIComponent(username)}`, {
    signal,
  });

  return response.data.data;
}

export async function updateProfile({ displayName, bio, isPrivate, accent }) {
  const response = await api.put("/users/profile", {
    displayName,
    bio,
    isPrivate,
    accent,
  });

  return response.data.data;
}

export async function followUser(username) {
  const response = await api.post(
    `/users/${encodeURIComponent(username)}/follow`,
  );

  return response.data.data;
}

export async function unfollowUser(username) {
  const response = await api.delete(
    `/users/${encodeURIComponent(username)}/follow`,
  );

  return response.data.data;
}

export async function getProfileFavoriteAnime(username, { signal } = {}) {
  const response = await api.get(
    `/users/${encodeURIComponent(username)}/favorites/anime`,
    { signal },
  );
  const body = response.data;

  return {
    items: Array.isArray(body.data) ? body.data : [],
    limit: Number.isFinite(body.limit) ? body.limit : 10,
  };
}

export async function getProfileFavoriteCharacters(username, { signal } = {}) {
  const response = await api.get(
    `/users/${encodeURIComponent(username)}/favorites/characters`,
    { signal },
  );
  const body = response.data;

  return {
    items: Array.isArray(body.data) ? body.data : [],
    limit: Number.isFinite(body.limit) ? body.limit : 20,
  };
}

// limit omitted: all entries (newest added first). limit 1-50: latest updated first + total.
export async function getProfileAnimeList(username, { signal, limit } = {}) {
  const response = await api.get(
    `/users/${encodeURIComponent(username)}/anime`,
    { signal, params: limit ? { limit } : undefined },
  );
  const body = response.data;
  const items = Array.isArray(body.data) ? body.data : [];

  return {
    items,
    total: Number.isFinite(body.total) ? body.total : items.length,
  };
}

// kind: "avatar" | "banner" (internal constant, never user input).
export async function uploadProfileImage(kind, file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.put(`/users/profile/${kind}`, formData);

  return response.data.data;
}

export async function removeProfileImage(kind) {
  const response = await api.delete(`/users/profile/${kind}`);

  return response.data.data;
}
