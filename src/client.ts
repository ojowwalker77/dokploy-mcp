// Dokploy API Client - Effect-based
import { Effect, Context, Layer, Config, Data, pipe } from "effect";

// ============================================================================
// Errors
// ============================================================================

export class ConfigError extends Data.TaggedError("ConfigError")<{
  readonly message: string;
}> {}

export class ApiError extends Data.TaggedError("ApiError")<{
  readonly message: string;
  readonly code?: string;
  readonly status?: number;
  readonly issues?: ReadonlyArray<{ message: string }>;
}> {}

export class NetworkError extends Data.TaggedError("NetworkError")<{
  readonly message: string;
  readonly cause?: unknown;
}> {}

export type DokployError = ConfigError | ApiError | NetworkError;

// ============================================================================
// Config
// ============================================================================

export interface DokployConfig {
  readonly url: string;
  readonly apiKey: string;
}

export class DokployConfigService extends Context.Tag("DokployConfig")<
  DokployConfigService,
  DokployConfig
>() {}

export const DokployConfigLive = Layer.effect(
  DokployConfigService,
  Effect.gen(function* () {
    const url = yield* Config.string("DOKPLOY_URL").pipe(
      Config.withDefault(""),
      Effect.flatMap((v) =>
        v ? Effect.succeed(v) : Effect.fail(new ConfigError({ message: "DOKPLOY_URL is required" }))
      )
    );

    const apiKey = yield* Config.string("DOKPLOY_API_KEY").pipe(
      Config.withDefault(""),
      Effect.flatMap((v) =>
        v ? Effect.succeed(v) : Effect.fail(new ConfigError({ message: "DOKPLOY_API_KEY is required" }))
      )
    );

    return { url: url.replace(/\/$/, ""), apiKey };
  })
);

// ============================================================================
// API Client Service
// ============================================================================

export interface DokployClient {
  readonly get: <T = unknown>(
    endpoint: string,
    params?: Record<string, string>
  ) => Effect.Effect<T, DokployError>;

  readonly post: <T = unknown>(
    endpoint: string,
    body?: unknown
  ) => Effect.Effect<T, DokployError>;
}

export class DokployClientService extends Context.Tag("DokployClient")<
  DokployClientService,
  DokployClient
>() {}

export const DokployClientLive = Layer.effect(
  DokployClientService,
  Effect.gen(function* () {
    const config = yield* DokployConfigService;

    const request = <T>(
      endpoint: string,
      method: "GET" | "POST",
      body?: unknown
    ): Effect.Effect<T, DokployError> =>
      Effect.tryPromise({
        try: async () => {
          const url = `${config.url}/${endpoint}`;
          const options: RequestInit = {
            method,
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              "x-api-key": config.apiKey,
            },
          };

          if (body && method !== "GET") {
            options.body = JSON.stringify(body);
          }

          const response = await fetch(url, options);
          const data = await response.json();

          if (!response.ok) {
            throw new ApiError({
              message: data.message || `HTTP error ${response.status}`,
              code: data.code,
              status: response.status,
              issues: data.issues,
            });
          }

          return data as T;
        },
        catch: (error) => {
          if (error instanceof ApiError) return error;
          return new NetworkError({
            message: error instanceof Error ? error.message : "Network request failed",
            cause: error,
          });
        },
      });

    const get = <T = unknown>(
      endpoint: string,
      params?: Record<string, string>
    ): Effect.Effect<T, DokployError> => {
      let url = endpoint;
      if (params && Object.keys(params).length > 0) {
        const searchParams = new URLSearchParams(params);
        url = `${endpoint}?${searchParams.toString()}`;
      }
      return request<T>(url, "GET");
    };

    const post = <T = unknown>(
      endpoint: string,
      body?: unknown
    ): Effect.Effect<T, DokployError> => request<T>(endpoint, "POST", body);

    return { get, post };
  })
);

export const DokployLive = DokployClientLive.pipe(
  Layer.provide(DokployConfigLive)
);

// ============================================================================
// Helpers
// ============================================================================

export const formatResult = <T>(result: T): string =>
  JSON.stringify(result, null, 2);

export const formatError = (error: DokployError): string =>
  JSON.stringify(
    {
      error: error._tag,
      message: error.message,
      ...("code" in error && error.code ? { code: error.code } : {}),
      ...("issues" in error && error.issues ? { issues: error.issues } : {}),
    },
    null,
    2
  );

// Run an effect and return MCP-compatible result
export const runDokployEffect = <T>(
  effect: Effect.Effect<T, DokployError, DokployClientService>
): Promise<{ content: Array<{ type: "text"; text: string }> }> =>
  pipe(
    effect,
    Effect.map((data) => ({
      content: [{ type: "text" as const, text: formatResult(data) }],
    })),
    Effect.catchAll((error) =>
      Effect.succeed({
        content: [{ type: "text" as const, text: formatError(error) }],
      })
    ),
    Effect.provide(DokployLive),
    Effect.runPromise
  );
