import { Router } from "express";
import { protect, optionalAuth } from "../../middlewares/auth.middleware.mjs";
import { validate } from "../../middlewares/validate.middleware.mjs";
import {
  postParamSchema,
  commentParamSchema,
  createCommentSchema,
  listCommentsQuerySchema,
} from "./comments.validator.mjs";
import {
  listCommentsHandler,
  createCommentHandler,
  deleteCommentHandler,
} from "./comments.controller.mjs";

// Mounted at /api/posts in app.mjs (before the posts router).
export const createCommentsRoutes = (limiters) => {
  const router = Router();

  router.get(
    "/:id/comments",
    optionalAuth,
    validate(postParamSchema, "params"),
    validate(listCommentsQuerySchema, "query"),
    listCommentsHandler,
  );

  router.post(
    "/:id/comments",
    protect,
    limiters.createComment,
    validate(postParamSchema, "params"),
    validate(createCommentSchema),
    createCommentHandler,
  );

  router.delete(
    "/:id/comments/:commentId",
    protect,
    validate(commentParamSchema, "params"),
    deleteCommentHandler,
  );

  return router;
};
