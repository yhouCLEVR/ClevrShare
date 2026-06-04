/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as analytics from "../analytics.js";
import type * as articleActions from "../articleActions.js";
import type * as articles from "../articles.js";
import type * as assignments from "../assignments.js";
import type * as auth from "../auth.js";
import type * as authHelpers from "../authHelpers.js";
import type * as bookmarks from "../bookmarks.js";
import type * as collections from "../collections.js";
import type * as crons from "../crons.js";
import type * as demoSeed from "../demoSeed.js";
import type * as domains from "../domains.js";
import type * as feed from "../feed.js";
import type * as feedback from "../feedback.js";
import type * as fileActions from "../fileActions.js";
import type * as files from "../files.js";
import type * as gamification from "../gamification.js";
import type * as http from "../http.js";
import type * as interactions from "../interactions.js";
import type * as jobFunctions from "../jobFunctions.js";
import type * as learningPathProgress from "../learningPathProgress.js";
import type * as learningPaths from "../learningPaths.js";
import type * as newsletters from "../newsletters.js";
import type * as notifications from "../notifications.js";
import type * as resourceTasks from "../resourceTasks.js";
import type * as scheduling from "../scheduling.js";
import type * as seed from "../seed.js";
import type * as seedArticles from "../seedArticles.js";
import type * as seedData from "../seedData.js";
import type * as seedNewFeatures from "../seedNewFeatures.js";
import type * as sharing from "../sharing.js";
import type * as submissions from "../submissions.js";
import type * as subscriptions from "../subscriptions.js";
import type * as tags from "../tags.js";
import type * as teams from "../teams.js";
import type * as users from "../users.js";
import type * as util from "../util.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  analytics: typeof analytics;
  articleActions: typeof articleActions;
  articles: typeof articles;
  assignments: typeof assignments;
  auth: typeof auth;
  authHelpers: typeof authHelpers;
  bookmarks: typeof bookmarks;
  collections: typeof collections;
  crons: typeof crons;
  demoSeed: typeof demoSeed;
  domains: typeof domains;
  feed: typeof feed;
  feedback: typeof feedback;
  fileActions: typeof fileActions;
  files: typeof files;
  gamification: typeof gamification;
  http: typeof http;
  interactions: typeof interactions;
  jobFunctions: typeof jobFunctions;
  learningPathProgress: typeof learningPathProgress;
  learningPaths: typeof learningPaths;
  newsletters: typeof newsletters;
  notifications: typeof notifications;
  resourceTasks: typeof resourceTasks;
  scheduling: typeof scheduling;
  seed: typeof seed;
  seedArticles: typeof seedArticles;
  seedData: typeof seedData;
  seedNewFeatures: typeof seedNewFeatures;
  sharing: typeof sharing;
  submissions: typeof submissions;
  subscriptions: typeof subscriptions;
  tags: typeof tags;
  teams: typeof teams;
  users: typeof users;
  util: typeof util;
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
