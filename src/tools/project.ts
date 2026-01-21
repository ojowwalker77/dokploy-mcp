// Project Management Tools - Pure Effect
import { Effect } from "effect";
import { Schema, JSONSchema } from "effect";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { DokployClientService, runDokployEffect } from "../client.ts";

// ============================================================================
// Schemas
// ============================================================================

const ProjectId = Schema.Struct({
  projectId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The project ID" })
  ),
});

const CreateProject = Schema.Struct({
  name: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "Project name" })
  ),
  description: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Project description" })
  ),
  env: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Environment variables" })
  ),
});

const UpdateProject = Schema.Struct({
  projectId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The project ID" })
  ),
  name: Schema.optional(Schema.String.pipe(Schema.minLength(1))).pipe(
    Schema.annotations({ description: "New project name" })
  ),
  description: Schema.optional(Schema.NullOr(Schema.String)).pipe(
    Schema.annotations({ description: "New description" })
  ),
  env: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Environment variables" })
  ),
});

const DuplicateProject = Schema.Struct({
  sourceEnvironmentId: Schema.String.pipe(
    Schema.annotations({ description: "Source environment ID to duplicate" })
  ),
  name: Schema.String.pipe(
    Schema.annotations({ description: "Name for the duplicated project" })
  ),
  description: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Description for new project" })
  ),
  includeServices: Schema.optional(Schema.Boolean).pipe(
    Schema.annotations({ description: "Include services in duplication", default: true })
  ),
  duplicateInSameProject: Schema.optional(Schema.Boolean).pipe(
    Schema.annotations({ description: "Duplicate within same project", default: false })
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

export const listProjects = Effect.gen(function* () {
  const client = yield* DokployClientService;
  return yield* client.get("project.all");
});

export const getProject = (projectId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.get("project.one", { projectId });
  });

export const createProject = (params: typeof CreateProject.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("project.create", params);
  });

export const updateProject = (params: typeof UpdateProject.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("project.update", params);
  });

export const duplicateProject = (params: typeof DuplicateProject.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("project.duplicate", params);
  });

export const removeProject = (projectId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("project.remove", { projectId });
  });

// ============================================================================
// MCP Tool Registration
// ============================================================================

export function registerProjectTools(server: McpServer) {
  server.tool(
    "project-all",
    "List all projects in Dokploy",
    {},
    () => runDokployEffect(listProjects)
  );

  server.tool(
    "project-one",
    "Get a specific project by ID",
    props(ProjectId),
    ({ projectId }) => runDokployEffect(getProject(projectId as string))
  );

  server.tool(
    "project-create",
    "Create a new project",
    props(CreateProject),
    (params) => runDokployEffect(createProject(params as typeof CreateProject.Type))
  );

  server.tool(
    "project-update",
    "Update an existing project",
    props(UpdateProject),
    (params) => runDokployEffect(updateProject(params as typeof UpdateProject.Type))
  );

  server.tool(
    "project-duplicate",
    "Duplicate an existing project with optional service selection",
    props(DuplicateProject),
    (params) => runDokployEffect(duplicateProject(params as typeof DuplicateProject.Type))
  );

  server.tool(
    "project-remove",
    "Delete a project (destructive operation)",
    props(ProjectId),
    ({ projectId }) => runDokployEffect(removeProject(projectId as string))
  );
}
