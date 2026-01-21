// Docker Compose Management Tools - Pure Effect
import { Effect, Schema, JSONSchema } from "effect";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { DokployClientService, runDokployEffect } from "../client.ts";

// ============================================================================
// Schemas
// ============================================================================

const ComposeIdSchema = Schema.Struct({
  composeId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The compose ID" })
  ),
});

const ComposeType = Schema.Literal("docker-compose", "stack");
const SourceType = Schema.Literal("raw", "github", "gitlab", "bitbucket", "gitea", "git");

const CreateCompose = Schema.Struct({
  name: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "Compose name" })
  ),
  environmentId: Schema.String.pipe(
    Schema.annotations({ description: "Environment ID" })
  ),
  appName: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Custom app name" })
  ),
  description: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Description" })
  ),
  composeType: Schema.optional(ComposeType).pipe(
    Schema.annotations({ description: "Compose type" })
  ),
  serverId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Server ID" })
  ),
});

const UpdateCompose = Schema.Struct({
  composeId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The compose ID" })
  ),
  name: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Compose name" })
  ),
  description: Schema.optional(Schema.NullOr(Schema.String)).pipe(
    Schema.annotations({ description: "Description" })
  ),
  composeFile: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Docker Compose file content" })
  ),
  env: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Environment variables" })
  ),
  sourceType: Schema.optional(SourceType).pipe(
    Schema.annotations({ description: "Source type" })
  ),
  composeType: Schema.optional(ComposeType).pipe(
    Schema.annotations({ description: "Compose type" })
  ),
});

const SaveEnvironment = Schema.Struct({
  composeId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The compose ID" })
  ),
  env: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Environment variables" })
  ),
});

const SaveComposeFile = Schema.Struct({
  composeId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The compose ID" })
  ),
  composeFile: Schema.String.pipe(
    Schema.annotations({ description: "Docker Compose file content" })
  ),
});

const MoveCompose = Schema.Struct({
  composeId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The compose ID" })
  ),
  targetEnvironmentId: Schema.String.pipe(
    Schema.annotations({ description: "Target environment ID" })
  ),
});

const SaveGithubProvider = Schema.Struct({
  composeId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The compose ID" })
  ),
  owner: Schema.String.pipe(
    Schema.annotations({ description: "GitHub owner" })
  ),
  githubId: Schema.String.pipe(
    Schema.annotations({ description: "GitHub installation ID" })
  ),
  repository: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Repository name" })
  ),
  branch: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Branch name" })
  ),
  composePath: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Path to compose file" })
  ),
});

const SaveGitlabProvider = Schema.Struct({
  composeId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The compose ID" })
  ),
  gitlabId: Schema.String.pipe(
    Schema.annotations({ description: "GitLab ID" })
  ),
  gitlabProjectId: Schema.Number.pipe(
    Schema.annotations({ description: "GitLab project ID" })
  ),
  gitlabPathNamespace: Schema.String.pipe(
    Schema.annotations({ description: "GitLab namespace path" })
  ),
  gitlabRepository: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Repository name" })
  ),
  gitlabBranch: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Branch name" })
  ),
  composePath: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Path to compose file" })
  ),
});

const SaveBitbucketProvider = Schema.Struct({
  composeId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The compose ID" })
  ),
  bitbucketId: Schema.String.pipe(
    Schema.annotations({ description: "Bitbucket ID" })
  ),
  bitbucketRepository: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Repository name" })
  ),
  bitbucketBranch: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Branch name" })
  ),
  bitbucketOwner: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Bitbucket owner" })
  ),
  composePath: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Path to compose file" })
  ),
});

const SaveGiteaProvider = Schema.Struct({
  composeId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The compose ID" })
  ),
  giteaId: Schema.String.pipe(
    Schema.annotations({ description: "Gitea ID" })
  ),
  giteaRepository: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Repository name" })
  ),
  giteaBranch: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Branch name" })
  ),
  giteaOwner: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Gitea owner" })
  ),
  composePath: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Path to compose file" })
  ),
});

const SaveGitProvider = Schema.Struct({
  composeId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The compose ID" })
  ),
  customGitUrl: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Git URL" })
  ),
  customGitBranch: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Branch name" })
  ),
  customGitSSHKeyId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "SSH key ID" })
  ),
  composePath: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Path to compose file" })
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

const makeEffect = (endpoint: string, idField?: string) => ({
  get: (id: string) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.get(endpoint, idField ? { [idField]: id } : {});
    }),
  post: (params: Record<string, unknown>) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.post(endpoint, params);
    }),
  postId: (id: string) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.post(endpoint, idField ? { [idField]: id } : {});
    }),
});

const compose = {
  one: makeEffect("compose.one", "composeId"),
  create: makeEffect("compose.create"),
  update: makeEffect("compose.update"),
  delete: makeEffect("compose.delete", "composeId"),
  deploy: makeEffect("compose.deploy", "composeId"),
  redeploy: makeEffect("compose.redeploy", "composeId"),
  start: makeEffect("compose.start", "composeId"),
  stop: makeEffect("compose.stop", "composeId"),
  saveEnvironment: makeEffect("compose.saveEnvironment"),
  saveComposeFile: makeEffect("compose.saveComposeFile"),
  loadServices: makeEffect("compose.loadServices", "composeId"),
  cleanQueues: makeEffect("compose.cleanQueues", "composeId"),
  move: makeEffect("compose.move"),
  refreshToken: makeEffect("compose.refreshToken", "composeId"),
  saveGithubProvider: makeEffect("compose.saveGithubProvider"),
  saveGitlabProvider: makeEffect("compose.saveGitlabProvider"),
  saveBitbucketProvider: makeEffect("compose.saveBitbucketProvider"),
  saveGiteaProvider: makeEffect("compose.saveGiteaProvider"),
  saveGitProvider: makeEffect("compose.saveGitProvider"),
};

// ============================================================================
// MCP Tool Registration
// ============================================================================

export function registerComposeTools(server: McpServer) {
  server.tool(
    "compose-one",
    "Get details of a compose service",
    props(ComposeIdSchema),
    ({ composeId }) => runDokployEffect(compose.one.get(composeId as string))
  );

  server.tool(
    "compose-create",
    "Create a new Docker Compose service",
    props(CreateCompose),
    (params) => runDokployEffect(compose.create.post(params))
  );

  server.tool(
    "compose-update",
    "Update compose configuration",
    props(UpdateCompose),
    (params) => runDokployEffect(compose.update.post(params))
  );

  server.tool(
    "compose-delete",
    "Delete a compose service (destructive)",
    props(ComposeIdSchema),
    ({ composeId }) => runDokployEffect(compose.delete.postId(composeId as string))
  );

  server.tool(
    "compose-deploy",
    "Deploy a compose service",
    props(ComposeIdSchema),
    ({ composeId }) => runDokployEffect(compose.deploy.postId(composeId as string))
  );

  server.tool(
    "compose-redeploy",
    "Redeploy a compose service",
    props(ComposeIdSchema),
    ({ composeId }) => runDokployEffect(compose.redeploy.postId(composeId as string))
  );

  server.tool(
    "compose-start",
    "Start a compose service",
    props(ComposeIdSchema),
    ({ composeId }) => runDokployEffect(compose.start.postId(composeId as string))
  );

  server.tool(
    "compose-stop",
    "Stop a compose service",
    props(ComposeIdSchema),
    ({ composeId }) => runDokployEffect(compose.stop.postId(composeId as string))
  );

  server.tool(
    "compose-save-environment",
    "Save environment variables for compose",
    props(SaveEnvironment),
    (params) => runDokployEffect(compose.saveEnvironment.post(params))
  );

  server.tool(
    "compose-save-file",
    "Save docker-compose.yml content",
    props(SaveComposeFile),
    (params) => runDokployEffect(compose.saveComposeFile.post(params))
  );

  server.tool(
    "compose-load-services",
    "Load services from compose file",
    props(ComposeIdSchema),
    ({ composeId }) => runDokployEffect(compose.loadServices.postId(composeId as string))
  );

  server.tool(
    "compose-clean-queues",
    "Clear deployment queues for compose",
    props(ComposeIdSchema),
    ({ composeId }) => runDokployEffect(compose.cleanQueues.postId(composeId as string))
  );

  server.tool(
    "compose-move",
    "Move compose to a different environment",
    props(MoveCompose),
    (params) => runDokployEffect(compose.move.post(params))
  );

  server.tool(
    "compose-refresh-token",
    "Refresh compose authentication token",
    props(ComposeIdSchema),
    ({ composeId }) => runDokployEffect(compose.refreshToken.postId(composeId as string))
  );

  server.tool(
    "compose-save-github-provider",
    "Configure GitHub for compose",
    props(SaveGithubProvider),
    (params) => runDokployEffect(compose.saveGithubProvider.post(params))
  );

  server.tool(
    "compose-save-gitlab-provider",
    "Configure GitLab for compose",
    props(SaveGitlabProvider),
    (params) => runDokployEffect(compose.saveGitlabProvider.post(params))
  );

  server.tool(
    "compose-save-bitbucket-provider",
    "Configure Bitbucket for compose",
    props(SaveBitbucketProvider),
    (params) => runDokployEffect(compose.saveBitbucketProvider.post(params))
  );

  server.tool(
    "compose-save-gitea-provider",
    "Configure Gitea for compose",
    props(SaveGiteaProvider),
    (params) => runDokployEffect(compose.saveGiteaProvider.post(params))
  );

  server.tool(
    "compose-save-git-provider",
    "Configure custom Git for compose",
    props(SaveGitProvider),
    (params) => runDokployEffect(compose.saveGitProvider.post(params))
  );
}
