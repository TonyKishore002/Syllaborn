import { GoogleGenAI } from '@google/genai';
import OpenAI from 'openai';
import {
  syllabusExtractionResponseSchema,
  SyllabusExtractionResponse,
  questGameConfigSchema,
  QuestGameConfig,
  GenerateGameRequest,
  gameQuestionSchema,
  GameQuestion,
} from '../schemas/syllabus.schema.js';

export class InsufficientSyllabusContentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InsufficientSyllabusContentError';
  }
}

export type AICredentialErrorCode =
  | 'ACCOUNT_STATE_INVALID'
  | 'API_KEY_INVALID'
  | 'PERMISSION_DENIED'
  | 'AI_AUTH_ERROR';

export class AICredentialError extends Error {
  public readonly statusCode: number;
  public readonly code: AICredentialErrorCode;

  constructor(
    message: string,
    statusCode: number = 401,
    code: AICredentialErrorCode = 'AI_AUTH_ERROR'
  ) {
    super(message);
    this.name = 'AICredentialError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

const SENSITIVE_KEY_PATTERN = /(AQ\.[A-Za-z0-9_-]{12,}|AIza[0-9A-Za-z_-]{16,}|sk-[A-Za-z0-9_-]{12,})/g;

export function redactSensitiveTokens(text: string): string {
  return text.replace(SENSITIVE_KEY_PATTERN, '[REDACTED_API_KEY]');
}

function extractHttpStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const record = err as Record<string, unknown>;
  if (typeof record.status === 'number') return record.status;
  if (typeof record.statusCode === 'number') return record.statusCode;
  if (record.cause && typeof record.cause === 'object') {
    const causeRecord = record.cause as Record<string, unknown>;
    if (typeof causeRecord.status === 'number') return causeRecord.status;
  }
  return undefined;
}

/**
 * Classifies provider authentication / credential errors (such as 401 ACCOUNT_STATE_INVALID)
 * into actionable, secret-safe HTTP errors.
 */
export function classifyAIProviderError(
  err: unknown,
  provider: 'gemini' | 'openai' | 'none'
): AICredentialError | null {
  const status = extractHttpStatus(err);
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');
  const lower = rawMessage.toLowerCase();

  if (
    lower.includes('account_state_invalid') ||
    lower.includes('bound service account') ||
    lower.includes('service account is deleted or disabled') ||
    lower.includes('service account has been deleted')
  ) {
    return new AICredentialError(
      'Gemini API authentication failed (401 ACCOUNT_STATE_INVALID): the Google account or bound service account for this key is deleted or disabled. Generate a fresh active Gemini API key in Google AI Studio, set GEMINI_API_KEY in backend/.env, and restart the backend.',
      401,
      'ACCOUNT_STATE_INVALID'
    );
  }

  if (
    status === 401 ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('api key expired') ||
    lower.includes('invalid_api_key') ||
    lower.includes('unauthenticated') ||
    lower.includes('incorrect api key')
  ) {
    const label = provider === 'openai' ? 'OPENAI_API_KEY' : 'GEMINI_API_KEY';
    const consoleName = provider === 'openai' ? 'OpenAI' : 'Google AI Studio';
    return new AICredentialError(
      `AI authentication failed (401 Unauthorized): ${label} was rejected. Check that ${label} in backend/.env is active and valid in ${consoleName}, then restart the backend.`,
      401,
      'API_KEY_INVALID'
    );
  }

  if (
    status === 403 ||
    lower.includes('permission_denied') ||
    lower.includes('consumer_suspended') ||
    lower.includes('billing_disabled')
  ) {
    const label = provider === 'openai' ? 'OPENAI_API_KEY' : 'GEMINI_API_KEY';
    return new AICredentialError(
      `AI access denied (403 Permission Denied): verify that ${label} is enabled for an active project and quota tier.`,
      403,
      'PERMISSION_DENIED'
    );
  }

  return null;
}

const PLACEHOLDER_KEYS = [
  'your_gemini_api_key_here',
  'your_openai_api_key_here',
  'replace_me',
  'changeme',
];

export class AIService {
  private geminiClient: GoogleGenAI | null = null;
  private openAiClient: OpenAI | null = null;
  private provider: 'gemini' | 'openai' | 'none' = 'none';
  private model: string = '';
  private activeEnvKey: string = '';

  constructor() {
    this.syncClientFromEnv();
  }

  private getValidEnvVar(val: string | undefined, placeholders: string[] = PLACEHOLDER_KEYS): string | null {
    if (!val) return null;
    const trimmed = val.trim();
    if (!trimmed || placeholders.includes(trimmed)) return null;
    return trimmed;
  }

  private syncClientFromEnv(): void {
    // Scrub legacy service-account / Vertex / outdated GOOGLE_API_KEY overrides so Gemini strictly uses GEMINI_API_KEY
    delete process.env.GOOGLE_API_KEY;
    delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
    delete process.env.GOOGLE_GENAI_USE_VERTEXAI;
    delete process.env.GOOGLE_GENAI_USE_ENTERPRISE;

    // Strictly use backend-only GEMINI_API_KEY
    const geminiKey = this.getValidEnvVar(process.env.GEMINI_API_KEY);
    const openAiKey = this.getValidEnvVar(process.env.OPENAI_API_KEY);

    if (geminiKey) {
      const nextModel = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
      if (this.provider !== 'gemini' || this.activeEnvKey !== geminiKey) {
        this.geminiClient = new GoogleGenAI({
          apiKey: geminiKey,
          vertexai: false,
        });
        this.openAiClient = null;
        this.provider = 'gemini';
        this.activeEnvKey = geminiKey;
      }
      this.model = nextModel;
    } else if (openAiKey) {
      const nextModel = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
      if (this.provider !== 'openai' || this.activeEnvKey !== openAiKey) {
        this.openAiClient = new OpenAI({ apiKey: openAiKey });
        this.geminiClient = null;
        this.provider = 'openai';
        this.activeEnvKey = openAiKey;
      }
      this.model = nextModel;
    } else {
      this.geminiClient = null;
      this.openAiClient = null;
      this.provider = 'none';
      this.model = 'unconfigured';
      this.activeEnvKey = '';
    }
  }

  private async callModelJson(
    systemInstruction: string,
    userPrompt: string,
    activeModel: string,
    temperature: number
  ): Promise<string | null> {
    try {
      if (this.provider === 'gemini' && this.geminiClient) {
        const response = await this.geminiClient.models.generateContent({
          model: activeModel,
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            temperature,
          },
        });
        return response.text || null;
      }

      if (this.provider === 'openai' && this.openAiClient) {
        const completion = await this.openAiClient.chat.completions.create({
          model: activeModel,
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: userPrompt },
          ],
          response_format: { type: 'json_object' },
          temperature,
        });
        return completion.choices[0]?.message?.content || null;
      }
    } catch (err: unknown) {
      const credentialErr = classifyAIProviderError(err, this.provider);
      if (credentialErr) {
        throw credentialErr;
      }
      const fallbackMsg =
        err instanceof Error && err.message
          ? redactSensitiveTokens(err.message)
          : 'AI service request failed unexpectedly.';
      throw new Error(fallbackMsg);
    }

    return null;
  }

  public isConfigured(): boolean {
    this.syncClientFromEnv();
    return this.provider !== 'none';
  }

  public getProvider(): string {
    this.syncClientFromEnv();
    return this.provider;
  }

  public getModelName(): string {
    this.syncClientFromEnv();
    return this.model;
  }

  public async analyzeSyllabus(
    text: string,
    customModel?: string,
    questionCount?: number
  ): Promise<SyllabusExtractionResponse> {
    this.syncClientFromEnv();
    if (this.provider === 'none') {
      throw new Error(
        'AI service is not configured on the backend. Set GEMINI_API_KEY or OPENAI_API_KEY in backend environment variables.'
      );
    }

    const activeModel = customModel || this.model;
    const targetQuestionCount = Math.min(
      20,
      Math.max(5, Math.round(typeof questionCount === 'number' && Number.isFinite(questionCount) ? questionCount : 10))
    );

    const systemPrompt = `You are an expert academic syllabus analyzer for university courses.
Your job is to extract real structured course, unit, topic, grading, and assessment information from uploaded course syllabus text and create syllabus-grounded multiple-choice questions for Syllaborn's interactive runner checkpoints ("car-game" and "temple-run").

STRICT GROUNDING RULES:
1. NO INVENTED CONTENT: ONLY extract courses, course codes, instructor names, semesters, units, topics, grading categories, due dates, weights, and policies that are explicitly supported by the uploaded syllabus text. Leave fields null or omit them if missing in the document; never invent placeholder course codes, fake dates, or fake weights.
2. COURSE -> REGION: Extract course_name, course_code, instructor_name, semester, and create an atmospheric RPG "region_name" based directly on the real course subject.
3. UNITS -> LOCATIONS & TOPICS -> QUESTS:
   Extract the real units/modules/weeks taught in the syllabus into "units".
   For each topic:
   - "title": Exact or clean topic title from the syllabus.
   - "quest_title": Engaging RPG quest title grounded in that real syllabus topic.
   - "description": 1-2 sentence academic summary grounded in the syllabus text.
   - "game_mode": "car-game" | "temple-run" (choose "temple-run" for high-intensity survival/algorithm/deep-analysis topics and "car-game" for rapid sprint concept drills).
   - "difficulty": "easy" | "medium" | "hard".
   - "questions": Array of ${targetQuestionCount} challenging multiple-choice questions (within the 5 to 20 question user setting) grounded directly in the specific concepts, definitions, comparisons, mechanisms, readings, or scenarios covered by that topic in the uploaded syllabus (if the syllabus text supports fewer distinct concepts, generate as many well-grounded questions as truly supported without inventing outside facts).
     * Each question MUST include:
       - "id": unique string
       - "question": Clear academic question testing real concepts from this syllabus topic
       - "options": Array of 4 distinct, plausible choices (1 clearly correct, 3 plausible distractors)
       - "correctAnswerIndex": Integer (0, 1, 2, or 3)
       - "explanation": Concise explanation referencing the academic concept
       - "hint": Helpful clue without revealing the answer
4. ASSESSMENTS -> BOSS FIGHTS:
   Extract all real midterms, final exams, quizzes, projects, and assignments stated in the syllabus into "assessments" and "milestones".
   For EVERY assessment:
   - "title": Clean title from syllabus.
   - "boss_name": Thematic boss title for that assessment.
   - "type": "midterm" | "final_exam" | "quiz" | "project" | "assignment" | "lab" | "presentation" | "reading" | "other"
   - "weight_percent": Numeric percentage if stated in syllabus, else null.
   - "due_date": "YYYY-MM-DD" if stated in syllabus, else null.
   - "boss_hp": weight_percent * 10 (or null if weight_percent is null).
   - "evidence": Short verbatim quote from the syllabus supporting this assessment.
   - "questions": Array of ${targetQuestionCount} exam-level questions spanning the syllabus topics associated with this assessment.
5. INSUFFICIENT / NON-SYLLABUS INPUT:
   If the uploaded text is NOT a course syllabus or does not contain identifiable course topics or assessments, DO NOT invent fake units, topics, or generic questions. Return empty "units": [], empty "assessments": [], empty "milestones": [], and explain what is missing inside "warnings".

OUTPUT JSON FORMAT:
{
  "course_name": string | null,
  "course_code": string | null,
  "instructor_name": string | null,
  "semester": string | null,
  "region_name": string,
  "units": [
    {
      "unit_number": number,
      "title": string,
      "location_name": string,
      "description": string,
      "topics": [
        {
          "title": string,
          "quest_title": string,
          "description": string,
          "game_mode": "car-game" | "temple-run",
          "difficulty": "easy" | "medium" | "hard",
          "questions": [
            {
              "id": string,
              "question": string,
              "options": [string, string, string, string],
              "correctAnswerIndex": number,
              "explanation": string,
              "hint": string
            }
          ]
        }
      ]
    }
  ],
  "assessments": [
    {
      "title": string,
      "boss_name": string,
      "type": "midterm" | "final_exam" | "quiz" | "project" | "assignment" | "lab" | "presentation" | "reading" | "other",
      "weight_percent": number | null,
      "due_date": string | null,
      "due_time": string | null,
      "boss_hp": number | null,
      "evidence": string | null,
      "questions": [
        {
          "id": string,
          "question": string,
          "options": [string, string, string, string],
          "correctAnswerIndex": number,
          "explanation": string,
          "hint": string
        }
      ]
    }
  ],
  "grading_structure": [
    {
      "name": string,
      "weight_percent": number,
      "source_page": number | null,
      "evidence": string | null
    }
  ],
  "milestones": [
    {
      "title": string,
      "description": string,
      "type": "midterm" | "final_exam" | "quiz" | "project" | "assignment" | "lab" | "presentation" | "reading" | "other",
      "weight_percent": number | null,
      "due_date": string | null,
      "due_time": string | null,
      "source_page": number | null,
      "evidence": string | null,
      "confidence": number
    }
  ],
  "policies": [
    {
      "title": string,
      "description": string,
      "source_page": number | null,
      "evidence": string | null
    }
  ],
  "warnings": [string]
}`;

    const responseContent = await this.callModelJson(
      systemPrompt,
      `Here is the extracted text from the uploaded syllabus PDF:\n\n---\n${text.slice(0, 100000)}\n---`,
      activeModel,
      0.2
    );

    if (!responseContent) {
      throw new Error('AI returned an empty response.');
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(responseContent);
    } catch {
      throw new Error('Failed to parse AI output as JSON.');
    }

    // Filter and normalize real extracted questions without inventing fallback academic content
    const normalized = this.normalizeAndFilterExtractedGames(parsedJson, targetQuestionCount);

    const validation = syllabusExtractionResponseSchema.safeParse(normalized);
    if (!validation.success) {
      const issues = validation.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ');
      throw new Error(`AI response failed schema validation: ${issues}`);
    }

    const data = validation.data;
    const hasRealTopics = data.units.some((u) => u.topics.length > 0);
    const hasRealAssessments = data.assessments.length > 0 || data.milestones.length > 0;

    if (!hasRealTopics && !hasRealAssessments) {
      const warningMsg =
        data.warnings && data.warnings.length > 0
          ? data.warnings.join(' ')
          : 'No real syllabus units, topics, or assessments could be extracted from this PDF.';
      throw new InsufficientSyllabusContentError(
        `${warningMsg} Please upload a readable course syllabus or add your course details manually.`
      );
    }

    return data;
  }

  /**
   * On-demand game generator grounded in provided syllabus excerpt / topic context
   */
  public async generateGameForTopic(
    req: GenerateGameRequest,
    customModel?: string
  ): Promise<QuestGameConfig> {
    this.syncClientFromEnv();
    if (this.provider === 'none') {
      throw new Error(
        'AI service is not configured on the backend. Set GEMINI_API_KEY or OPENAI_API_KEY in backend environment variables.'
      );
    }

    const activeModel = customModel || this.model;
    const targetMode = req.preferredGameMode === 'temple-run' ? 'temple-run' : 'car-game';
    const targetQuestionCount = Math.min(
      20,
      Math.max(
        5,
        Math.round(
          typeof req.questionCount === 'number' && Number.isFinite(req.questionCount)
            ? req.questionCount
            : 10
        )
      )
    );
    const excerpt = (req.syllabusExcerpt || '').trim();
    if (!excerpt) {
      throw new InsufficientSyllabusContentError(
        'A real syllabus excerpt or course topic notes are required to generate syllabus-grounded questions.'
      );
    }

    const existingList = Array.isArray(req.existingQuestions)
      ? req.existingQuestions.map((q) => q.trim()).filter(Boolean)
      : [];
    const exclusionNote =
      existingList.length > 0
        ? `\n- Do NOT repeat or paraphrase any of these already-existing questions:\n${existingList.map((q, i) => `  ${i + 1}. ${q}`).join('\n')}`
        : '';

    const systemPrompt = `You are an educational assessment designer for university courses.
Generate syllabus-grounded multiple-choice questions for the ${targetMode === 'temple-run' ? 'Temple Run' : 'Car Game'} checkpoint run on the topic: "${req.topicTitle}" (Course: ${req.courseName || 'Course'}).

Output strict JSON matching:
{
  "topic": "${req.topicTitle}",
  "gameMode": "${targetMode}",
  "difficulty": "easy",
  "questions": [
    {
      "id": "q1",
      "question": "Clear, direct academic question grounded in the provided syllabus excerpt",
      "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
      "correctAnswerIndex": 0,
      "explanation": "Why the answer is correct based on the syllabus content",
      "hint": "Helpful educational hint"
    }
  ]
}

Rules:
- Generate exactly ${targetQuestionCount} high-quality distinct questions (between 5 and 20) strictly grounded in the provided syllabus excerpt (or as many grounded distinct questions as the excerpt genuinely supports).
- NEVER fabricate unrelated facts or generic trivia if the excerpt does not support it.${exclusionNote}
- correctAnswerIndex MUST be an integer in 0..options.length-1.
- All options must be non-empty and distinct.
- gameMode MUST be "${targetMode}".`;

    const responseContent = await this.callModelJson(
      systemPrompt,
      `Generate ${targetMode} checkpoint questions for:\nTopic: ${req.topicTitle}\nCourse: ${req.courseName || ''}\nSyllabus Excerpt:\n${excerpt.slice(0, 20000)}`,
      activeModel,
      0.25
    );

    if (!responseContent) {
      throw new Error('AI returned an empty response.');
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(responseContent) as Record<string, unknown>;
    } catch {
      throw new Error('AI returned invalid JSON when generating game questions.');
    }

    const validQuestions = this.filterValidQuestions(parsed.questions).slice(0, targetQuestionCount);
    if (validQuestions.length === 0) {
      throw new InsufficientSyllabusContentError(
        'AI could not produce valid syllabus-grounded questions from the supplied excerpt. Please provide more detailed syllabus text or write questions manually.'
      );
    }

    const candidateConfig = {
      topic: typeof parsed.topic === 'string' && parsed.topic.trim() ? parsed.topic.trim() : req.topicTitle,
      gameMode: targetMode,
      difficulty:
        parsed.difficulty === 'medium' || parsed.difficulty === 'hard'
          ? parsed.difficulty
          : ('easy' as const),
      questions: validQuestions,
      targetQuestionCount,
    };

    const validation = questGameConfigSchema.safeParse(candidateConfig);
    if (!validation.success) {
      throw new Error('Generated game content failed schema validation: ' + validation.error.message);
    }
    return validation.data;
  }

  private filterValidQuestions(rawQuestions: unknown): GameQuestion[] {
    if (!Array.isArray(rawQuestions)) return [];
    const valid: GameQuestion[] = [];

    for (const item of rawQuestions) {
      if (!item || typeof item !== 'object') continue;
      const q = item as Record<string, unknown>;
      const questionText = typeof q.question === 'string' ? q.question.trim() : '';
      const rawOptions = Array.isArray(q.options)
        ? q.options.filter((o): o is string => typeof o === 'string' && o.trim().length > 0).map((o) => o.trim())
        : [];
      const explanation = typeof q.explanation === 'string' ? q.explanation.trim() : '';
      const hint = typeof q.hint === 'string' ? q.hint.trim() : '';
      const correctIdx = q.correctAnswerIndex;

      if (
        !questionText ||
        rawOptions.length < 2 ||
        !explanation ||
        typeof correctIdx !== 'number' ||
        !Number.isInteger(correctIdx) ||
        correctIdx < 0 ||
        correctIdx >= rawOptions.length
      ) {
        continue;
      }

      const candidate = {
        id: typeof q.id === 'string' && q.id.trim() ? q.id.trim() : crypto.randomUUID(),
        question: questionText,
        options: rawOptions,
        correctAnswerIndex: correctIdx,
        explanation,
        hint,
        sourceReference:
          q.sourceReference && typeof q.sourceReference === 'object'
            ? (q.sourceReference as GameQuestion['sourceReference'])
            : undefined,
      };

      const check = gameQuestionSchema.safeParse(candidate);
      if (check.success) {
        valid.push(check.data);
      }
    }

    return valid;
  }

  /**
   * Validates and normalizes AI-extracted topics and assessments strictly.
   * Never fabricates fallback questions or fake academic entries.
   */
  private normalizeAndFilterExtractedGames(
    raw: unknown,
    maxQuestions = 20
  ): Record<string, unknown> {
    if (!raw || typeof raw !== 'object') return {};
    const data = { ...(raw as Record<string, unknown>) };
    const warnings: string[] = Array.isArray(data.warnings)
      ? data.warnings.filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
      : [];
    const cap = Math.min(20, Math.max(5, Math.round(maxQuestions)));

    if (Array.isArray(data.units)) {
      data.units = data.units
        .filter((u): u is Record<string, unknown> => Boolean(u && typeof u === 'object'))
        .map((unit) => {
          const rawTopics = Array.isArray(unit.topics) ? unit.topics : [];
          const normalizedTopics = rawTopics
            .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
            .map((topic) => {
              const rawQuestions = Array.isArray(topic.questions) ? topic.questions : [];
              const validQuestions = this.filterValidQuestions(rawQuestions).slice(0, cap);

              if (rawQuestions.length > 0 && validQuestions.length < Math.min(rawQuestions.length, cap)) {
                warnings.push(
                  `Dropped ${Math.min(rawQuestions.length, cap) - validQuestions.length} malformed question(s) for topic "${String(topic.title || 'Unknown')}".`
                );
              }
              if (validQuestions.length === 0) {
                warnings.push(
                  `Topic "${String(topic.title || 'Unknown')}" has no valid syllabus-grounded questions and needs manual review.`
                );
              }

              const normalizedMode =
                topic.game_mode === 'temple_run' || topic.game_mode === 'temple-run'
                  ? 'temple-run'
                  : 'car-game';

              return {
                ...topic,
                game_mode: normalizedMode,
                questions: validQuestions,
              };
            });

          return {
            ...unit,
            topics: normalizedTopics,
          };
        });
    }

    if (Array.isArray(data.assessments)) {
      data.assessments = data.assessments
        .filter((a): a is Record<string, unknown> => Boolean(a && typeof a === 'object'))
        .map((assessment) => {
          const rawQuestions = Array.isArray(assessment.questions) ? assessment.questions : [];
          const validQuestions = this.filterValidQuestions(rawQuestions).slice(0, cap);

          if (rawQuestions.length > 0 && validQuestions.length < Math.min(rawQuestions.length, cap)) {
            warnings.push(
              `Dropped ${Math.min(rawQuestions.length, cap) - validQuestions.length} malformed question(s) for assessment "${String(assessment.title || 'Unknown')}".`
            );
          }

          return {
            ...assessment,
            questions: validQuestions,
          };
        });
    }

    data.warnings = warnings;
    return data;
  }
}

export const aiService = new AIService();
