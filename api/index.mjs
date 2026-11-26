import { handle } from "hono/vercel";
import { app } from "../server/app.mjs";

// Vercel adapter: the same Hono app is also usable from the local Node server
// and the prepared Cloudflare Worker entry point.
export default handle(app);
