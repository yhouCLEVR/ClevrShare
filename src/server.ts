import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";
import { createServerEntry } from "@tanstack/react-start/server-entry";
import { handler } from "./lib/auth-server";

const startFetch = createStartHandler(defaultStreamHandler);

export default createServerEntry({
  async fetch(request: Request) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/auth")) {
      return handler(request);
    }
    return startFetch(request);
  },
});
