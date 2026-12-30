import { Router } from 'express';
import { AppError, ValidationError } from '../errors/AppError.js';
import { analyzeBriefRequest } from '../services/geminiService.js';

const router = Router();

function getAnalysisInput(body = {}) {
  const { originalRequest } = body;
  if (typeof originalRequest !== 'string' || !originalRequest.trim()) {
    throw new ValidationError('Please enter an Original Client Request before analysing.');
  }

  const trimmedRequest = originalRequest.trim();
  return {
    originalRequest: trimmedRequest,
    sourceTurns: [{ source: 'Request v1', text: trimmedRequest }],
  };
}

function getResponseInput(body = {}) {
  const { originalRequest, previousAnalysis, clientResponse, sourceTurns = [] } = body;
  if (typeof originalRequest !== 'string' || !originalRequest.trim()) {
    throw new ValidationError('Original Client Request is required before submitting a client response.');
  }
  if (!previousAnalysis || typeof previousAnalysis !== 'object') {
    throw new ValidationError('Please analyse the Original Client Request before submitting a client response.');
  }
  if (!Array.isArray(previousAnalysis.requirements)) {
    throw new ValidationError('The previous analysis is incomplete. Please re-analyse the request.');
  }
  if (typeof clientResponse !== 'string' || !clientResponse.trim()) {
    throw new ValidationError('Please enter a Client Response before submitting.');
  }
  if (Object.hasOwn(body, 'sourceTurns') && !Array.isArray(sourceTurns)) {
    throw new ValidationError('The saved request and client reply sources are invalid. Please re-analyse the request.');
  }

  const trimmedRequest = originalRequest.trim();
  const trimmedResponse = clientResponse.trim();
  const priorTurns = Array.isArray(sourceTurns) && sourceTurns.length
    ? sourceTurns
    : [{ source: 'Request v1', text: trimmedRequest }];

  if (
    !Array.isArray(priorTurns) ||
    priorTurns.length > 19 ||
    priorTurns[0]?.source !== 'Request v1' ||
    priorTurns[0]?.text !== trimmedRequest ||
    priorTurns.some(
      (turn, index) =>
        !turn ||
        typeof turn.text !== 'string' ||
        !turn.text.trim() ||
        turn.source !== (index === 0 ? 'Request v1' : `Client Reply v${index + 1}`),
    )
  ) {
    throw new ValidationError('The saved request and client reply sources are invalid. Please re-analyse the request.');
  }

  return {
    originalRequest: trimmedRequest,
    previousAnalysis,
    clientResponse: trimmedResponse,
    sourceTurns: [
      ...priorTurns,
      {
        source: `Client Reply v${priorTurns.length + 1}`,
        text: trimmedResponse,
      },
    ],
  };
}

function streamAnalysis(createInput) {
  return async (req, res, next) => {
    let input;
    try {
      input = createInput(req.body ?? {});
    } catch (error) {
      next(error);
      return;
    }

    res.status(200).set({
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders();
    const send = (event) => {
      if (!res.writableEnded) res.write(`${JSON.stringify(event)}\n`);
    };

    try {
      const analysis = await analyzeBriefRequest({
        ...input,
        onProgress: (stage) => send({ type: 'progress', stage }),
      });
      send({ type: 'complete', analysis });
      res.end();
    } catch (error) {
      if (!(error instanceof AppError)) console.error('Analysis stream failed:', error);
      send({
        type: 'error',
        error:
          error instanceof AppError
            ? error.message
            : 'An unexpected error occurred while analysing the request.',
      });
      res.end();
    }
  };
}

router.post('/analyze', async (req, res, next) => {
  try {
    const analysis = await analyzeBriefRequest(getAnalysisInput(req.body ?? {}));
    res.json({ analysis });
  } catch (error) {
    next(error);
  }
});

router.post('/analyze/stream', streamAnalysis(getAnalysisInput));

router.post('/respond', async (req, res, next) => {
  try {
    const analysis = await analyzeBriefRequest(getResponseInput(req.body ?? {}));
    res.json({ analysis });
  } catch (error) {
    next(error);
  }
});

router.post('/respond/stream', streamAnalysis(getResponseInput));

export default router;
