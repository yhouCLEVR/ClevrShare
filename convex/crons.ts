import { cronJobs } from "convex/server";
import { api } from "./_generated/api";

const crons = cronJobs();

// Reset stale streaks daily at midnight UTC
crons.daily(
  "reset stale streaks",
  { hourUTC: 0, minuteUTC: 0 },
  api.gamification.resetStaleStreaks,
);

// Publish articles that have reached their scheduled time
crons.hourly(
  "publish scheduled articles",
  { minuteUTC: 0 },
  api.scheduling.publishScheduledArticles,
);

// Deprecate articles that have passed their expiry date
crons.daily(
  "check expired articles",
  { hourUTC: 1, minuteUTC: 0 },
  api.scheduling.checkExpiredArticles,
);

export default crons;
