// Miscellaneous Tools - Pure Effect (deployment, certificate, backup, registry, sshkey, notification, git-provider)
import { Effect, Schema, JSONSchema } from "effect";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { DokployClientService, runDokployEffect } from "../client.ts";

// ============================================================================
// Schema Helpers
// ============================================================================

const props = <A, I>(schema: Schema.Schema<A, I>) => {
  const js = JSONSchema.make(schema);
  return (js as { properties?: Record<string, unknown> }).properties ?? {};
};

// ============================================================================
// Common Schemas
// ============================================================================

const ApplicationIdSchema = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
  ),
});

const DeploymentIdSchema = Schema.Struct({
  deploymentId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The deployment ID" })
  ),
});

const ProjectIdSchema = Schema.Struct({
  projectId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The project ID" })
  ),
});

const EnvironmentIdSchema = Schema.Struct({
  environmentId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The environment ID" })
  ),
});

const CreateEnvironment = Schema.Struct({
  projectId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The project ID" })
  ),
  name: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "Environment name" })
  ),
  description: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Environment description" })
  ),
});

const UpdateEnvironment = Schema.Struct({
  environmentId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The environment ID" })
  ),
  name: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Environment name" })
  ),
  description: Schema.optional(Schema.NullOr(Schema.String)).pipe(
    Schema.annotations({ description: "Description" })
  ),
});

const CertificateIdSchema = Schema.Struct({
  certificateId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The certificate ID" })
  ),
});

const CreateCertificate = Schema.Struct({
  name: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "Certificate name" })
  ),
  certificateData: Schema.String.pipe(
    Schema.annotations({ description: "Certificate content (PEM)" })
  ),
  privateKey: Schema.String.pipe(
    Schema.annotations({ description: "Private key (PEM)" })
  ),
  autoRenew: Schema.optional(Schema.Boolean).pipe(
    Schema.annotations({ description: "Enable auto-renewal" })
  ),
});

const UpdateCertificate = Schema.Struct({
  certificateId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The certificate ID" })
  ),
  name: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Certificate name" })
  ),
  certificateData: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Certificate content" })
  ),
  privateKey: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Private key" })
  ),
  autoRenew: Schema.optional(Schema.Boolean).pipe(
    Schema.annotations({ description: "Enable auto-renewal" })
  ),
});

const BackupIdSchema = Schema.Struct({
  backupId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The backup ID" })
  ),
});

const CreateBackup = Schema.Struct({
  schedule: Schema.String.pipe(
    Schema.annotations({ description: "Cron schedule expression" })
  ),
  enabled: Schema.Boolean.pipe(
    Schema.annotations({ description: "Enable backup" })
  ),
  destinationType: Schema.Literal("local", "s3", "r2").pipe(
    Schema.annotations({ description: "Backup destination type" })
  ),
  prefix: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Backup prefix" })
  ),
  postgresId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "PostgreSQL ID" })
  ),
  mysqlId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "MySQL ID" })
  ),
  mariadbId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "MariaDB ID" })
  ),
  mongoId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "MongoDB ID" })
  ),
  destinationId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Destination ID" })
  ),
});

const UpdateBackup = Schema.Struct({
  backupId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The backup ID" })
  ),
  schedule: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Cron schedule" })
  ),
  enabled: Schema.optional(Schema.Boolean).pipe(
    Schema.annotations({ description: "Enable/disable" })
  ),
  prefix: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Backup prefix" })
  ),
});

const DestinationIdSchema = Schema.Struct({
  destinationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The destination ID" })
  ),
});

const CreateDestination = Schema.Struct({
  name: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "Destination name" })
  ),
  accessKey: Schema.String.pipe(
    Schema.annotations({ description: "S3/R2 access key" })
  ),
  secretAccessKey: Schema.String.pipe(
    Schema.annotations({ description: "S3/R2 secret key" })
  ),
  bucket: Schema.String.pipe(
    Schema.annotations({ description: "Bucket name" })
  ),
  region: Schema.String.pipe(
    Schema.annotations({ description: "Region" })
  ),
  endpoint: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Custom endpoint for R2" })
  ),
});

const RegistryIdSchema = Schema.Struct({
  registryId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The registry ID" })
  ),
});

const CreateRegistry = Schema.Struct({
  registryName: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "Registry name" })
  ),
  username: Schema.String.pipe(
    Schema.annotations({ description: "Registry username" })
  ),
  password: Schema.String.pipe(
    Schema.annotations({ description: "Registry password" })
  ),
  registryUrl: Schema.String.pipe(
    Schema.annotations({ description: "Registry URL" })
  ),
  registryType: Schema.optional(Schema.Literal("cloud", "self-hosted")).pipe(
    Schema.annotations({ description: "Registry type" })
  ),
  imagePrefix: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Image prefix" })
  ),
});

const UpdateRegistry = Schema.Struct({
  registryId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The registry ID" })
  ),
  registryName: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Registry name" })
  ),
  username: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Username" })
  ),
  password: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Password" })
  ),
  registryUrl: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Registry URL" })
  ),
});

const SshKeyIdSchema = Schema.Struct({
  sshKeyId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The SSH key ID" })
  ),
});

const CreateSshKey = Schema.Struct({
  name: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "SSH key name" })
  ),
  description: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Key description" })
  ),
  publicKey: Schema.String.pipe(
    Schema.annotations({ description: "Public key content" })
  ),
  privateKey: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Private key content" })
  ),
});

const UpdateSshKey = Schema.Struct({
  sshKeyId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The SSH key ID" })
  ),
  name: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Key name" })
  ),
  description: Schema.optional(Schema.NullOr(Schema.String)).pipe(
    Schema.annotations({ description: "Description" })
  ),
  publicKey: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Public key" })
  ),
  privateKey: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Private key" })
  ),
});

const GenerateSshKey = Schema.Struct({
  name: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "Key name" })
  ),
  description: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Key description" })
  ),
});

const NotificationIdSchema = Schema.Struct({
  notificationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The notification ID" })
  ),
});

const CreateSlackNotification = Schema.Struct({
  name: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "Notification name" })
  ),
  webhookUrl: Schema.String.pipe(
    Schema.annotations({ description: "Slack webhook URL" })
  ),
  channel: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Slack channel" })
  ),
});

const CreateTelegramNotification = Schema.Struct({
  name: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "Notification name" })
  ),
  botToken: Schema.String.pipe(
    Schema.annotations({ description: "Telegram bot token" })
  ),
  chatId: Schema.String.pipe(
    Schema.annotations({ description: "Telegram chat ID" })
  ),
});

const CreateDiscordNotification = Schema.Struct({
  name: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "Notification name" })
  ),
  webhookUrl: Schema.String.pipe(
    Schema.annotations({ description: "Discord webhook URL" })
  ),
});

const GithubIdSchema = Schema.Struct({
  githubId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The GitHub ID" })
  ),
});

const GitlabIdSchema = Schema.Struct({
  gitlabId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The GitLab ID" })
  ),
});

const CreateGitlab = Schema.Struct({
  name: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "Integration name" })
  ),
  gitlabUrl: Schema.String.pipe(
    Schema.annotations({ description: "GitLab URL" })
  ),
  accessToken: Schema.String.pipe(
    Schema.annotations({ description: "GitLab access token" })
  ),
});

const BitbucketIdSchema = Schema.Struct({
  bitbucketId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The Bitbucket ID" })
  ),
});

const CreateBitbucket = Schema.Struct({
  name: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "Integration name" })
  ),
  bitbucketUsername: Schema.String.pipe(
    Schema.annotations({ description: "Bitbucket username" })
  ),
  appPassword: Schema.String.pipe(
    Schema.annotations({ description: "Bitbucket app password" })
  ),
  workspaceName: Schema.String.pipe(
    Schema.annotations({ description: "Workspace name" })
  ),
});

const GiteaIdSchema = Schema.Struct({
  giteaId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The Gitea ID" })
  ),
});

const CreateGitea = Schema.Struct({
  name: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "Integration name" })
  ),
  giteaUrl: Schema.String.pipe(
    Schema.annotations({ description: "Gitea URL" })
  ),
  accessToken: Schema.String.pipe(
    Schema.annotations({ description: "Gitea access token" })
  ),
});

// ============================================================================
// Effect Helpers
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
// Deployment & Environment Tools
// ============================================================================

export function registerDeploymentTools(server: McpServer) {
  server.tool(
    "deployment-all",
    "List all deployments for an application",
    props(ApplicationIdSchema),
    ({ applicationId }) => runDokployEffect(api.get("deployment.all", { applicationId: applicationId as string }))
  );

  server.tool(
    "deployment-one",
    "Get details of a specific deployment",
    props(DeploymentIdSchema),
    ({ deploymentId }) => runDokployEffect(api.get("deployment.one", { deploymentId: deploymentId as string }))
  );

  server.tool(
    "deployment-logs",
    "Get logs for a deployment",
    props(DeploymentIdSchema),
    ({ deploymentId }) => runDokployEffect(api.get("deployment.getLogs", { deploymentId: deploymentId as string }))
  );

  server.tool(
    "environment-all",
    "List all environments for a project",
    props(ProjectIdSchema),
    ({ projectId }) => runDokployEffect(api.get("environment.all", { projectId: projectId as string }))
  );

  server.tool(
    "environment-one",
    "Get details of a specific environment",
    props(EnvironmentIdSchema),
    ({ environmentId }) => runDokployEffect(api.get("environment.one", { environmentId: environmentId as string }))
  );

  server.tool(
    "environment-create",
    "Create a new environment",
    props(CreateEnvironment),
    (params) => runDokployEffect(api.post("environment.create", params))
  );

  server.tool(
    "environment-update",
    "Update an environment",
    props(UpdateEnvironment),
    (params) => runDokployEffect(api.post("environment.update", params))
  );

  server.tool(
    "environment-remove",
    "Delete an environment (destructive)",
    props(EnvironmentIdSchema),
    ({ environmentId }) => runDokployEffect(api.post("environment.remove", { environmentId }))
  );
}

// ============================================================================
// Certificate Tools
// ============================================================================

export function registerCertificateTools(server: McpServer) {
  server.tool(
    "certificate-all",
    "List all SSL/TLS certificates",
    {},
    () => runDokployEffect(api.get("certificate.all"))
  );

  server.tool(
    "certificate-one",
    "Get details of a specific certificate",
    props(CertificateIdSchema),
    ({ certificateId }) => runDokployEffect(api.get("certificate.one", { certificateId: certificateId as string }))
  );

  server.tool(
    "certificate-create",
    "Create a new SSL/TLS certificate",
    props(CreateCertificate),
    (params) => runDokployEffect(api.post("certificate.create", params))
  );

  server.tool(
    "certificate-update",
    "Update certificate configuration",
    props(UpdateCertificate),
    (params) => runDokployEffect(api.post("certificate.update", params))
  );

  server.tool(
    "certificate-remove",
    "Delete a certificate (destructive)",
    props(CertificateIdSchema),
    ({ certificateId }) => runDokployEffect(api.post("certificate.remove", { certificateId }))
  );
}

// ============================================================================
// Backup Tools
// ============================================================================

export function registerBackupTools(server: McpServer) {
  server.tool(
    "backup-all",
    "List all backups",
    {},
    () => runDokployEffect(api.get("backup.all"))
  );

  server.tool(
    "backup-one",
    "Get details of a specific backup",
    props(BackupIdSchema),
    ({ backupId }) => runDokployEffect(api.get("backup.one", { backupId: backupId as string }))
  );

  server.tool(
    "backup-create",
    "Create a new backup configuration",
    props(CreateBackup),
    (params) => runDokployEffect(api.post("backup.create", params))
  );

  server.tool(
    "backup-update",
    "Update backup configuration",
    props(UpdateBackup),
    (params) => runDokployEffect(api.post("backup.update", params))
  );

  server.tool(
    "backup-remove",
    "Delete a backup configuration",
    props(BackupIdSchema),
    ({ backupId }) => runDokployEffect(api.post("backup.remove", { backupId }))
  );

  server.tool(
    "backup-run",
    "Run a backup manually",
    props(BackupIdSchema),
    ({ backupId }) => runDokployEffect(api.post("backup.manualBackup", { backupId }))
  );

  server.tool(
    "destination-all",
    "List all backup destinations",
    {},
    () => runDokployEffect(api.get("destination.all"))
  );

  server.tool(
    "destination-create",
    "Create a new backup destination",
    props(CreateDestination),
    (params) => runDokployEffect(api.post("destination.create", params))
  );

  server.tool(
    "destination-remove",
    "Delete a backup destination",
    props(DestinationIdSchema),
    ({ destinationId }) => runDokployEffect(api.post("destination.remove", { destinationId }))
  );

  server.tool(
    "destination-test",
    "Test backup destination connection",
    props(DestinationIdSchema),
    ({ destinationId }) => runDokployEffect(api.post("destination.testConnection", { destinationId }))
  );
}

// ============================================================================
// Registry Tools
// ============================================================================

export function registerRegistryTools(server: McpServer) {
  server.tool(
    "registry-all",
    "List all Docker registries",
    {},
    () => runDokployEffect(api.get("registry.all"))
  );

  server.tool(
    "registry-one",
    "Get details of a specific registry",
    props(RegistryIdSchema),
    ({ registryId }) => runDokployEffect(api.get("registry.one", { registryId: registryId as string }))
  );

  server.tool(
    "registry-create",
    "Create a new Docker registry configuration",
    props(CreateRegistry),
    (params) => runDokployEffect(api.post("registry.create", params))
  );

  server.tool(
    "registry-update",
    "Update registry configuration",
    props(UpdateRegistry),
    (params) => runDokployEffect(api.post("registry.update", params))
  );

  server.tool(
    "registry-remove",
    "Delete a Docker registry (destructive)",
    props(RegistryIdSchema),
    ({ registryId }) => runDokployEffect(api.post("registry.remove", { registryId }))
  );

  server.tool(
    "registry-test",
    "Test Docker registry connection",
    props(RegistryIdSchema),
    ({ registryId }) => runDokployEffect(api.post("registry.testConnection", { registryId }))
  );
}

// ============================================================================
// SSH Key Tools
// ============================================================================

export function registerSshKeyTools(server: McpServer) {
  server.tool(
    "sshkey-all",
    "List all SSH keys",
    {},
    () => runDokployEffect(api.get("sshKey.all"))
  );

  server.tool(
    "sshkey-one",
    "Get details of a specific SSH key",
    props(SshKeyIdSchema),
    ({ sshKeyId }) => runDokployEffect(api.get("sshKey.one", { sshKeyId: sshKeyId as string }))
  );

  server.tool(
    "sshkey-create",
    "Create a new SSH key",
    props(CreateSshKey),
    (params) => runDokployEffect(api.post("sshKey.create", params))
  );

  server.tool(
    "sshkey-update",
    "Update SSH key configuration",
    props(UpdateSshKey),
    (params) => runDokployEffect(api.post("sshKey.update", params))
  );

  server.tool(
    "sshkey-remove",
    "Delete an SSH key (destructive)",
    props(SshKeyIdSchema),
    ({ sshKeyId }) => runDokployEffect(api.post("sshKey.remove", { sshKeyId }))
  );

  server.tool(
    "sshkey-generate",
    "Generate a new SSH key pair",
    props(GenerateSshKey),
    (params) => runDokployEffect(api.post("sshKey.generate", params))
  );
}

// ============================================================================
// Notification Tools
// ============================================================================

export function registerNotificationTools(server: McpServer) {
  server.tool(
    "notification-all",
    "List all notification configurations",
    {},
    () => runDokployEffect(api.get("notification.all"))
  );

  server.tool(
    "notification-one",
    "Get details of a specific notification",
    props(NotificationIdSchema),
    ({ notificationId }) => runDokployEffect(api.get("notification.one", { notificationId: notificationId as string }))
  );

  server.tool(
    "notification-create-slack",
    "Create a Slack notification configuration",
    props(CreateSlackNotification),
    (params) => runDokployEffect(api.post("notification.createSlack", params))
  );

  server.tool(
    "notification-create-telegram",
    "Create a Telegram notification configuration",
    props(CreateTelegramNotification),
    (params) => runDokployEffect(api.post("notification.createTelegram", params))
  );

  server.tool(
    "notification-create-discord",
    "Create a Discord notification configuration",
    props(CreateDiscordNotification),
    (params) => runDokployEffect(api.post("notification.createDiscord", params))
  );

  server.tool(
    "notification-remove",
    "Delete a notification configuration",
    props(NotificationIdSchema),
    ({ notificationId }) => runDokployEffect(api.post("notification.remove", { notificationId }))
  );

  server.tool(
    "notification-test",
    "Send a test notification",
    props(NotificationIdSchema),
    ({ notificationId }) => runDokployEffect(api.post("notification.test", { notificationId }))
  );
}

// ============================================================================
// Git Provider Tools
// ============================================================================

export function registerGitProviderTools(server: McpServer) {
  server.tool(
    "github-all",
    "List all GitHub integrations",
    {},
    () => runDokployEffect(api.get("github.all"))
  );

  server.tool(
    "github-one",
    "Get details of a GitHub integration",
    props(GithubIdSchema),
    ({ githubId }) => runDokployEffect(api.get("github.one", { githubId: githubId as string }))
  );

  server.tool(
    "github-repositories",
    "List repositories from GitHub integration",
    props(GithubIdSchema),
    ({ githubId }) => runDokployEffect(api.get("github.getRepositories", { githubId: githubId as string }))
  );

  server.tool(
    "gitlab-all",
    "List all GitLab integrations",
    {},
    () => runDokployEffect(api.get("gitlab.all"))
  );

  server.tool(
    "gitlab-one",
    "Get details of a GitLab integration",
    props(GitlabIdSchema),
    ({ gitlabId }) => runDokployEffect(api.get("gitlab.one", { gitlabId: gitlabId as string }))
  );

  server.tool(
    "gitlab-create",
    "Create a new GitLab integration",
    props(CreateGitlab),
    (params) => runDokployEffect(api.post("gitlab.create", params))
  );

  server.tool(
    "gitlab-remove",
    "Remove GitLab integration",
    props(GitlabIdSchema),
    ({ gitlabId }) => runDokployEffect(api.post("gitlab.remove", { gitlabId }))
  );

  server.tool(
    "bitbucket-all",
    "List all Bitbucket integrations",
    {},
    () => runDokployEffect(api.get("bitbucket.all"))
  );

  server.tool(
    "bitbucket-create",
    "Create a new Bitbucket integration",
    props(CreateBitbucket),
    (params) => runDokployEffect(api.post("bitbucket.create", params))
  );

  server.tool(
    "bitbucket-remove",
    "Remove Bitbucket integration",
    props(BitbucketIdSchema),
    ({ bitbucketId }) => runDokployEffect(api.post("bitbucket.remove", { bitbucketId }))
  );

  server.tool(
    "gitea-all",
    "List all Gitea integrations",
    {},
    () => runDokployEffect(api.get("gitea.all"))
  );

  server.tool(
    "gitea-create",
    "Create a new Gitea integration",
    props(CreateGitea),
    (params) => runDokployEffect(api.post("gitea.create", params))
  );

  server.tool(
    "gitea-remove",
    "Remove Gitea integration",
    props(GiteaIdSchema),
    ({ giteaId }) => runDokployEffect(api.post("gitea.remove", { giteaId }))
  );
}
