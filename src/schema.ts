// Effect Schema utilities for MCP
import { Schema, JSONSchema } from "effect";

// Convert Effect Schema to MCP-compatible JSON Schema
export const toMcpSchema = <A, I>(schema: Schema.Schema<A, I>) => {
  const jsonSchema = JSONSchema.make(schema);
  // MCP expects properties at the top level for tool inputs
  if (jsonSchema && typeof jsonSchema === "object" && "properties" in jsonSchema) {
    return jsonSchema.properties as Record<string, unknown>;
  }
  return {};
};

// Common schemas
export const Id = Schema.String.pipe(Schema.minLength(1));
export const OptionalString = Schema.optional(Schema.String);
export const OptionalNumber = Schema.optional(Schema.Number);
export const OptionalBoolean = Schema.optional(Schema.Boolean);
export const NullableString = Schema.optional(Schema.NullOr(Schema.String));

// Re-export Schema for convenience
export { Schema };
