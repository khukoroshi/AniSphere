import { Router } from "express";
import { protect, optionalAuth } from "../../middlewares/auth.middleware.mjs";
import { validate } from "../../middlewares/validate.middleware.mjs";
import {
  createPostSchema,
  postIdParamSchema,
  listPostsQuerySchema,
} from "./posts.validator.mjs";
import {
  listPostsHandler,
  listFollowingPostsHandler,
  createPostHandler,
  deletePostHandler,
  likePostHandler,
  unlikePostHandler,
} from "./posts.controller.mjs";

// Factory because the per-user limiters are injected from app.mjs.
export const createPostsRoutes = (limiters) => {
  const router = Router();

  router.get(
    "/",
    optionalAuth,
    validate(listPostsQuerySchema, "query"),
    listPostsHandler,
  );

  router.get(
    "/following",
    protect,
    validate(listPostsQuerySchema, "query"),
    listFollowingPostsHandler,
  );

  router.post(
    "/",
    protect,
    limiters.createPost,
    validate(createPostSchema),
    createPostHandler,
  );

  router.delete(
    "/:id",
    protect,
    validate(postIdParamSchema, "params"),
    deletePostHandler,
  );

  // POST and DELETE like share ONE limiter instance, so they count together.
  router.post(
    "/:id/like",
    protect,
    limiters.postLike,
    validate(postIdParamSchema, "params"),
    likePostHandler,
  );

  router.delete(
    "/:id/like",
    protect,
    limiters.postLike,
    validate(postIdParamSchema, "params"),
    unlikePostHandler,
  );

  return router;
};
