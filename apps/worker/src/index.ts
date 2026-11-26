import { app } from "../../../server/app.mjs";

export default {
  fetch(request, env, context) {
    const url = new URL(request.url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return app.fetch(request, env, context);
    }
    return env.ASSETS.fetch(request);
  },
};
