import { z } from "zod";
import {
  bodyStrictOptions,
  queryStrictOptions,
} from "../../utils/validation.mjs";

const SEARCH_MESSAGE = "Search text must be at most 30 characters";
const PAGE_MESSAGE = "Page must be a whole number from 1 to 1000";
const USERS_LIMIT_MESSAGE = "Limit must be a whole number from 1 to 48";

// Strict: unknown or repeated parameters are 400, like the post lists.
// validate() does not overwrite req.query, so the service trims q again.
export const searchUsersQuerySchema = z.strictObject(
  {
    q: z
      .string({ error: "Search text is not valid" })
      .trim()
      .max(30, SEARCH_MESSAGE)
      .optional(),
    page: z
      .string({ error: PAGE_MESSAGE })
      .regex(/^\d{1,4}$/, PAGE_MESSAGE)
      .refine((v) => Number(v) >= 1 && Number(v) <= 1000, PAGE_MESSAGE)
      .optional(),
    limit: z
      .string({ error: USERS_LIMIT_MESSAGE })
      .regex(/^\d{1,3}$/, USERS_LIMIT_MESSAGE)
      .refine((v) => Number(v) >= 1 && Number(v) <= 48, USERS_LIMIT_MESSAGE)
      .optional(),
  },
  queryStrictOptions,
);

// Keys only (see DESIGN.md section 5). Color values live in the frontend CSS.
export const PROFILE_ACCENTS = [
  "default",
  "violet",
  "teal",
  "orange",
  "pink",
  "green",
];

export const usernameParamSchema = z.object({
  username: z
    .string({ error: "Username is required" })
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(50, "Username must be at most 50 characters"),
});

const LIMIT_MESSAGE = "Limit must be a whole number from 1 to 50";

// Not strict on purpose: unknown query parameters stay ignored, as before.
// A repeated ?limit=1&limit=2 arrives as an array and fails the string check.
export const userAnimeQuerySchema = z.object({
  limit: z
    .string({ error: LIMIT_MESSAGE })
    .regex(/^\d{1,3}$/, LIMIT_MESSAGE)
    .refine((v) => Number(v) >= 1 && Number(v) <= 50, LIMIT_MESSAGE)
    .optional(),
});

// Full update: all three fields must be sent. avatarUrl/bannerUrl are rejected
// by strict mode until uploads exist (Phase 3).
export const updateProfileSchema = z.strictObject(
  {
    // Hard ceiling only. The real limit (20) lives in users.service because
    // legacy names longer than 20 must stay valid when unchanged.
    displayName: z
      .string({ error: "Display name is required (text or null)" })
      .trim()
      .min(1, "Display name cannot be empty")
      .max(100, "Display name must be at most 100 characters")
      .nullable(),
    bio: z
      .string({ error: "Bio is required (text or null)" })
      .max(500, "Bio must be at most 500 characters")
      .nullable(),
    isPrivate: z.boolean({
      error: "Privacy setting is required (true or false)",
    }),
    // Optional: when absent, the stored value stays unchanged.
    accent: z
      .enum(PROFILE_ACCENTS, {
        error: `Accent must be one of: ${PROFILE_ACCENTS.join(", ")}`,
      })
      .optional(),
  },
  bodyStrictOptions,
);
