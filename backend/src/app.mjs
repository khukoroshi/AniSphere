import express from "express";
import cookieParser from "cookie-parser";
import env from "./config/env.mjs";
import corsMiddleware from "./config/cors.mjs";
import { createRateLimiters } from "./config/rateLimit.mjs";
import errorHandler from "./middlewares/error.middleware.mjs";
import AppError from "./utils/appError.mjs";
import { authRoutes } from "./modules/auth/index.mjs";
import { createWatchlistRoutes } from "./modules/watchlist/index.mjs";
import { catalogRoutes } from "./modules/anime/index.mjs";
import { createUsersRoutes } from "./modules/users/index.mjs";
import { createFavoritesRoutes } from "./modules/favorites/index.mjs";
import { createCommentsRoutes } from "./modules/comments/index.mjs";
import { createPostsRoutes } from "./modules/posts/index.mjs";

export const createApp = ({
  rateLimit = env.rateLimit,
  trustProxy = env.trustProxy,
} = {}) => {
  const app = express();
  if (trustProxy !== undefined) app.set("trust proxy", trustProxy);

  const limiters = createRateLimiters(rateLimit);

  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use(corsMiddleware);
  // Before the global limiter: the host pings this often. No auth, no DB.
  app.use("/api/health", (req, res, next) => {
    console.log("[ip-check]", {
      ip: req.ip,
      xff: req.headers["x-forwarded-for"],
    });
    next();
  });
  app.get("/api/health", (req, res) => res.json({ status: "ok" }));
  app.use("/api", limiters.global);
  app.use(cookieParser());
  app.use(express.json());

  // Route-specific limiters run before validation and bcrypt.
  // Without a final handler, they simply call next() to the routers below.
  app.post("/api/auth/login", limiters.loginEmail, limiters.loginIp);
  app.post("/api/auth/register", limiters.register);
  app.use("/api/catalog", limiters.catalog);

  app.use("/api/auth", authRoutes);
  app.use("/api/anime", createWatchlistRoutes(limiters));
  app.use("/api/users", createUsersRoutes(limiters));
  app.use("/api/favorites", createFavoritesRoutes(limiters));
  app.use("/api/catalog", catalogRoutes);
  // Comments routes first: /api/posts/:id/comments. Other paths fall through.
  app.use("/api/posts", createCommentsRoutes(limiters));
  app.use("/api/posts", createPostsRoutes(limiters));

  // Endpoint utama
  app.get("/", (req, res) => {
    res.send("Hello World! The AniWatchlist Express server is running.");
  });

  // handler 404
  app.use((req, res, next) => {
    next(new AppError(`Route ${req.originalUrl} not found`, 404));
  });

  // global handler error
  app.use(errorHandler);

  return app;
};

export default createApp();
