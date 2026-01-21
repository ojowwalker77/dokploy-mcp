// Application Management Tools - Pure Effect
import { Effect, Schema, JSONSchema } from "effect";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { DokployClientService, runDokployEffect } from "../client.ts";

// ============================================================================
// Schemas
// ============================================================================

const ApplicationId = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
  ),
});

const CreateApplication = Schema.Struct({
  name: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "Application name" })
  ),
  environmentId: Schema.String.pipe(
    Schema.annotations({ description: "Environment ID" })
  ),
  appName: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Custom app name" })
  ),
  description: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Application description" })
  ),
  serverId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Server ID for multi-server setup" })
  ),
});

const UpdateApplication = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
  ),
  name: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Application name" })
  ),
  description: Schema.optional(Schema.NullOr(Schema.String)).pipe(
    Schema.annotations({ description: "Description" })
  ),
  memoryLimit: Schema.optional(Schema.Number).pipe(
    Schema.annotations({ description: "Memory limit in bytes" })
  ),
  memoryReservation: Schema.optional(Schema.Number).pipe(
    Schema.annotations({ description: "Memory reservation" })
  ),
  cpuLimit: Schema.optional(Schema.Number).pipe(
    Schema.annotations({ description: "CPU limit" })
  ),
  cpuReservation: Schema.optional(Schema.Number).pipe(
    Schema.annotations({ description: "CPU reservation" })
  ),
  replicas: Schema.optional(Schema.Number).pipe(
    Schema.annotations({ description: "Number of replicas" })
  ),
  healthCheckPath: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Health check path" })
  ),
  restartPolicy: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Restart policy" })
  ),
  command: Schema.optional(Schema.NullOr(Schema.String)).pipe(
    Schema.annotations({ description: "Custom command" })
  ),
  sourceType: Schema.optional(
    Schema.Literal("github", "gitlab", "bitbucket", "gitea", "git", "docker")
  ).pipe(Schema.annotations({ description: "Source type" })),
});

const DeployApplication = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
  ),
  title: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Deployment title" })
  ),
  description: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Deployment description" })
  ),
});

const ReloadApplication = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
  ),
  appName: Schema.String.pipe(
    Schema.annotations({ description: "The app name" })
  ),
});

const MoveApplication = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
  ),
  targetEnvironmentId: Schema.String.pipe(
    Schema.annotations({ description: "Target environment ID" })
  ),
});

const SaveBuildType = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
  ),
  buildType: Schema.Literal(
    "dockerfile", "heroku_buildpacks", "paketo_buildpacks", "nixpacks", "static", "railpack"
  ).pipe(Schema.annotations({ description: "Build type" })),
  dockerContextPath: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Docker context path" })
  ),
  dockerBuildStage: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Docker build stage" })
  ),
  dockerfile: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Dockerfile path" })
  ),
  herokuVersion: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Heroku buildpack version" })
  ),
  publishDirectory: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Publish directory for static" })
  ),
  isStaticSpa: Schema.optional(Schema.Boolean).pipe(
    Schema.annotations({ description: "Is single page app" })
  ),
});

const SaveEnvironment = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
  ),
  createEnvFile: Schema.Boolean.pipe(
    Schema.annotations({ description: "Create .env file" })
  ),
  env: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Environment variables" })
  ),
  buildArgs: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Build arguments" })
  ),
  buildSecrets: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Build secrets" })
  ),
});

const SaveGithubProvider = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
  ),
  owner: Schema.String.pipe(
    Schema.annotations({ description: "GitHub owner/organization" })
  ),
  githubId: Schema.String.pipe(
    Schema.annotations({ description: "GitHub installation ID" })
  ),
  enableSubmodules: Schema.Boolean.pipe(
    Schema.annotations({ description: "Enable git submodules" })
  ),
  repository: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Repository name" })
  ),
  branch: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Branch name" })
  ),
  buildPath: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Build path" })
  ),
});

const SaveGitlabProvider = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
  ),
  gitlabId: Schema.String.pipe(
    Schema.annotations({ description: "GitLab project ID" })
  ),
  gitlabPathNamespace: Schema.String.pipe(
    Schema.annotations({ description: "GitLab namespace path" })
  ),
  gitlabProjectId: Schema.Number.pipe(
    Schema.annotations({ description: "GitLab project numeric ID" })
  ),
  gitlabRepository: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Repository name" })
  ),
  gitlabBranch: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Branch name" })
  ),
  enableSubmodules: Schema.Boolean.pipe(
    Schema.annotations({ description: "Enable git submodules" })
  ),
});

const SaveBitbucketProvider = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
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
  enableSubmodules: Schema.Boolean.pipe(
    Schema.annotations({ description: "Enable git submodules" })
  ),
});

const SaveGiteaProvider = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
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
  enableSubmodules: Schema.Boolean.pipe(
    Schema.annotations({ description: "Enable git submodules" })
  ),
});

const SaveGitProvider = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
  ),
  enableSubmodules: Schema.Boolean.pipe(
    Schema.annotations({ description: "Enable git submodules" })
  ),
  customGitUrl: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Custom Git URL" })
  ),
  customGitBranch: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Branch name" })
  ),
  customGitBuildPath: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Build path" })
  ),
  customGitSSHKeyId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "SSH key ID" })
  ),
});

const SaveDockerProvider = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
  ),
  dockerImage: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Docker image" })
  ),
  username: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Registry username" })
  ),
  password: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Registry password" })
  ),
  registryUrl: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Registry URL" })
  ),
});

const AppName = Schema.Struct({
  appName: Schema.String.pipe(
    Schema.annotations({ description: "The app name" })
  ),
});

const UpdateTraefikConfig = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
  ),
  traefikConfig: Schema.String.pipe(
    Schema.annotations({ description: "Traefik configuration" })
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

export const getApplication = (applicationId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.get("application.one", { applicationId });
  });

export const createApplication = (params: typeof CreateApplication.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.create", params);
  });

export const updateApplication = (params: typeof UpdateApplication.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.update", params);
  });

export const deleteApplication = (applicationId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.delete", { applicationId });
  });

export const deployApplication = (params: typeof DeployApplication.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.deploy", params);
  });

export const redeployApplication = (params: typeof DeployApplication.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.redeploy", params);
  });

export const startApplication = (applicationId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.start", { applicationId });
  });

export const stopApplication = (applicationId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.stop", { applicationId });
  });

export const reloadApplication = (params: typeof ReloadApplication.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.reload", params);
  });

export const moveApplication = (params: typeof MoveApplication.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.move", params);
  });

export const cancelDeployment = (applicationId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.cancelDeployment", { applicationId });
  });

export const markRunning = (applicationId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.markRunning", { applicationId });
  });

export const saveBuildType = (params: typeof SaveBuildType.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.saveBuildType", params);
  });

export const saveEnvironment = (params: typeof SaveEnvironment.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.saveEnvironment", params);
  });

export const saveGithubProvider = (params: typeof SaveGithubProvider.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.saveGithubProvider", params);
  });

export const saveGitlabProvider = (params: typeof SaveGitlabProvider.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.saveGitlabProvider", params);
  });

export const saveBitbucketProvider = (params: typeof SaveBitbucketProvider.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.saveBitbucketProvider", params);
  });

export const saveGiteaProvider = (params: typeof SaveGiteaProvider.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.saveGiteaProvider", params);
  });

export const saveGitProvider = (params: typeof SaveGitProvider.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.saveGitProvider", params);
  });

export const saveDockerProvider = (params: typeof SaveDockerProvider.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.saveDockerProvider", params);
  });

export const disconnectGitProvider = (applicationId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.disconnectGitProvider", { applicationId });
  });

export const readMonitoring = (appName: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.get("application.readAppMonitoring", { appName });
  });

export const readTraefikConfig = (applicationId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.get("application.readTraefikConfig", { applicationId });
  });

export const updateTraefikConfig = (params: typeof UpdateTraefikConfig.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.updateTraefikConfig", params);
  });

export const refreshToken = (applicationId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.refreshToken", { applicationId });
  });

export const cleanQueues = (applicationId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.cleanQueues", { applicationId });
  });

export const killBuild = (applicationId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("application.killBuild", { applicationId });
  });

// ============================================================================
// MCP Tool Registration
// ============================================================================

export function registerApplicationTools(server: McpServer) {
  server.tool(
    "application-one",
    "Get details of a specific application",
    props(ApplicationId),
    ({ applicationId }) => runDokployEffect(getApplication(applicationId as string))
  );

  server.tool(
    "application-create",
    "Create a new application",
    props(CreateApplication),
    (params) => runDokployEffect(createApplication(params as typeof CreateApplication.Type))
  );

  server.tool(
    "application-update",
    "Update application configuration",
    props(UpdateApplication),
    (params) => runDokployEffect(updateApplication(params as typeof UpdateApplication.Type))
  );

  server.tool(
    "application-delete",
    "Delete an application (destructive)",
    props(ApplicationId),
    ({ applicationId }) => runDokployEffect(deleteApplication(applicationId as string))
  );

  server.tool(
    "application-deploy",
    "Deploy an application",
    props(DeployApplication),
    (params) => runDokployEffect(deployApplication(params as typeof DeployApplication.Type))
  );

  server.tool(
    "application-redeploy",
    "Redeploy an application",
    props(DeployApplication),
    (params) => runDokployEffect(redeployApplication(params as typeof DeployApplication.Type))
  );

  server.tool(
    "application-start",
    "Start a stopped application",
    props(ApplicationId),
    ({ applicationId }) => runDokployEffect(startApplication(applicationId as string))
  );

  server.tool(
    "application-stop",
    "Stop a running application",
    props(ApplicationId),
    ({ applicationId }) => runDokployEffect(stopApplication(applicationId as string))
  );

  server.tool(
    "application-reload",
    "Reload an application",
    props(ReloadApplication),
    (params) => runDokployEffect(reloadApplication(params as typeof ReloadApplication.Type))
  );

  server.tool(
    "application-move",
    "Move application to a different environment",
    props(MoveApplication),
    (params) => runDokployEffect(moveApplication(params as typeof MoveApplication.Type))
  );

  server.tool(
    "application-cancel-deployment",
    "Cancel an ongoing deployment",
    props(ApplicationId),
    ({ applicationId }) => runDokployEffect(cancelDeployment(applicationId as string))
  );

  server.tool(
    "application-mark-running",
    "Mark application as running",
    props(ApplicationId),
    ({ applicationId }) => runDokployEffect(markRunning(applicationId as string))
  );

  server.tool(
    "application-save-build-type",
    "Configure the build type for an application",
    props(SaveBuildType),
    (params) => runDokployEffect(saveBuildType(params as typeof SaveBuildType.Type))
  );

  server.tool(
    "application-save-environment",
    "Save environment variables for an application",
    props(SaveEnvironment),
    (params) => runDokployEffect(saveEnvironment(params as typeof SaveEnvironment.Type))
  );

  server.tool(
    "application-save-github-provider",
    "Configure GitHub integration",
    props(SaveGithubProvider),
    (params) => runDokployEffect(saveGithubProvider(params as typeof SaveGithubProvider.Type))
  );

  server.tool(
    "application-save-gitlab-provider",
    "Configure GitLab integration",
    props(SaveGitlabProvider),
    (params) => runDokployEffect(saveGitlabProvider(params as typeof SaveGitlabProvider.Type))
  );

  server.tool(
    "application-save-bitbucket-provider",
    "Configure Bitbucket integration",
    props(SaveBitbucketProvider),
    (params) => runDokployEffect(saveBitbucketProvider(params as typeof SaveBitbucketProvider.Type))
  );

  server.tool(
    "application-save-gitea-provider",
    "Configure Gitea integration",
    props(SaveGiteaProvider),
    (params) => runDokployEffect(saveGiteaProvider(params as typeof SaveGiteaProvider.Type))
  );

  server.tool(
    "application-save-git-provider",
    "Configure custom Git provider",
    props(SaveGitProvider),
    (params) => runDokployEffect(saveGitProvider(params as typeof SaveGitProvider.Type))
  );

  server.tool(
    "application-save-docker-provider",
    "Configure Docker registry source",
    props(SaveDockerProvider),
    (params) => runDokployEffect(saveDockerProvider(params as typeof SaveDockerProvider.Type))
  );

  server.tool(
    "application-disconnect-git-provider",
    "Remove Git provider configuration",
    props(ApplicationId),
    ({ applicationId }) => runDokployEffect(disconnectGitProvider(applicationId as string))
  );

  server.tool(
    "application-read-monitoring",
    "Get application monitoring data",
    props(AppName),
    ({ appName }) => runDokployEffect(readMonitoring(appName as string))
  );

  server.tool(
    "application-read-traefik-config",
    "Get Traefik routing configuration",
    props(ApplicationId),
    ({ applicationId }) => runDokployEffect(readTraefikConfig(applicationId as string))
  );

  server.tool(
    "application-update-traefik-config",
    "Update Traefik routing configuration",
    props(UpdateTraefikConfig),
    (params) => runDokployEffect(updateTraefikConfig(params as typeof UpdateTraefikConfig.Type))
  );

  server.tool(
    "application-refresh-token",
    "Refresh application authentication token",
    props(ApplicationId),
    ({ applicationId }) => runDokployEffect(refreshToken(applicationId as string))
  );

  server.tool(
    "application-clean-queues",
    "Clear deployment queues",
    props(ApplicationId),
    ({ applicationId }) => runDokployEffect(cleanQueues(applicationId as string))
  );

  server.tool(
    "application-kill-build",
    "Terminate an active build process",
    props(ApplicationId),
    ({ applicationId }) => runDokployEffect(killBuild(applicationId as string))
  );
}
