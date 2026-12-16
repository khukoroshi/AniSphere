import { z } from "zod";
import {
  bodyStrictOptions,
  queryStrictOptions,
} from "../../utils/validation.mjs";

export const MAX_POST_LENGTH = 1000;
const MAX_ANIME_ID = 2147483647;
const MAX_POST_ID = 4294967295; // INT UNSIGNED

const ANIME_ID_MESSAGE = `Anime external ID must be a positive whole number up to ${MAX_ANIME_ID}`;
const POST_ID_MESSAGE = "Post ID must be a positive whole number";
const PAGE_MESSAGE = "Page must be a whole number from 1 to 1000";
const LIMIT_MESSAGE = "Limit must be a whole number from 1 to 50";

// Plain text only. The frontend must render it as text.
export const createPostSchema = z.strictObject(
  {
    content: z
      .string({ error: "Post content is required" })
      .trim()
      .min(1, "Post content cannot be empty")
      .max(
        MAX_POST_LENGTH,
        `Post content must be at most ${MAX_POST_LENGTH} characters`,
      ),
    animeExternalId: z
      .number({ error: ANIME_ID_MESSAGE })
      .int(ANIME_ID_MESSAGE)
      .positive(ANIME_ID_MESSAGE)
      .max(MAX_ANIME_ID, ANIME_ID_MESSAGE)
      .optional(),
  },
  bodyStrictOptions,
);

// validate(..., "params") does not replace req.params, so the controller
// converts the string with Number() after this check.
export const postIdParamSchema = z.strictObject(
  {
    id: z
      .string({ error: POST_ID_MESSAGE })
      .regex(/^[1-9]\d*$/, POST_ID_MESSAGE)
      .refine((value) => Number(value) <= MAX_POST_ID, POST_ID_MESSAGE),
  },
  bodyStrictOptions,
);

const intString = (message, min, max) =>
  z
    .string({ error: message })
    .regex(/^\d{1,4}$/, message)
    .refine((v) => Number(v) >= min && Number(v) <= max, message);

// Strict: unknown query parameters are rejected (400).
export const listPostsQuerySchema = z.strictObject(
  {
    page: intString(PAGE_MESSAGE, 1, 1000).optional(),
    limit: intString(LIMIT_MESSAGE, 1, 50).optional(),
  },
  queryStrictOptions,
);
