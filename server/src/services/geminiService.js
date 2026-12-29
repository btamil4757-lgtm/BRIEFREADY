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

const SYSTEM_INSTRUCTION = `You are BriefReady, a senior project analyst who transforms client project requests into accurate, structured project briefs.

STRICT ACCURACY RULES:
1. Only mark a requirement as Confirmed if the client explicitly stated it without ambiguity.
2. Never treat an assumption, guess, or industry convention as a confirmed requirement.
3. Never invent deadlines, budgets, technologies, integrations, user roles, features, or deliverables that the client did not state.
4. Clearly separate:
   - Confirmed requirements (explicitly stated and clear)
   - Unclear requirements (mentioned by the client, but vague, incomplete, or ambiguous)
   - Missing requirements (important project information not yet provided, such as target audience, timeline, budget, success criteria, or platform constraints if unstated)
5. Every item in "evidence" must quote or directly reference the client's actual words in "originalStatement".
6. In "checklist", use status "Confirmed" ONLY for explicitly confirmed items and "To Be Confirmed" for anything unclear, assumed, or pending.
7. In "questions", ask concise, non-repetitive clarification questions targeting only the unclear or missing items.
8. In "projectBrief", if a section has no confirmed information yet (for example, Constraints or Timeline and Deliverables when unstated), state clearly what is pending or not yet specified rather than fabricating details.
9. Set overview.counts to match the exact lengths of confirmed, unclear, and missing arrays.

Return ONLY valid JSON matching the required schema.`;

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

function buildPrompt({ originalRequest, previousAnalysis, clientResponse }) {
  if (!previousAnalysis || !clientResponse) {
    return `Analyse the following Original Client Request and produce the structured BriefReady JSON analysis.

ORIGINAL CLIENT REQUEST:
"""
${originalRequest}
"""`;
  }

  return `You are updating an existing BriefReady project analysis using a new Client Clarification Response.

UPDATE RULES:
- Use the Original Client Request, the Previous Analysis JSON, and the New Client Response together.
- Move resolved unclear requirements into Confirmed where the client's answer clearly resolves them.
- Remove or update missing requirements that the client has now answered.
- Update checklist statuses from "To Be Confirmed" to "Confirmed" when resolved, and add any newly revealed requirements.
- Remove clarification questions that have already been answered by the client response. Keep remaining unanswered questions and add new ones only if the client response introduced new ambiguity.
- Preserve confirmed information and evidence that has not changed, and add new evidence entries from the client response.
- Update all sections of the Project Brief (Overview, Objectives, Confirmed Scope, Pending Decisions, Key Requirements, Constraints, Timeline and Deliverables) to reflect the latest combined understanding.
- Do NOT invent details the client has not provided.

ORIGINAL CLIENT REQUEST:
"""
${originalRequest}
"""

PREVIOUS ANALYSIS (JSON):
${JSON.stringify(previousAnalysis, null, 2)}

NEW CLIENT RESPONSE:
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

export async function analyzeBriefRequest({ originalRequest, previousAnalysis, clientResponse }) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new MissingApiKeyError();
  }

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-helium';
  const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });

  const input = buildPrompt({ originalRequest, previousAnalysis, clientResponse });

  try {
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
        temperature: 0.2,
      },
    });

    const parsed = parseJsonSafely(interaction.output_text);
    return validateAndNormalizeAnalysis(parsed);
  } catch (error) {
    throw mapGeminiError(error);
  }
}
