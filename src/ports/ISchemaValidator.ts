/**
 * Standard Schema v1 structural interface (https://standardschema.dev/).
 * Compatible with Zod v4, Valibot, ArkType, or any custom validator — ZERO vendor imports.
 */
export interface StandardSchemaIssue {
  readonly message: string;
  readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }>;
}

export type StandardSchemaResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<StandardSchemaIssue> };

export interface StandardSchemaV1<Input = unknown, Output = Input> {
  readonly '~standard': {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (
      value: unknown
    ) => StandardSchemaResult<Output> | Promise<StandardSchemaResult<Output>>;
  };
}

export interface SchemaValidationIssue {
  path: string;
  message: string;
}

export type SchemaValidationResult<T> =
  | { ok: true; value: T; issues: [] }
  | { ok: false; issues: SchemaValidationIssue[] };

export interface ISchemaValidator<T = unknown> {
  readonly vendor: string;
  validate(input: unknown): Promise<SchemaValidationResult<T>> | SchemaValidationResult<T>;
}

export function isStandardSchemaV1(value: unknown): value is StandardSchemaV1 {
  if (typeof value !== 'object' && typeof value !== 'function') return false;
  if (value === null) return false;
  const std = (value as Record<string, unknown>)['~standard'];
  return (
    typeof std === 'object' &&
    std !== null &&
    (std as Record<string, unknown>).version === 1 &&
    typeof (std as Record<string, unknown>).validate === 'function'
  );
}
