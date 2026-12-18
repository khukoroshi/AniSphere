import AppError from "../../utils/appError.mjs";
import { requireVisiblePost } from "../posts/index.mjs";
import Comment from "./comments.model.mjs";

const DEFAULT_PAGE_LIMIT = 20;
export const MAX_REPLIES_PER_COMMENT = 50;
const COMMENT_NOT_FOUND = "Comment not found";
const POST_NOT_FOUND = "Post not found";
const NOT_ALLOWED =
  "You can only delete your own comments or comments on your own posts";

const normalizePaging = (query = {}) => ({
  page: query.page === undefined ? 1 : Number(query.page),
  limit: query.limit === undefined ? DEFAULT_PAGE_LIMIT : Number(query.limit),
});

// Never include email, password hash, or us_id in this shape.
const toCommentItem = (row, viewerId, postAuthorId) => {
  const isOwner = viewerId != null && row.user_id === viewerId;
  return {
    id: row.id,
    postId: row.post_id,
    parentCommentId: row.parent_comment_id ?? null,
    content: row.content,
    createdAt: new Date(row.created_at).toISOString(),
    author: {
      username: row.us_name,
      displayName: row.display_name ?? row.us_name,
      accent: row.accent ?? "default",
      accent: row.accent ?? "default",
      avatarUrl: row.avatar_url ?? null,
    },
    isOwner,
    canDelete: isOwner || (viewerId != null && viewerId === postAuthorId),
    replies: [], // filled only for top-level comments
  };
};

export const listComments = async (postId, viewerId, query) => {
  const post = await requireVisiblePost(postId, viewerId); // 404
  const { page, limit } = normalizePaging(query);

  // limit + 1 rows: the extra row only tells us if a next page exists.
  const rows = await Comment.listTopLevel(postId, viewerId, {
    limit: limit + 1,
    offset: (page - 1) * limit,
  });
  const pageRows = rows.slice(0, limit);
  const items = pageRows.map((row) =>
    toCommentItem(row, viewerId, post.authorId),
  );

  const byId = new Map(items.map((item) => [item.id, item]));
  const replyRows = await Comment.listReplies(
    items.map((item) => item.id),
    viewerId,
  );
  for (const row of replyRows) {
    byId
      .get(row.parent_comment_id)
      ?.replies.push(toCommentItem(row, viewerId, post.authorId));
  }

  return {
    data: items,
    meta: { page, limit, hasNextPage: rows.length > limit },
  };
};

export const createComment = async (
  userId,
  postId,
  { content, parentCommentId },
) => {
  const post = await requireVisiblePost(postId, userId); // 404
  let newId;

  try {
    if (parentCommentId === undefined) {
      newId = await Comment.createTopLevel({ postId, userId, content });
    } else {
      const parent = await Comment.findVisibleById(parentCommentId, userId);
      if (!parent) throw new AppError(COMMENT_NOT_FOUND, 404);
      if (parent.post_id !== postId) {
        throw new AppError("Parent comment does not belong to this post", 400);
      }
      if (parent.parent_comment_id !== null) {
        throw new AppError("You cannot reply to a reply", 400);
      }

      const result = await Comment.createReply({
        postId,
        userId,
        parentId: parentCommentId,
        content,
        maxReplies: MAX_REPLIES_PER_COMMENT,
      });
      if (result.missingParent) throw new AppError(COMMENT_NOT_FOUND, 404);
      if (result.full) {
        throw new AppError(
          `A comment can have at most ${MAX_REPLIES_PER_COMMENT} replies`,
          409,
        );
      }
      newId = result.id;
    }
  } catch (error) {
    // The post was deleted between the check and the INSERT.
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      throw new AppError(POST_NOT_FOUND, 404);
    }
    throw error;
  }

  const row = await Comment.findVisibleById(newId, userId);
  return toCommentItem(row, userId, post.authorId);
};

export const deleteComment = async (userId, postId, commentId) => {
  const post = await requireVisiblePost(postId, userId); // 404
  // 404 also hides comments the caller may not see or from another post.
  const row = await Comment.findVisibleById(commentId, userId);
  if (!row || row.post_id !== postId) {
    throw new AppError(COMMENT_NOT_FOUND, 404);
  }
  if (row.user_id !== userId && post.authorId !== userId) {
    throw new AppError(NOT_ALLOWED, 403);
  }
  await Comment.remove(commentId);
  return { id: commentId, deleted: true };
};
