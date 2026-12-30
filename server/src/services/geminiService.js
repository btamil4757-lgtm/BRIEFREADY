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

CLASSIFICATION & EXTRACTION DEPTH:
1. CONFIRMED (atomic & strictly grounded):
   - Break down the client's explicit statements into individual, atomic confirmed requirements—one per distinct objective, feature, page/section, data display, or constraint. Do NOT merge multiple separate capabilities or pages into one combined bullet.
   - Every Confirmed item must be explicitly stated by the client without ambiguity.
2. UNCLEAR (genuine ambiguities in what was mentioned):
   - Identify requirements or phrases the client explicitly mentioned that are subjective, vague, or underspecified and need clarification before building (for example: subjective design terms like "simple", "modern", or "clean"; unspecified product/content details or fields; or underspecified user workflows like ordering, booking, search, or inquiry handling).
   - A feature can have its existence Confirmed (e.g., "Allow customers to place an order") while its unspecified workflow/details are listed separately under Unclear (e.g., "Order workflow and fulfillment steps").
3. MISSING (essential undecided delivery decisions):
   - Identify distinct, undecided project decisions that are absent from the request and genuinely needed to deliver the explicitly requested scope (such as budget and payment method for commercial/transactional scope, confirmation and notification flow for interactive workflows, domain/hosting/deployment ownership for web/app delivery, or content/branding/media assets when not specified).
   - Do not invent irrelevant or excessive missing items just to inflate counts.
4. EVIDENCE:
   - Every Confirmed and Unclear item must have a corresponding entry in "evidence" with an exact, contiguous supporting quote from the client's actual words in "originalStatement".
5. CHECKLIST:
   - Include each key requirement and pending decision. Use status "Confirmed" ONLY for explicitly confirmed items and "To Be Confirmed" for anything unclear or missing.
6. QUESTIONS:
   - Ask concise, non-repetitive clarification questions targeting the Unclear and Missing items.
7. PROJECT BRIEF:
   - Populate all 7 sections accurately from the request. If a section has no confirmed information yet (for example, Constraints or Timeline and Deliverables when unstated), state clearly what is pending rather than inventing deadlines, budgets, technologies, or features.
8. ACCURACY & DEDUPLICATION:
   - Never treat an assumption or industry convention as Confirmed.
   - Avoid duplicate items across lists.
   - Set overview.counts to match the exact lengths of confirmed, unclear, and missing arrays.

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
        temperature: 0.1,
        ...(model === 'gemini-3.5-flash-lite' ? { thinking_level: 'medium' } : {}),
      },
    });

    const parsed = parseJsonSafely(interaction.output_text);
    return validateAndNormalizeAnalysis(parsed);
  } catch (error) {
    throw mapGeminiError(error);
  }
}
