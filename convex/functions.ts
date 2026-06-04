import { customQuery, customMutation } from "convex-helpers/server/customFunctions";
// eslint-disable-next-line no-restricted-imports
import { query, mutation } from "./_generated/server";
import { getCurrentUser } from "./authHelpers";

export const userQuery = customQuery(query, {
  args: {},
  input: async (ctx) => {
    const user = await getCurrentUser(ctx);
    return { ctx: { user }, args: {} };
  },
});

export const userMutation = customMutation(mutation, {
  args: {},
  input: async (ctx) => {
    const user = await getCurrentUser(ctx);
    return { ctx: { user }, args: {} };
  },
});

export const adminQuery = customQuery(query, {
  args: {},
  input: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!(user.roles ?? []).includes("admin")) {
      throw new Error("Admin access required");
    }
    return { ctx: { user }, args: {} };
  },
});

export const adminMutation = customMutation(mutation, {
  args: {},
  input: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!(user.roles ?? []).includes("admin")) {
      throw new Error("Admin access required");
    }
    return { ctx: { user }, args: {} };
  },
});
