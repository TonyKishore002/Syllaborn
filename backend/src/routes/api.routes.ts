import { Router, Request, Response } from 'express';
import { analyzeRequestSchema, generateGameRequestSchema } from '../schemas/syllabus.schema.js';
import {
  aiService,
  AICredentialError,
  InsufficientSyllabusContentError,
  redactSensitiveTokens,
} from '../services/ai.service.js';

export const apiRouter = Router();

// Health check endpoint
apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'Syllaborn AI Backend',
    serverTime: new Date().toISOString(),
    aiConfigured: aiService.isConfigured(),
    provider: aiService.getProvider(),
    model: aiService.getModelName(),
  });
});

// Analyze syllabus endpoint (uses backend environment variables only)
apiRouter.post('/analyze-syllabus', async (req: Request, res: Response) => {
  try {
    const parseResult = analyzeRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      const errorMsg = parseResult.error.issues
        .map((i) => `${i.path.join('.')}: ${i.message}`)
        .join('; ');
      res.status(400).json({
        error: 'Validation Error',
        message: errorMsg,
      });
      return;
    }

    if (!aiService.isConfigured()) {
      res.status(503).json({
        error: 'AI Service Unavailable',
        message:
          'Server AI API key is not configured (set GEMINI_API_KEY or OPENAI_API_KEY in backend environment). You can add your course and quests manually.',
      });
      return;
    }

    const { text, options } = parseResult.data;
    const extractedData = await aiService.analyzeSyllabus(text, undefined, options?.questionCount);
    res.json({
      success: true,
      data: extractedData,
    });
  } catch (err: unknown) {
    if (err instanceof InsufficientSyllabusContentError) {
      res.status(422).json({
        error: 'Insufficient Syllabus Content',
        message: err.message,
      });
      return;
    }
    if (err instanceof AICredentialError) {
      console.error(`AI credential failure [${err.code}]: ${err.message}`);
      res.status(err.statusCode).json({
        error: 'AI Credential Error',
        code: err.code,
        message: err.message,
      });
      return;
    }
    const rawMessage = err instanceof Error ? err.message : 'An unexpected error occurred during syllabus analysis.';
    const message = redactSensitiveTokens(rawMessage);
    console.error('Error analyzing syllabus:', message);
    res.status(500).json({
      error: 'Analysis Failed',
      message,
    });
  }
});

// Generate game for topic on demand (uses backend environment variables only)
apiRouter.post('/generate-game', async (req: Request, res: Response) => {
  try {
    const parseResult = generateGameRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      const errorMsg = parseResult.error.issues
        .map((i) => `${i.path.join('.')}: ${i.message}`)
        .join('; ');
      res.status(400).json({
        error: 'Validation Error',
        message: errorMsg,
      });
      return;
    }

    if (!aiService.isConfigured()) {
      res.status(503).json({
        error: 'AI Service Unavailable',
        message:
          'Server AI API key is not configured (set GEMINI_API_KEY or OPENAI_API_KEY in backend environment). Please create questions manually.',
      });
      return;
    }

    const gameConfig = await aiService.generateGameForTopic(parseResult.data);
    res.json({
      success: true,
      data: gameConfig,
    });
  } catch (err: unknown) {
    if (err instanceof InsufficientSyllabusContentError) {
      res.status(422).json({
        error: 'Insufficient Syllabus Content',
        message: err.message,
      });
      return;
    }
    if (err instanceof AICredentialError) {
      console.error(`AI credential failure [${err.code}]: ${err.message}`);
      res.status(err.statusCode).json({
        error: 'AI Credential Error',
        code: err.code,
        message: err.message,
      });
      return;
    }
    const rawMessage = err instanceof Error ? err.message : 'Failed to generate game content for the topic.';
    const message = redactSensitiveTokens(rawMessage);
    console.error('Error generating game:', message);
    res.status(500).json({
      error: 'Game Generation Failed',
      message,
    });
  }
});
