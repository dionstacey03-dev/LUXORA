const TRANSIENT_STATUS_CODES = new Set([408, 429, 500, 502, 503, 504]);
const TRANSIENT_ERROR_CODES = new Set([
  'RESOURCE_EXHAUSTED',
  'UNAVAILABLE',
  'INTERNAL',
  'DEADLINE_EXCEEDED',
]);

function getStatus(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const candidate = error as { status?: unknown; statusCode?: unknown; code?: unknown };
  const status = Number(candidate.status ?? candidate.statusCode);
  if (Number.isFinite(status) && status > 0) return status;
  const code = String(candidate.code ?? '');
  const match = code.match(/\b(408|429|500|502|503|504)\b/);
  return match ? Number(match[1]) : undefined;
}

function isTransientGeminiError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { message?: unknown; code?: unknown };
  const status = getStatus(error);
  const code = String(candidate.code ?? '');
  const message = String(candidate.message ?? '');
  return (
    (status !== undefined && TRANSIENT_STATUS_CODES.has(status)) ||
    TRANSIENT_ERROR_CODES.has(code) ||
    /RESOURCE_EXHAUSTED|UNAVAILABLE|temporarily unavailable|high demand/i.test(message)
  );
}

export interface GeminiFallbackOptions {
  delayMs?: number;
  wait?: (milliseconds: number) => Promise<void>;
}

/**
 * Tries the preferred Gemini model twice for transient service failures, then
 * moves to the next configured model. Non-transient errors (for example an
 * invalid API key) are surfaced immediately instead of being hidden.
 */
export async function generateWithModelFallback<T>(
  generate: (model: string) => Promise<T>,
  models: string[],
  options: GeminiFallbackOptions = {},
): Promise<T> {
  if (models.length === 0) throw new Error('At least one Gemini model must be configured.');

  const delayMs = Math.max(0, options.delayMs ?? 350);
  const wait = options.wait ?? ((milliseconds: number) =>
    new Promise<void>((resolve) => setTimeout(resolve, milliseconds)));

  let lastError: unknown;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        return await generate(model);
      } catch (error) {
        lastError = error;
        if (!isTransientGeminiError(error)) throw error;
        if (attempt === 0 && delayMs > 0) await wait(delayMs);
      }
    }
  }

  throw lastError ?? new Error('Gemini generation failed.');
}
