import type {
  ISchemaValidator,
  SchemaValidationIssue,
  SchemaValidationResult,
  StandardSchemaV1,
} from '../../ports/ISchemaValidator.js';

function formatPath(path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }>): string {
  if (!path || path.length === 0) return '';
  return path
    .map((segment) => (typeof segment === 'object' && segment !== null && 'key' in segment ? String(segment.key) : String(segment)))
    .join('.');
}

/**
 * Accepts ANY Standard Schema v1 library (Zod v4, Valibot, ArkType, Effect Schema, or custom)
 * with ZERO direct dependency on any of them.
 */
export class StandardSchemaAdapter<TOutput = unknown> implements ISchemaValidator<TOutput> {
  readonly vendor: string;
  private readonly schema: StandardSchemaV1<unknown, TOutput>;

  constructor(schema: StandardSchemaV1<unknown, TOutput>) {
    this.schema = schema;
    this.vendor = schema['~standard'].vendor;
  }

  async validate(input: unknown): Promise<SchemaValidationResult<TOutput>> {
    const result = await this.schema['~standard'].validate(input);
    if (!result.issues) {
      return { ok: true, value: result.value, issues: [] };
    }
    const issues: SchemaValidationIssue[] = result.issues.map((issue) => ({
      path: formatPath(issue.path),
      message: issue.message,
    }));
    return { ok: false, issues };
  }
}
