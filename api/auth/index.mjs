import { Hono } from "hono";

import { loginRoute } from "./login/index.mjs";
import { registerRoute } from "./register/index.mjs";
import { logoutRoute } from "./logout/index.mjs";
import { sessionRoute } from "./session/index.mjs";
import { googleLoginStartRoute } from "./google/login/start/index.mjs";
import { googleRegisterStartRoute } from "./google/register/start/index.mjs";
import { googleCallbackRoute } from "./google/callback/index.mjs";

export const authRoutes = new Hono();

authRoutes.route("/login", loginRoute);
authRoutes.route("/register", registerRoute);
authRoutes.route("/logout", logoutRoute);
authRoutes.route("/session", sessionRoute);
authRoutes.route("/google/login", googleLoginStartRoute);
authRoutes.route("/google/register", googleRegisterStartRoute);
authRoutes.route("/google/callback", googleCallbackRoute);

export default authRoutes;

