import { GoogleGenAI } from '@google/genai';
import {
  AppError,
  InvalidAIResponseError,
  MissingApiKeyError,
} from '../errors/AppError.js';
import {
  BRIEF_ANALYSIS_SCHEMA,
  validateAndNormalizeAnalysis,
} from '../schema/briefSchema.js';

const SYSTEM_INSTRUCTION = `You are BriefReady, an accurate project analyst. Return only JSON matching the schema.

ACCURACY:
- Confirmed means explicitly stated and unambiguous. Every Confirmed item must include an exact, contiguous quote from its named source.
- Unclear means the client explicitly mentioned it, but left it ambiguous. Include an exact quote and source.
- Missing means a decision is strictly necessary to deliver the explicitly requested scope. Anchor it to an exact quote from that scope and start the rationale with "Required to deliver..." explaining the direct dependency. Never list routine, optional, industry-standard, or unrelated details as Missing.
- Put optional ideas only under Suggested / Unconfirmed. They are never requirements, questions, pending decisions, or confirmed scope.
- Use only the supplied source labels. Preserve existing confirmed items across replies. Change one to Unclear only when the latest reply directly conflicts; include the latest exact quote and a concise statusReason.
- Do not infer features, platforms, integrations, roles, budgets, or deliverables. Do not duplicate items.
- Use categories Objective, Feature, Content, Design, Technical, Timeline, Deliverable, Constraint, or Other. Return at most 12 relevant requirements and 6 concise questions.
- Ask questions only about explicitly requested but unclear details or truly necessary Missing decisions.`;

function parseJsonSafely(text) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new InvalidAIResponseError('Gemini returned an empty response.');
  }

  const trimmed = text.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    throw new InvalidAIResponseError('Gemini response could not be parsed as valid JSON.');
  }
}

function buildPrompt({ originalRequest, previousAnalysis, clientResponse, sourceTurns }) {
  if (!previousAnalysis || !clientResponse) {
    return `Analyze the Original Client Request (source Request v1). Extract only supported requirements, exact quotes, and necessary decisions.

Request v1:
"""
${originalRequest}
"""`;
  }

  const compactPreviousAnalysis = {
    requirements: Array.isArray(previousAnalysis.requirements)
      ? previousAnalysis.requirements
      : [],
    questions: Array.isArray(previousAnalysis.questions) ? previousAnalysis.questions : [],
  };
  const latestSource = sourceTurns[sourceTurns.length - 1]?.source || 'Client Reply v2';

  return `Update the analysis using the prior structured result and only the latest reply. Keep existing confirmed requirements unless the latest reply directly contradicts them. Cite new facts from the latest reply; cite retained facts from their existing source.

Prior analysis:
${JSON.stringify(compactPreviousAnalysis)}

Latest source label: ${latestSource}
Latest client reply:
"""
${clientResponse}
"""`;
}

function mapGeminiError(error) {
  if (error instanceof AppError) {
    return error;
  }

  const status = error?.status || error?.statusCode;
  const message = error?.message || 'Unexpected error communicating with Gemini API.';

  if (status === 401 || status === 403 || /api key/i.test(message)) {
    return new AppError(
      'Gemini API authentication failed. Please verify GEMINI_API_KEY in server/.env.',
      401,
      'GEMINI_AUTH_ERROR',
    );
  }

  if (status === 429) {
    return new AppError(
      'Gemini API rate limit reached. Please wait a moment and try again.',
      429,
      'GEMINI_RATE_LIMIT',
    );
  }

  if (error?.code === 'ENOTFOUND' || error?.code === 'ECONNREFUSED' || /fetch failed|network/i.test(message)) {
    return new AppError(
      'Unable to reach the Gemini API due to a network error. Please check your internet connection.',
      503,
      'GEMINI_NETWORK_ERROR',
    );
  }

  return new AppError(
    `Gemini analysis failed: ${message}`,
    502,
    'GEMINI_UPSTREAM_ERROR',
  );
}

export async function analyzeBriefRequest({
  originalRequest,
  previousAnalysis,
  clientResponse,
  sourceTurns,
  onProgress = () => {},
}) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new MissingApiKeyError();
  }

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-helium';
  const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
  const turns =
    sourceTurns?.length > 0
      ? sourceTurns
      : [{ source: 'Request v1', text: originalRequest }];
  const latestSource = turns[turns.length - 1].source;
  const input = buildPrompt({
    originalRequest,
    previousAnalysis,
    clientResponse,
    sourceTurns: turns,
  });

  try {
    onProgress('extracting');
    const interaction = await ai.interactions.create({
      model,
      input,
      system_instruction: SYSTEM_INSTRUCTION,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: BRIEF_ANALYSIS_SCHEMA,
      },
      store: false,
      generation_config: {
        temperature: 0.1,
      },
    });

    onProgress('checking');
    if (!interaction.output_text?.trim()) {
      const errorDetails = interaction.errors
        ?.map((item) => item?.message || item?.code)
        .filter(Boolean)
        .join('; ');
      throw new InvalidAIResponseError(
        `Gemini returned no analysis text (status: ${interaction.status || 'unknown'}${
          errorDetails ? `; ${errorDetails}` : ''
        }).`,
      );
    }

    const parsed = parseJsonSafely(interaction.output_text);
    return validateAndNormalizeAnalysis(parsed, {
      sourceTurns: turns,
      previousAnalysis,
      latestSource,
      onProgress,
    });
  } catch (error) {
    throw mapGeminiError(error);
  }
}
