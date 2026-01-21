#!/usr/bin/env bun
// Dokploy MCP Server - Effect-based Model Context Protocol Server for Dokploy
// https://dokploy.com - The open source alternative to Netlify, Vercel, Heroku

import { Effect, pipe } from "effect";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

// Import all tool registrations
import { registerProjectTools } from "./tools/project.ts";
import { registerApplicationTools } from "./tools/application.ts";
import { registerAllDatabaseTools } from "./tools/database.ts";
import { registerDomainTools } from "./tools/domain.ts";
import { registerComposeTools } from "./tools/compose.ts";
import { registerAdminTools } from "./tools/admin.ts";
import {
  registerDeploymentTools,
  registerCertificateTools,
  registerBackupTools,
  registerRegistryTools,
  registerSshKeyTools,
  registerNotificationTools,
  registerGitProviderTools,
} from "./tools/misc.ts";

// ============================================================================
// Server Setup
// ============================================================================

const createServer = Effect.sync(() => {
  const server = new McpServer({
    name: "dokploy-mcp",
    version: "1.0.0",
    description: "Complete Effect-based MCP server for Dokploy",
  });

  // Register all tools
  registerProjectTools(server);
  registerApplicationTools(server);
  registerAllDatabaseTools(server);
  registerDomainTools(server);
  registerComposeTools(server);
  registerDeploymentTools(server);
  registerCertificateTools(server);
  registerAdminTools(server);
  registerBackupTools(server);
  registerRegistryTools(server);
  registerSshKeyTools(server);
  registerNotificationTools(server);
  registerGitProviderTools(server);

  return server;
});

const startServer = (server: McpServer) =>
  Effect.tryPromise({
    try: async () => {
      const transport = new StdioServerTransport();
      await server.connect(transport);
      console.error("Dokploy MCP Server started successfully (Effect-based)");
      console.error(`DOKPLOY_URL: ${process.env.DOKPLOY_URL || "not set"}`);
    },
    catch: (error) => new Error(`Failed to start server: ${error}`),
  });

// ============================================================================
// Main Program
// ============================================================================

const program = pipe(
  createServer,
  Effect.flatMap(startServer),
  Effect.catchAll((error) =>
    Effect.sync(() => {
      console.error("Fatal error:", error);
      process.exit(1);
    })
  )
);

// Run the program
Effect.runPromise(program);
