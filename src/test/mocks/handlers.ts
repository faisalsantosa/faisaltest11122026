import { type HttpHandler } from "msw";

/**
 * Default MSW request handlers shared by every test.
 * Individual tests can override them with `server.use(...)`.
 */
export const handlers: HttpHandler[] = [];
