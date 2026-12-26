import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

import type { auth } from "@/lib/auth";

/**
 * The auth API always lives on the same origin as the page that calls it.
 * Resolving it from `window.location` keeps registration and sign in working
 * on every host (local dev, the preview URL, production) instead of relying on
 * a hardcoded port that may not be the one the app is served from.
 */
const baseURL = typeof window === "undefined" ? undefined : window.location.origin;

export const authClient = createAuthClient({
  baseURL,
  plugins: [inferAdditionalFields<typeof auth>()],
});
