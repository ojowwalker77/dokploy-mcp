// Generic Database Tools Factory - Pure Effect
import { Effect, Schema, JSONSchema } from "effect";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { DokployClientService, runDokployEffect } from "../client.ts";

// ============================================================================
// Types
// ============================================================================

type DatabaseType = "postgres" | "mysql" | "mariadb" | "mongo" | "redis";

interface DatabaseConfig {
  readonly type: DatabaseType;
  readonly idField: string;
  readonly displayName: string;
  readonly hasRootPassword: boolean;
  readonly hasDatabaseName: boolean;
}

const configs: Record<DatabaseType, DatabaseConfig> = {
  postgres: { type: "postgres", idField: "postgresId", displayName: "PostgreSQL", hasRootPassword: false, hasDatabaseName: true },
  mysql: { type: "mysql", idField: "mysqlId", displayName: "MySQL", hasRootPassword: true, hasDatabaseName: true },
  mariadb: { type: "mariadb", idField: "mariadbId", displayName: "MariaDB", hasRootPassword: true, hasDatabaseName: true },
  mongo: { type: "mongo", idField: "mongoId", displayName: "MongoDB", hasRootPassword: false, hasDatabaseName: false },
  redis: { type: "redis", idField: "redisId", displayName: "Redis", hasRootPassword: false, hasDatabaseName: false },
};

// ============================================================================
// Schema Helpers
// ============================================================================

const props = <A, I>(schema: Schema.Schema<A, I>) => {
  const js = JSONSchema.make(schema);
  return (js as { properties?: Record<string, unknown> }).properties ?? {};
};

// Dynamic schema builders for database tools
const makeIdSchema = (idField: string, displayName: string) =>
  Schema.Struct({
    [idField]: Schema.String.pipe(
      Schema.minLength(1),
      Schema.annotations({ description: `The ${displayName} ID` })
    ),
  });

const makeCreateSchema = (config: DatabaseConfig) => {
  const base = {
    name: Schema.String.pipe(
      Schema.minLength(1),
      Schema.annotations({ description: "Database display name" })
    ),
    appName: Schema.String.pipe(
      Schema.annotations({ description: "App name for the database" })
    ),
    databaseUser: Schema.String.pipe(
      Schema.annotations({ description: "Database username" })
    ),
    databasePassword: Schema.String.pipe(
      Schema.annotations({ description: "Database password" })
    ),
    environmentId: Schema.String.pipe(
      Schema.annotations({ description: "Environment ID" })
    ),
    description: Schema.optional(Schema.String).pipe(
      Schema.annotations({ description: "Database description" })
    ),
    dockerImage: Schema.optional(Schema.String).pipe(
      Schema.annotations({ description: "Custom Docker image" })
    ),
    serverId: Schema.optional(Schema.String).pipe(
      Schema.annotations({ description: "Server ID for multi-server" })
    ),
  };

  if (config.hasDatabaseName) {
    (base as Record<string, unknown>).databaseName = Schema.String.pipe(
      Schema.annotations({ description: `${config.displayName} database name` })
    );
  }
  if (config.hasRootPassword) {
    (base as Record<string, unknown>).databaseRootPassword = Schema.String.pipe(
      Schema.annotations({ description: "Root password" })
    );
  }

  return Schema.Struct(base as Parameters<typeof Schema.Struct>[0]);
};

const makeUpdateSchema = (config: DatabaseConfig) => {
  const base = {
    [config.idField]: Schema.String.pipe(
      Schema.minLength(1),
      Schema.annotations({ description: `The ${config.displayName} ID` })
    ),
    name: Schema.optional(Schema.String).pipe(
      Schema.annotations({ description: "Database name" })
    ),
    description: Schema.optional(Schema.NullOr(Schema.String)).pipe(
      Schema.annotations({ description: "Description" })
    ),
    databaseUser: Schema.optional(Schema.String).pipe(
      Schema.annotations({ description: "Username" })
    ),
    databasePassword: Schema.optional(Schema.String).pipe(
      Schema.annotations({ description: "Password" })
    ),
    dockerImage: Schema.optional(Schema.String).pipe(
      Schema.annotations({ description: "Docker image" })
    ),
    memoryLimit: Schema.optional(Schema.Number).pipe(
      Schema.annotations({ description: "Memory limit" })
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
    command: Schema.optional(Schema.NullOr(Schema.String)).pipe(
      Schema.annotations({ description: "Custom command" })
    ),
  };

  if (config.hasDatabaseName) {
    (base as Record<string, unknown>).databaseName = Schema.optional(Schema.String).pipe(
      Schema.annotations({ description: "Database name" })
    );
  }
  if (config.hasRootPassword) {
    (base as Record<string, unknown>).databaseRootPassword = Schema.optional(Schema.String).pipe(
      Schema.annotations({ description: "Root password" })
    );
  }

  return Schema.Struct(base as Parameters<typeof Schema.Struct>[0]);
};

const makeReloadSchema = (config: DatabaseConfig) =>
  Schema.Struct({
    [config.idField]: Schema.String.pipe(
      Schema.minLength(1),
      Schema.annotations({ description: `The ${config.displayName} ID` })
    ),
    appName: Schema.String.pipe(
      Schema.annotations({ description: "App name" })
    ),
  });

const makeChangeStatusSchema = (config: DatabaseConfig) =>
  Schema.Struct({
    [config.idField]: Schema.String.pipe(
      Schema.minLength(1),
      Schema.annotations({ description: `The ${config.displayName} ID` })
    ),
    applicationStatus: Schema.Literal("idle", "running", "done", "error").pipe(
      Schema.annotations({ description: "New status" })
    ),
  });

const makeSaveExternalPortSchema = (config: DatabaseConfig) =>
  Schema.Struct({
    [config.idField]: Schema.String.pipe(
      Schema.minLength(1),
      Schema.annotations({ description: `The ${config.displayName} ID` })
    ),
    externalPort: Schema.NullOr(Schema.Number).pipe(
      Schema.annotations({ description: "External port number" })
    ),
  });

const makeSaveEnvironmentSchema = (config: DatabaseConfig) =>
  Schema.Struct({
    [config.idField]: Schema.String.pipe(
      Schema.minLength(1),
      Schema.annotations({ description: `The ${config.displayName} ID` })
    ),
    env: Schema.optional(Schema.String).pipe(
      Schema.annotations({ description: "Environment variables" })
    ),
  });

const makeMoveSchema = (config: DatabaseConfig) =>
  Schema.Struct({
    [config.idField]: Schema.String.pipe(
      Schema.minLength(1),
      Schema.annotations({ description: `The ${config.displayName} ID` })
    ),
    targetEnvironmentId: Schema.String.pipe(
      Schema.annotations({ description: "Target environment ID" })
    ),
  });

// ============================================================================
// Generic Effects Factory
// ============================================================================

const createDbEffect = (config: DatabaseConfig) => ({
  create: (params: Record<string, unknown>) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.post(`${config.type}.create`, params);
    }),

  one: (id: string) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.get(`${config.type}.one`, { [config.idField]: id });
    }),

  update: (params: Record<string, unknown>) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.post(`${config.type}.update`, params);
    }),

  remove: (id: string) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.post(`${config.type}.remove`, { [config.idField]: id });
    }),

  deploy: (id: string) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.post(`${config.type}.deploy`, { [config.idField]: id });
    }),

  start: (id: string) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.post(`${config.type}.start`, { [config.idField]: id });
    }),

  stop: (id: string) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.post(`${config.type}.stop`, { [config.idField]: id });
    }),

  reload: (params: Record<string, unknown>) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.post(`${config.type}.reload`, params);
    }),

  rebuild: (id: string) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.post(`${config.type}.rebuild`, { [config.idField]: id });
    }),

  changeStatus: (params: Record<string, unknown>) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.post(`${config.type}.changeStatus`, params);
    }),

  saveExternalPort: (params: Record<string, unknown>) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.post(`${config.type}.saveExternalPort`, params);
    }),

  saveEnvironment: (params: Record<string, unknown>) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.post(`${config.type}.saveEnvironment`, params);
    }),

  move: (params: Record<string, unknown>) =>
    Effect.gen(function* () {
      const client = yield* DokployClientService;
      return yield* client.post(`${config.type}.move`, params);
    }),
});

// ============================================================================
// Tool Registration Factory
// ============================================================================

function registerDatabaseTools(server: McpServer, config: DatabaseConfig) {
  const effects = createDbEffect(config);
  const { type, idField, displayName } = config;

  // Create schemas
  const idSchema = makeIdSchema(idField, displayName);
  const createSchema = makeCreateSchema(config);
  const updateSchema = makeUpdateSchema(config);
  const reloadSchema = makeReloadSchema(config);
  const changeStatusSchema = makeChangeStatusSchema(config);
  const saveExternalPortSchema = makeSaveExternalPortSchema(config);
  const saveEnvironmentSchema = makeSaveEnvironmentSchema(config);
  const moveSchema = makeMoveSchema(config);

  // Create
  server.tool(
    `${type}-create`,
    `Create a new ${displayName} database`,
    props(createSchema),
    (params) => runDokployEffect(effects.create(params))
  );

  // One
  server.tool(
    `${type}-one`,
    `Get details of a ${displayName} database`,
    props(idSchema),
    (params) => runDokployEffect(effects.one(params[idField] as string))
  );

  // Update
  server.tool(
    `${type}-update`,
    `Update ${displayName} database configuration`,
    props(updateSchema),
    (params) => runDokployEffect(effects.update(params))
  );

  // Remove
  server.tool(
    `${type}-remove`,
    `Delete a ${displayName} database (destructive)`,
    props(idSchema),
    (params) => runDokployEffect(effects.remove(params[idField] as string))
  );

  // Deploy
  server.tool(
    `${type}-deploy`,
    `Deploy a ${displayName} database`,
    props(idSchema),
    (params) => runDokployEffect(effects.deploy(params[idField] as string))
  );

  // Start
  server.tool(
    `${type}-start`,
    `Start a ${displayName} database`,
    props(idSchema),
    (params) => runDokployEffect(effects.start(params[idField] as string))
  );

  // Stop
  server.tool(
    `${type}-stop`,
    `Stop a ${displayName} database`,
    props(idSchema),
    (params) => runDokployEffect(effects.stop(params[idField] as string))
  );

  // Reload
  server.tool(
    `${type}-reload`,
    `Reload a ${displayName} database`,
    props(reloadSchema),
    (params) => runDokployEffect(effects.reload(params))
  );

  // Rebuild
  server.tool(
    `${type}-rebuild`,
    `Rebuild a ${displayName} database`,
    props(idSchema),
    (params) => runDokployEffect(effects.rebuild(params[idField] as string))
  );

  // Change status
  server.tool(
    `${type}-change-status`,
    `Change ${displayName} database status`,
    props(changeStatusSchema),
    (params) => runDokployEffect(effects.changeStatus(params))
  );

  // Save external port
  server.tool(
    `${type}-save-external-port`,
    `Configure external port for ${displayName}`,
    props(saveExternalPortSchema),
    (params) => runDokployEffect(effects.saveExternalPort(params))
  );

  // Save environment
  server.tool(
    `${type}-save-environment`,
    `Save environment variables for ${displayName}`,
    props(saveEnvironmentSchema),
    (params) => runDokployEffect(effects.saveEnvironment(params))
  );

  // Move
  server.tool(
    `${type}-move`,
    `Move ${displayName} to a different environment`,
    props(moveSchema),
    (params) => runDokployEffect(effects.move(params))
  );
}

// ============================================================================
// Exports
// ============================================================================

export const registerPostgresTools = (server: McpServer) => registerDatabaseTools(server, configs.postgres);
export const registerMysqlTools = (server: McpServer) => registerDatabaseTools(server, configs.mysql);
export const registerMariadbTools = (server: McpServer) => registerDatabaseTools(server, configs.mariadb);
export const registerMongoTools = (server: McpServer) => registerDatabaseTools(server, configs.mongo);
export const registerRedisTools = (server: McpServer) => registerDatabaseTools(server, configs.redis);

export const registerAllDatabaseTools = (server: McpServer) => {
  registerPostgresTools(server);
  registerMysqlTools(server);
  registerMariadbTools(server);
  registerMongoTools(server);
  registerRedisTools(server);
};
