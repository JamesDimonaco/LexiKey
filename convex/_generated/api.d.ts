/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as authHelpers from "../authHelpers.js";
import type * as challenges from "../challenges.js";
import type * as inaudibleWords from "../inaudibleWords.js";
import type * as practiceSessions from "../practiceSessions.js";
import type * as streaks from "../streaks.js";
import type * as struggleWords from "../struggleWords.js";
import type * as teacherSignups from "../teacherSignups.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  authHelpers: typeof authHelpers;
  challenges: typeof challenges;
  inaudibleWords: typeof inaudibleWords;
  practiceSessions: typeof practiceSessions;
  streaks: typeof streaks;
  struggleWords: typeof struggleWords;
  teacherSignups: typeof teacherSignups;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
