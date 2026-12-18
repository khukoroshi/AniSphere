import AppError from "../../utils/appError.mjs";
import { ensureCatalogEntry } from "../anime/index.mjs";
import Post from "./posts.model.mjs";

const DEFAULT_PAGE_LIMIT = 20;
const POST_NOT_FOUND = "Post not found";
const NOT_OWNER = "You can only delete your own posts";

// Takes the raw (already validated) query strings: page and limit.
const normalizePaging = (query = {}) => ({
  page: query.page === undefined ? 1 : Number(query.page),
  limit: query.limit === undefined ? DEFAULT_PAGE_LIMIT : Number(query.limit),
});

// Never include email, password hash, or us_id in this shape.
const toPostItem = (row, viewerId) => ({
  id: row.id,
  content: row.content,
  createdAt: new Date(row.created_at).toISOString(),
  author: {
    username: row.us_name,
    displayName: row.display_name ?? row.us_name,
    accent: row.accent ?? "default",
    avatarUrl: row.avatar_url ?? null,
  },
  anime:
    row.anime_external_id == null
      ? null
      : {
          externalId: row.anime_external_id,
          title: row.anime_title,
          imgUrl: row.anime_cover ?? null,
          type: row.anime_type,
        },
  likesCount: Number(row.likes_count),
  likedByMe: Boolean(Number(row.liked_by_me)),
  commentsCount: Number(row.comments_count),
  isOwner: viewerId != null && row.user_id === viewerId,
});

// Fetches limit + 1 rows: the extra row only tells us if a next page exists.
const paginate = async (fetchRows, viewerId, query) => {
  const { page, limit } = normalizePaging(query);
  const rows = await fetchRows({
    limit: limit + 1,
    offset: (page - 1) * limit,
  });
  return {
    data: rows.slice(0, limit).map((row) => toPostItem(row, viewerId)),
    meta: { page, limit, hasNextPage: rows.length > limit },
  };
};

export const listPublicPosts = (viewerId, query) =>
  paginate((page) => Post.listPublic(viewerId, page), viewerId, query);

export const listFollowingPosts = (viewerId, query) =>
  paginate((page) => Post.listFollowing(viewerId, page), viewerId, query);

// Privacy (403 for private profiles) is checked by users.service BEFORE this.
export const listPostsByAuthor = (authorId, viewerId, query) =>
  paginate(
    (page) => Post.listByAuthor(authorId, viewerId, page),
    viewerId,
    query,
  );

export const createPost = async (userId, { content, animeExternalId }) => {
  let animeId = null;
  if (animeExternalId !== undefined) {
    // Network call to AniList happens before the INSERT, outside any lock.
    animeId = (await ensureCatalogEntry(animeExternalId)).id;
  }
  const postId = await Post.create({ userId, animeId, content });
  const row = await Post.findVisibleById(postId, userId);
  return toPostItem(row, userId);
};

export const deletePost = async (userId, postId) => {
  // 404 also hides posts the caller may not see; 403 = visible but not theirs.
  const row = await Post.findVisibleById(postId, userId);
  if (!row) throw new AppError(POST_NOT_FOUND, 404);
  if (row.user_id !== userId) throw new AppError(NOT_OWNER, 403);
  await Post.remove(postId, userId);
  return { id: postId, deleted: true };
};

export const likePost = async (userId, postId) => {
  if (!(await Post.findVisibleById(postId, userId))) {
    throw new AppError(POST_NOT_FOUND, 404);
  }
  try {
    await Post.addLike(userId, postId);
  } catch (error) {
    // The post was deleted between the check and the INSERT.
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      throw new AppError(POST_NOT_FOUND, 404);
    }
    throw error;
  }
  return { postId, isLiked: true, likesCount: await Post.countLikes(postId) };
};

export const unlikePost = async (userId, postId) => {
  if (!(await Post.findVisibleById(postId, userId))) {
    throw new AppError(POST_NOT_FOUND, 404);
  }
  await Post.removeLike(userId, postId);
  return { postId, isLiked: false, likesCount: await Post.countLikes(postId) };
};

// For other modules (comments). 404 if missing or not visible to the viewer.
export const requireVisiblePost = async (postId, viewerId) => {
  const row = await Post.findVisibleRef(postId, viewerId);
  if (!row) throw new AppError(POST_NOT_FOUND, 404);
  return { id: row.id, authorId: row.user_id };
};
