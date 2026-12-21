import AppError from "../../utils/appError.mjs";
import { getUserStats, listAnimeByUser } from "../watchlist/index.mjs";
import {
  listFavoriteAnime,
  MAX_FAVORITE_ANIME,
  listFavoriteCharacters,
  MAX_FAVORITE_CHARACTERS,
} from "../favorites/index.mjs";
import User from "./users.model.mjs";
import { listPostsByAuthor } from "../posts/index.mjs";
import {
  isCloudinaryConfigured,
  uploadProfileImage,
  deleteProfileImage,
} from "../../integrations/cloudinary/index.mjs";
import { detectImageType } from "../../utils/imageType.mjs";

export const isEmailTaken = (email) => User.emailExists(email);
export const findUserByEmail = (email) => User.findByEmail(email);
export const createUser = (data) => User.create(data);

export const getAvatarUrl = async (userId) => {
  const row = await User.findProfileById(userId);
  return row?.avatar_url ?? null;
};

const isOwner = (row, viewerId) => viewerId != null && viewerId === row.us_id;

// THE privacy rule. Private profile: only the owner (not anonymous, not
// followers). Used by profile stats and by the public list endpoints.
const canViewPrivateData = (row, viewerId) =>
  !row.is_private || isOwner(row, viewerId);

// Never include email, password hash, or us_id in this shape.
const buildProfile = async (row, viewerId) => {
  const isSelf = isOwner(row, viewerId);
  const isPrivate = Boolean(row.is_private);

  const [stats, counts, isFollowing] = await Promise.all([
    canViewPrivateData(row, viewerId) ? getUserStats(row.us_id) : null,
    User.getFollowCounts(row.us_id),
    viewerId != null && !isSelf ? User.isFollowing(viewerId, row.us_id) : false,
  ]);

  return {
    username: row.us_name,
    displayName: row.display_name ?? row.us_name,
    bio: row.bio ?? null,
    isPrivate,
    accent: row.accent ?? "default",
    avatarUrl: row.avatar_url ?? null,
    bannerUrl: row.banner_url ?? null,
    joinedAt: new Date(row.us_created_at).toISOString(),
    isSelf,
    followersCount: counts.followersCount,
    followingCount: counts.followingCount,
    isFollowing,
    stats,
  };
};

const USER_NOT_FOUND = "User not found";
const DISPLAY_NAME_MAX = 20;

export const getProfile = async (username, viewerId) => {
  const row = await User.findProfileByUsername(username);
  if (!row) throw new AppError(USER_NOT_FOUND, 404);
  return buildProfile(row, viewerId);
};

export const updateOwnProfile = async (userId, input) => {
  // Longer than 20 is only allowed when it equals the stored value
  // (legacy profiles). The extra query runs only in this rare case.
  if (
    input.displayName != null &&
    input.displayName.length > DISPLAY_NAME_MAX
  ) {
    const current = await User.findProfileById(userId);
    if (current?.display_name !== input.displayName) {
      throw new AppError(
        `Display name must be at most ${DISPLAY_NAME_MAX} characters`,
        400,
      );
    }
  }

  await User.upsertProfile(userId, input);
  const row = await User.findProfileById(userId);
  if (!row) throw new AppError(USER_NOT_FOUND, 404);
  return buildProfile(row, userId);
};

// kind is "avatar" | "banner" (fixed by the routes, never from the client).
export const setProfileImage = async (userId, kind, file) => {
  if (!detectImageType(file?.buffer)) {
    throw new AppError("Image must be a JPG, PNG, or WebP file", 400);
  }
  const { url } = await uploadProfileImage({
    userId,
    kind,
    buffer: file.buffer,
  });
  await User.setImageUrl(userId, kind, url);
  const row = await User.findProfileById(userId);
  if (!row) throw new AppError(USER_NOT_FOUND, 404);
  return buildProfile(row, userId);
};

// Idempotent. Cloudinary first: if it fails, the DB keeps the URL and the
// user can retry (no orphan file).
export const removeProfileImage = async (userId, kind) => {
  const row = await User.findProfileById(userId);
  if (!row) throw new AppError(USER_NOT_FOUND, 404);
  const column = `${kind}_url`;

  if (row[column]) {
    if (!isCloudinaryConfigured()) {
      throw new AppError("Image uploads are not available right now", 503);
    }
    await deleteProfileImage({ userId, kind });
    await User.setImageUrl(userId, kind, null);
  }
  return buildProfile({ ...row, [column]: null }, userId);
};

const resolveFollowTarget = async (viewerId, username) => {
  const target = await User.findIdByUsername(username);
  if (!target) throw new AppError(USER_NOT_FOUND, 404);
  if (target.us_id === viewerId) {
    throw new AppError("You cannot follow yourself", 400);
  }
  return target;
};

export const followUser = async (viewerId, username) => {
  const target = await resolveFollowTarget(viewerId, username);
  await User.follow(viewerId, target.us_id);
  const { followersCount } = await User.getFollowCounts(target.us_id);
  return { username: target.us_name, isFollowing: true, followersCount };
};

export const unfollowUser = async (viewerId, username) => {
  const target = await resolveFollowTarget(viewerId, username);
  await User.unfollow(viewerId, target.us_id);
  const { followersCount } = await User.getFollowCounts(target.us_id);
  return { username: target.us_name, isFollowing: false, followersCount };
};

const PROFILE_PRIVATE = "This profile is private";

// 404 if the user does not exist, 403 if private and the viewer is not the owner.
const findViewableProfile = async (username, viewerId) => {
  const row = await User.findProfileByUsername(username);
  if (!row) throw new AppError(USER_NOT_FOUND, 404);
  if (!canViewPrivateData(row, viewerId)) {
    throw new AppError(PROFILE_PRIVATE, 403);
  }
  return row;
};

export const getUserFavorites = async (username, viewerId) => {
  const row = await findViewableProfile(username, viewerId);
  const data = await listFavoriteAnime(row.us_id);
  return { data, limit: MAX_FAVORITE_ANIME };
};

export const getUserAnimeList = async (username, viewerId, { limit } = {}) => {
  const row = await findViewableProfile(username, viewerId);
  return listAnimeByUser(row.us_id, { limit }); // returns { data, total }
};

export const getUserFavoriteCharacters = async (username, viewerId) => {
  const row = await findViewableProfile(username, viewerId);
  const data = await listFavoriteCharacters(row.us_id);
  return { data, limit: MAX_FAVORITE_CHARACTERS };
};

export const getUserPosts = async (username, viewerId, query) => {
  const row = await findViewableProfile(username, viewerId); // 404 / 403
  return listPostsByAuthor(row.us_id, viewerId, query);
};

const USERS_DEFAULT_LIMIT = 24;

// "!" is the LIKE escape character (ESCAPE '!' in the model), so %, _ and !
// become plain text. A backslash is already plain text with this escape.
const escapeLike = (text) => text.replace(/[!%_]/g, "!$&");

// Only public data: never email or internal id.
export const searchUsers = async ({
  q = "",
  page = 1,
  limit = USERS_DEFAULT_LIMIT,
} = {}) => {
  const term = q.trim();
  const rows = await User.searchPublicProfiles({
    pattern: term ? `%${escapeLike(term)}%` : null,
    limit,
    offset: (page - 1) * limit,
  });
  const data = rows.slice(0, limit).map((row) => ({
    username: row.us_name,
    displayName: row.display_name ?? row.us_name,
    avatarUrl: row.avatar_url ?? null,
    followersCount: Number(row.followers_count),
  }));
  return { data, meta: { page, limit, hasNextPage: rows.length > limit } };
};
