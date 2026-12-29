import type { Server } from "node:http";

/** The API and the public MCP, for any site route: from a Request to a Response. */
export function createHandler(options?: { base?: string; perMinute?: number; client?: (request: Request) => string }): (request: Request) => Promise<Response>;
/** The same, on this computer only. */
export function serve(port?: number): Promise<Server>;
