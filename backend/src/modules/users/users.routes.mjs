import { Router } from "express";
import { protect, optionalAuth } from "../../middlewares/auth.middleware.mjs";
import { validate } from "../../middlewares/validate.middleware.mjs"; // sesuaikan jenis ekspor
import {
  updateProfileSchema,
  usernameParamSchema,
  userAnimeQuerySchema,
} from "./users.validator.mjs";
import {
  getUserProfile,
  updateMyProfile,
  followUserHandler,
  unfollowUserHandler,
  getUserFavoritesHandler,
  getUserAnimeListHandler,
  getUserFavoriteCharactersHandler,
  getUserPostsHandler,
} from "./users.controller.mjs";
import { listPostsQuerySchema } from "../posts/index.mjs";

// Factory because the per-user limiter is injected from app.mjs.
export const createUsersRoutes = (limiters) => {
  const router = Router();

  router.put(
    "/profile",
    protect,
    limiters.profileUpdate,
    validate(updateProfileSchema),
    updateMyProfile,
  );

  router.get(
    "/:username",
    optionalAuth,
    validate(usernameParamSchema, "params"),
    getUserProfile,
  );

  // The three public list routes share ONE limiter instance (per IP).
  router.get(
    "/:username/favorites/anime",
    limiters.userLists,
    optionalAuth,
    validate(usernameParamSchema, "params"),
    getUserFavoritesHandler,
  );

  router.get(
    "/:username/favorites/characters",
    limiters.userLists,
    optionalAuth,
    validate(usernameParamSchema, "params"),
    getUserFavoriteCharactersHandler,
  );

  router.get(
    "/:username/anime",
    limiters.userLists,
    optionalAuth,
    validate(usernameParamSchema, "params"),
    validate(userAnimeQuerySchema, "query"),
    getUserAnimeListHandler,
  );

  // The public list routes share ONE limiter instance (per IP).
  router.get(
    "/:username/posts",
    limiters.userLists,
    optionalAuth,
    validate(usernameParamSchema, "params"),
    validate(listPostsQuerySchema, "query"),
    getUserPostsHandler,
  );

  // The three public list routes share ONE limiter instance (per IP).
  router.post(
    "/:username/follow",
    protect,
    limiters.follow,
    validate(usernameParamSchema, "params"),
    followUserHandler,
  );

  router.delete(
    "/:username/follow",
    protect,
    limiters.follow,
    validate(usernameParamSchema, "params"),
    unfollowUserHandler,
  );

  return router;
};
