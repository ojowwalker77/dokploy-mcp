// Domain Management Tools - Pure Effect
import { Effect, Schema, JSONSchema } from "effect";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { DokployClientService, runDokployEffect } from "../client.ts";

// ============================================================================
// Schemas
// ============================================================================

const ApplicationIdSchema = Schema.Struct({
  applicationId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The application ID" })
  ),
});

const ComposeIdSchema = Schema.Struct({
  composeId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The compose ID" })
  ),
});

const DomainIdSchema = Schema.Struct({
  domainId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The domain ID" })
  ),
});

const CertificateType = Schema.Literal("letsencrypt", "none", "custom");

const CreateDomain = Schema.Struct({
  host: Schema.String.pipe(
    Schema.annotations({ description: "Domain hostname" })
  ),
  https: Schema.Boolean.pipe(
    Schema.annotations({ description: "Enable HTTPS" })
  ),
  certificateType: CertificateType.pipe(
    Schema.annotations({ description: "Certificate type" })
  ),
  applicationId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Application ID" })
  ),
  composeId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Compose ID" })
  ),
  serviceName: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Service name for compose" })
  ),
  path: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "URL path" })
  ),
  port: Schema.optional(Schema.Number).pipe(
    Schema.annotations({ description: "Port number" })
  ),
});

const UpdateDomain = Schema.Struct({
  domainId: Schema.String.pipe(
    Schema.minLength(1),
    Schema.annotations({ description: "The domain ID" })
  ),
  host: Schema.String.pipe(
    Schema.annotations({ description: "Domain hostname" })
  ),
  https: Schema.Boolean.pipe(
    Schema.annotations({ description: "Enable HTTPS" })
  ),
  certificateType: CertificateType.pipe(
    Schema.annotations({ description: "Certificate type" })
  ),
  stripPath: Schema.optional(Schema.Boolean).pipe(
    Schema.annotations({ description: "Strip path prefix" })
  ),
  path: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "URL path" })
  ),
  port: Schema.optional(Schema.Number).pipe(
    Schema.annotations({ description: "Port number" })
  ),
});

const ValidateDomain = Schema.Struct({
  domain: Schema.String.pipe(
    Schema.annotations({ description: "Domain to validate" })
  ),
  serverIp: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Server IP to check against" })
  ),
});

const GenerateDomain = Schema.Struct({
  appName: Schema.String.pipe(
    Schema.annotations({ description: "App name" })
  ),
  serverId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Server ID" })
  ),
});

const ServerIdSchema = Schema.Struct({
  serverId: Schema.optional(Schema.String).pipe(
    Schema.annotations({ description: "Server ID" })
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

export const getDomainsByApplicationId = (applicationId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.get("domain.byApplicationId", { applicationId });
  });

export const getDomainsByComposeId = (composeId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.get("domain.byComposeId", { composeId });
  });

export const getDomain = (domainId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.get("domain.one", { domainId });
  });

export const createDomain = (params: typeof CreateDomain.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("domain.create", params);
  });

export const updateDomain = (params: typeof UpdateDomain.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("domain.update", params);
  });

export const deleteDomain = (domainId: string) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("domain.delete", { domainId });
  });

export const validateDomain = (params: typeof ValidateDomain.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("domain.validateDomain", params);
  });

export const generateDomain = (params: typeof GenerateDomain.Type) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.post("domain.generateDomain", params);
  });

export const canGenerateTraefikMe = (params: Record<string, string>) =>
  Effect.gen(function* () {
    const client = yield* DokployClientService;
    return yield* client.get("domain.canGenerateTraefikMeDomains", params);
  });

// ============================================================================
// MCP Tool Registration
// ============================================================================

export function registerDomainTools(server: McpServer) {
  server.tool(
    "domain-by-application-id",
    "List all domains for an application",
    props(ApplicationIdSchema),
    ({ applicationId }) => runDokployEffect(getDomainsByApplicationId(applicationId as string))
  );

  server.tool(
    "domain-by-compose-id",
    "List all domains for a compose service",
    props(ComposeIdSchema),
    ({ composeId }) => runDokployEffect(getDomainsByComposeId(composeId as string))
  );

  server.tool(
    "domain-one",
    "Get details of a specific domain",
    props(DomainIdSchema),
    ({ domainId }) => runDokployEffect(getDomain(domainId as string))
  );

  server.tool(
    "domain-create",
    "Create a new domain",
    props(CreateDomain),
    (params) => runDokployEffect(createDomain(params as typeof CreateDomain.Type))
  );

  server.tool(
    "domain-update",
    "Update domain configuration",
    props(UpdateDomain),
    (params) => runDokployEffect(updateDomain(params as typeof UpdateDomain.Type))
  );

  server.tool(
    "domain-delete",
    "Delete a domain (destructive)",
    props(DomainIdSchema),
    ({ domainId }) => runDokployEffect(deleteDomain(domainId as string))
  );

  server.tool(
    "domain-validate",
    "Validate DNS configuration for a domain",
    props(ValidateDomain),
    (params) => runDokployEffect(validateDomain(params as typeof ValidateDomain.Type))
  );

  server.tool(
    "domain-generate",
    "Generate a domain suggestion for an app",
    props(GenerateDomain),
    (params) => runDokployEffect(generateDomain(params as typeof GenerateDomain.Type))
  );

  server.tool(
    "domain-can-generate-traefik-me",
    "Check if Traefik.me domains can be generated",
    props(ServerIdSchema),
    (params) => runDokployEffect(canGenerateTraefikMe(params as Record<string, string>))
  );
}
