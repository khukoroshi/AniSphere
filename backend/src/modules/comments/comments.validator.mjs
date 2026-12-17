import { z } from "zod";
import {
  bodyStrictOptions,
  queryStrictOptions,
} from "../../utils/validation.mjs";

export const MAX_COMMENT_LENGTH = 500;
const MAX_ID = 4294967295; // INT UNSIGNED

const POST_ID_MESSAGE = "Post ID must be a positive whole number";
const COMMENT_ID_MESSAGE = "Comment ID must be a positive whole number";
const PARENT_MESSAGE = `Parent comment ID must be a positive whole number up to ${MAX_ID}`;
const PAGE_MESSAGE = "Page must be a whole number from 1 to 1000";
const LIMIT_MESSAGE = "Limit must be a whole number from 1 to 50";

const idString = (message) =>
  z
    .string({ error: message })
    .regex(/^[1-9]\d*$/, message)
    .refine((value) => Number(value) <= MAX_ID, message);

// validate(..., "params") does not replace req.params, so controllers
// convert with Number() after this check.
export const postParamSchema = z.strictObject(
  { id: idString(POST_ID_MESSAGE) },
  bodyStrictOptions,
);

export const commentParamSchema = z.strictObject(
  { id: idString(POST_ID_MESSAGE), commentId: idString(COMMENT_ID_MESSAGE) },
  bodyStrictOptions,
);

// Plain text only. The frontend must render it as text.
export const createCommentSchema = z.strictObject(
  {
    content: z
      .string({ error: "Comment content is required" })
      .trim()
      .min(1, "Comment content cannot be empty")
      .max(
        MAX_COMMENT_LENGTH,
        `Comment content must be at most ${MAX_COMMENT_LENGTH} characters`,
      ),
    parentCommentId: z
      .number({ error: PARENT_MESSAGE })
      .int(PARENT_MESSAGE)
      .positive(PARENT_MESSAGE)
      .max(MAX_ID, PARENT_MESSAGE)
      .optional(),
  },
  bodyStrictOptions,
);

const intString = (message, min, max) =>
  z
    .string({ error: message })
    .regex(/^\d{1,4}$/, message)
    .refine((v) => Number(v) >= min && Number(v) <= max, message);

export const listCommentsQuerySchema = z.strictObject(
  {
    page: intString(PAGE_MESSAGE, 1, 1000).optional(),
    limit: intString(LIMIT_MESSAGE, 1, 50).optional(),
  },
  queryStrictOptions,
);
