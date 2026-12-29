import { Router } from 'express';
import { ValidationError } from '../errors/AppError.js';
import { analyzeBriefRequest } from '../services/geminiService.js';

const router = Router();

router.post('/analyze', async (req, res, next) => {
  try {
    const { originalRequest } = req.body ?? {};
    if (typeof originalRequest !== 'string' || !originalRequest.trim()) {
      throw new ValidationError('Please enter an Original Client Request before analysing.');
    }

    const analysis = await analyzeBriefRequest({
      originalRequest: originalRequest.trim(),
    });

    res.json({ analysis });
  } catch (error) {
    next(error);
  }
});

router.post('/respond', async (req, res, next) => {
  try {
    const { originalRequest, previousAnalysis, clientResponse } = req.body ?? {};

    if (typeof originalRequest !== 'string' || !originalRequest.trim()) {
      throw new ValidationError('Original Client Request is required before submitting a client response.');
    }

    if (!previousAnalysis || typeof previousAnalysis !== 'object') {
      throw new ValidationError('Please analyse the Original Client Request before submitting a client response.');
    }

    if (typeof clientResponse !== 'string' || !clientResponse.trim()) {
      throw new ValidationError('Please enter a Client Response before submitting.');
    }

    const analysis = await analyzeBriefRequest({
      originalRequest: originalRequest.trim(),
      previousAnalysis,
      clientResponse: clientResponse.trim(),
    });

    res.json({ analysis });
  } catch (error) {
    next(error);
  }
});

export default router;
