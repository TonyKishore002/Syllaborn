import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  AIService,
  AICredentialError,
  classifyAIProviderError,
  redactSensitiveTokens,
  aiService,
} from '../../backend/src/services/ai.service.ts';
import app from '../../backend/src/server.ts';

function requestApp(
  method: string,
  path: string,
  body?: unknown
): Promise<{ status: number; json: any }> {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        server.close();
        return reject(new Error('Invalid server address'));
      }
      try {
        const res = await fetch(`http://127.0.0.1:${address.port}${path}`, {
          method,
          headers: body ? { 'Content-Type': 'application/json' } : undefined,
          body: body ? JSON.stringify(body) : undefined,
        });
        const text = await res.text();
        let json: any = text;
        try {
          json = JSON.parse(text);
        } catch {
          // leave as plain text
        }
        server.close(() => resolve({ status: res.status, json }));
      } catch (err) {
        server.close(() => reject(err));
      }
    });
  });
}

describe('Backend AI Credentials & Auth Error Handling', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('uses backend GEMINI_API_KEY exclusively and ignores legacy GOOGLE_API_KEY or service accounts', () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    process.env.GOOGLE_API_KEY = 'AIzaLegacyShouldBeIgnored1234567890';
    process.env.GOOGLE_APPLICATION_CREDENTIALS = 'C:\\nonexistent\\disabled-sa.json';

    const isolatedService = new AIService();
    expect(isolatedService.isConfigured()).toBe(false);
    expect(isolatedService.getProvider()).toBe('none');

    process.env.GEMINI_API_KEY = 'AQ.TestValidFormatKeyExample123456';
    expect(isolatedService.isConfigured()).toBe(true);
    expect(isolatedService.getProvider()).toBe('gemini');
  });

  it('classifies 401 ACCOUNT_STATE_INVALID bound service account errors cleanly', () => {
    const err = Object.assign(
      new Error('401 ACCOUNT_STATE_INVALID: The bound service account is deleted or disabled.'),
      { status: 401 }
    );

    const classified = classifyAIProviderError(err, 'gemini');
    expect(classified).toBeInstanceOf(AICredentialError);
    expect(classified?.statusCode).toBe(401);
    expect(classified?.code).toBe('ACCOUNT_STATE_INVALID');
    expect(classified?.message).toContain('GEMINI_API_KEY');
    expect(classified?.message).toContain('backend/.env');
  });

  it('classifies invalid API key and permission denied errors cleanly without leaking tokens', () => {
    const rawMsg =
      'API_KEY_INVALID for key AQ.Ab8RN6SecretSampleToken987654321 and AIzaSyFakeToken9999999999999';
    expect(redactSensitiveTokens(rawMsg)).not.toContain('AQ.Ab8RN6SecretSampleToken987654321');
    expect(redactSensitiveTokens(rawMsg)).not.toContain('AIzaSyFakeToken9999999999999');

    const badKey = classifyAIProviderError(new Error('API key not valid'), 'gemini');
    expect(badKey?.statusCode).toBe(401);
    expect(badKey?.code).toBe('API_KEY_INVALID');

    const denied = classifyAIProviderError(
      Object.assign(new Error('PERMISSION_DENIED'), { status: 403 }),
      'gemini'
    );
    expect(denied?.statusCode).toBe(403);
    expect(denied?.code).toBe('PERMISSION_DENIED');
  });

  it('returns HTTP 401 AI Credential Error JSON from /api/analyze-syllabus and /api/generate-game on ACCOUNT_STATE_INVALID', async () => {
    process.env.GEMINI_API_KEY = 'AQ.TestMockActiveForRouteCheck123';

    vi.spyOn(aiService, 'analyzeSyllabus').mockRejectedValueOnce(
      new AICredentialError(
        'Gemini API authentication failed (401 ACCOUNT_STATE_INVALID): the Google account or bound service account for this key is deleted or disabled.',
        401,
        'ACCOUNT_STATE_INVALID'
      )
    );

    const analyzeRes = await requestApp('POST', '/api/analyze-syllabus', {
      text: 'CS-201 Data Structures and Algorithms syllabus covering trees, graphs, sorting, and midterm.',
    });
    expect(analyzeRes.status).toBe(401);
    expect(analyzeRes.json.error).toBe('AI Credential Error');
    expect(analyzeRes.json.code).toBe('ACCOUNT_STATE_INVALID');
    expect(analyzeRes.json.message).toContain('ACCOUNT_STATE_INVALID');

    vi.spyOn(aiService, 'generateGameForTopic').mockRejectedValueOnce(
      new AICredentialError(
        'Gemini API authentication failed (401 ACCOUNT_STATE_INVALID): the Google account or bound service account for this key is deleted or disabled.',
        401,
        'ACCOUNT_STATE_INVALID'
      )
    );

    const genRes = await requestApp('POST', '/api/generate-game', {
      topicTitle: 'Binary Search Trees',
      syllabusExcerpt: 'Balanced BSTs, AVL rotations, and logarithmic search complexity.',
    });
    expect(genRes.status).toBe(401);
    expect(genRes.json.error).toBe('AI Credential Error');
    expect(genRes.json.code).toBe('ACCOUNT_STATE_INVALID');
  });
});
