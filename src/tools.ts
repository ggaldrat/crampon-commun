/**
 * Les outils de Crampon, identiques sur téléphone et ordinateur : description
 * donnée au modèle et exécution. Chaque appli fournit le réseau.
 */
import {evaluate, normalizeExpression} from './calc';
import {clockParts, deviceTimeZone} from './clock';
import {formatPages, searchWikipedia, type FetchJson} from './wikipedia';

export type ToolSpec = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

export const TOOL_SPECS: Record<
  'calculate' | 'datetime' | 'wikipedia',
  ToolSpec
> = {
  calculate: {
    name: 'calculate',
    description:
      'Compute a calculation on numbers (arithmetic, percentages, powers, roots). Only for numbers, never for words.',
    parameters: {
      type: 'object',
      properties: {
        expression: {
          type: 'string',
          description:
            'Mathematical expression to evaluate (e.g., "2^10", "sqrt(144)", "35% of 240").',
        },
        precision: {
          type: 'number',
          description: 'Number of significant digits (default: 10).',
        },
      },
      required: ['expression'],
    },
  },
  datetime: {
    name: 'datetime',
    description:
      'Get the current date and time in a given place. Only for questions about the time or date.',
    parameters: {
      type: 'object',
      properties: {
        timezone: {
          type: 'string',
          description:
            'Optional IANA timezone (e.g. "Asia/Tokyo"). Use the canonical zone for the country (Germany → "Europe/Berlin"). Omit to get device time.',
        },
      },
    },
  },
  wikipedia: {
    name: 'wikipedia',
    description:
      'Look up a fact on Wikipedia: a known person, place, event, work or concept, or how something works. Returns the introduction of the best matching articles. Not for chatting, writing, or what the user says about themselves.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description:
            'What to look up, in the language of the question (e.g. "Napoléon Ier", "pompe centrifuge").',
        },
      },
      required: ['query'],
    },
  },
};

/** `text` est ce que lit le modèle, dans les deux cas. */
export type ToolOutput =
  | {ok: true; text: string; links?: string[]}
  | {ok: false; text: string; error: string};

const fail = (text: string, error = text): ToolOutput => ({
  ok: false,
  text,
  error,
});

export function runCalculate(args: Record<string, unknown>): ToolOutput {
  const expression =
    typeof args?.expression === 'string' ? args.expression : '';
  if (!expression)
    return fail(
      'calculate: missing or empty "expression" argument',
      'expression argument is required and must be a non-empty string',
    );
  const precision =
    typeof args.precision === 'number' &&
    args.precision >= 1 &&
    args.precision <= 21
      ? Math.round(args.precision)
      : 10;
  try {
    const v = evaluate(expression);
    return {
      ok: true,
      text: `${normalizeExpression(expression)} = ${parseFloat(v.toPrecision(precision))}`,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const words = /[a-z]{3,}/i.test(
      expression.replace(
        /\b(sqrt|sin|cos|tan|log|ln|exp|abs|round|floor|ceil|min|max|pi|e)\b/gi,
        '',
      ),
    );
    return fail(
      `calculate: failed to evaluate "${expression}"`,
      words
        ? `${msg}. This tool only computes numbers; answer the user directly, without it.`
        : msg,
    );
  }
}

export function runDatetime(
  args: Record<string, unknown>,
  now = new Date(),
): ToolOutput {
  const tz =
    typeof args?.timezone === 'string' && args.timezone
      ? args.timezone
      : deviceTimeZone();
  try {
    const {weekday, day, time, seconds} = clockParts(tz, now);
    return {ok: true, text: `${weekday} ${day}T${time}:${seconds} (${tz})`};
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return fail(
      `datetime: ${msg}. If you can recover using correct arguments, retry. Otherwise, give up.`,
      msg,
    );
  }
}

export async function runWikipedia(
  args: Record<string, unknown>,
  opts: {fetchJson: FetchJson; locale: string; signal?: AbortSignal},
): Promise<ToolOutput> {
  const query = typeof args?.query === 'string' ? args.query.trim() : '';
  if (!query)
    return fail(
      'wikipedia: missing or empty "query" argument',
      'query argument is required and must be a non-empty string',
    );
  try {
    const pages = await searchWikipedia(query, opts);
    if (pages.length === 0)
      return {
        ok: true,
        text: `wikipedia: no article found for "${query}". Say you could not find it rather than guessing.`,
      };
    return {
      ok: true,
      text: formatPages(pages),
      links: pages.map(p => p.url).filter((u): u is string => !!u),
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return fail(`wikipedia: ${msg}`, msg);
  }
}
