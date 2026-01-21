// Admin and Server Management Tools - Pure Effect
import { Effect, Schema, JSONSchema } from "effect";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { DokployClientService, runDokployEffect } from "../client.ts";

// ============================================================================
// Schemas
// ============================================================================

const ServerIdSchema = Schema.Struct({
  serverId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The server ID" })
  ),
});

const OptionalServerIdSchema = Schema.Struct({
  serverId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Server ID" })
  ),
});

const CreateServer = Schema.Struct({
  name: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "Server name" })
  ),
  description: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Server description" })
  ),
  ipAddress: Schema.String.pipe(
    Schema.annotations({ description: "Server IP address" })
  ),
  port: Schema.optional(Schema.Number).pipe(
    Schema.annotations({ description: "SSH port" })
  ),
  username: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "SSH username" })
  ),
  sshKeyId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "SSH key ID" })
  ),
});

const UpdateServer = Schema.Struct({
  serverId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The server ID" })
  ),
  name: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Server name" })
  ),
  description: Schema.optional(Schema.NullOr(Schema.String)).pipe(
    Schema.annotations({ description: "Description" })
  ),
  ipAddress: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "IP address" })
  ),
  port: Schema.optional(Schema.Number).pipe(
    Schema.annotations({ description: "SSH port" })
  ),
  username: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "SSH username" })
  ),
  sshKeyId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "SSH key ID" })
  ),
});

// Helper to get JSON Schema properties
const props = <A, I>(schema: Schema.Schema<A, I>) => {
  const js = JSONSchema.make(schema);
  return (js as { properties?: Record<string, unknown> }).properties ?? {};
};

// ============================================================================
// Effects
// ============================================================================

const api = {
  get: (endpoint: string, params?: Record<string, string>) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.get(endpoint, params);
    }),
  post: (endpoint: string, params?: Record<string, unknown>) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.post(endpoint, params ?? {});
    }),
};

// ============================================================================
// MCP Tool Registration
// ============================================================================

export function registerAdminTools(server: McpServer) {
  server.tool(
    "admin-info",
    "Get Dokploy admin/server information",
    {},
    () => runDokployEffect(api.get("admin.one"))
  );

  server.tool(
    "admin-clean-monitoring",
    "Clean up old monitoring data",
    {},
    () => runDokployEffect(api.post("admin.cleanMonitoring"))
  );

  server.tool(
    "admin-clean-docker",
    "Clean unused Docker resources",
    props(OptionalServerIdSchema),
    (params) => runDokployEffect(api.post("admin.cleanDockerPrune", params))
  );

  server.tool(
    "server-stats",
    "Get server statistics (CPU, memory, disk)",
    props(OptionalServerIdSchema),
    (params) => runDokployEffect(api.get("server.stats", params as Record<string, string>))
  );

  server.tool(
    "server-all",
    "List all servers in multi-server setup",
    {},
    () => runDokployEffect(api.get("server.all"))
  );

  server.tool(
    "server-one",
    "Get details of a specific server",
    props(ServerIdSchema),
    ({ serverId }) => runDokployEffect(api.get("server.one", { serverId: serverId as string }))
  );

  server.tool(
    "server-create",
    "Add a new server to multi-server setup",
    props(CreateServer),
    (params) => runDokployEffect(api.post("server.create", params))
  );

  server.tool(
    "server-update",
    "Update server configuration",
    props(UpdateServer),
    (params) => runDokployEffect(api.post("server.update", params))
  );

  server.tool(
    "server-remove",
    "Remove a server from multi-server setup",
    props(ServerIdSchema),
    ({ serverId }) => runDokployEffect(api.post("server.remove", { serverId }))
  );

  server.tool(
    "server-test-connection",
    "Test SSH connection to a server",
    props(ServerIdSchema),
    ({ serverId }) => runDokployEffect(api.post("server.testConnection", { serverId }))
  );

  server.tool(
    "server-setup",
    "Setup/provision a new server",
    props(ServerIdSchema),
    ({ serverId }) => runDokployEffect(api.post("server.setup", { serverId }))
  );
}
