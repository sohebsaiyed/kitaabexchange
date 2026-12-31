import { api as realApi } from "./real.js";
import { demoApi } from "../demo/api.js";

const demoMode = import.meta.env.VITE_DEMO_MODE === "true";

/**
 * One switch between the real Express API and the browser demo backend.
 * The demo build replaces every network call with the seeded localStorage
 * implementation, so the rest of the app never knows the difference.
 */
export const api = demoMode ? demoApi : realApi;
export const isDemo = demoMode;
export default api;
