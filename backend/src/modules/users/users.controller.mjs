import {
  getProfile,
  updateOwnProfile,
  followUser,
  unfollowUser,
  getUserFavorites,
  getUserAnimeList,
  getUserFavoriteCharacters,
  getUserPosts,
  setProfileImage,
  removeProfileImage,
  searchUsers,
} from "./users.service.mjs";

export const getUserProfile = async (req, res) => {
  const data = await getProfile(req.params.username.trim(), req.user?.id);
  res.status(200).json({ status: "success", data });
};

export const updateMyProfile = async (req, res) => {
  const data = await updateOwnProfile(req.user.id, req.body);
  res.status(200).json({ status: "success", data });
};

export const followUserHandler = async (req, res) => {
  const data = await followUser(req.user.id, req.params.username.trim());
  res.status(200).json({ status: "success", data });
};

export const unfollowUserHandler = async (req, res) => {
  const data = await unfollowUser(req.user.id, req.params.username.trim());
  res.status(200).json({ status: "success", data });
};

export const getUserFavoritesHandler = async (req, res) => {
  const { data, limit } = await getUserFavorites(
    req.params.username.trim(),
    req.user?.id,
  );
  res
    .status(200)
    .json({ status: "success", results: data.length, limit, data });
};

export const getUserAnimeListHandler = async (req, res) => {
  // The route already validated limit (1-50). The query is not overwritten
  // by validate(), so it is still a string here. Absent = full list.
  const limit =
    req.query.limit === undefined ? undefined : Number(req.query.limit);
  const { data, total } = await getUserAnimeList(
    req.params.username.trim(),
    req.user?.id,
    { limit },
  );
  res.status(200).json({
    status: "success",
    results: data.length,
    // `total` only exists when limit is sent, so the old response is unchanged.
    ...(limit !== undefined && { total }),
    data,
  });
};

export const getUserFavoriteCharactersHandler = async (req, res) => {
  const { data, limit } = await getUserFavoriteCharacters(
    req.params.username.trim(),
    req.user?.id,
  );
  res
    .status(200)
    .json({ status: "success", results: data.length, limit, data });
};

export const getUserPostsHandler = async (req, res) => {
  const { data, meta } = await getUserPosts(
    req.params.username.trim(),
    req.user?.id,
    req.query,
  );
  res.status(200).json({ status: "success", results: data.length, meta, data });
};

export const uploadImageHandler = (kind) => async (req, res) => {
  const data = await setProfileImage(req.user.id, kind, req.file);
  res.status(200).json({ status: "success", data });
};

export const removeImageHandler = (kind) => async (req, res) => {
  const data = await removeProfileImage(req.user.id, kind);
  res.status(200).json({ status: "success", data });
};

const toInt = (value) => (value === undefined ? undefined : Number(value));

export const listUsersHandler = async (req, res) => {
  const { q, page, limit } = req.query; // validated strings
  const { data, meta } = await searchUsers({
    q,
    page: toInt(page),
    limit: toInt(limit),
  });
  res.status(200).json({ status: "success", results: data.length, meta, data });
};
