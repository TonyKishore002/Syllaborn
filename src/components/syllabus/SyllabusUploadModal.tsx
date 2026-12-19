import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileUp,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Play,
  Heart,
  Gamepad2,
  Plus,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { QuestionCountPicker } from '../game/QuestionCountPicker';
import { useSyllaborn } from '../../hooks/useSyllaborn';
import { extractTextFromPDF } from '../../services/pdf-extractor.service';
import {
  requestSyllabusAnalysis,
  requestTopicGameGeneration,
} from '../../services/ai-client.service';
import {
  AISyllabusResponse,
  Course,
  CourseUnit,
  GradingCategory,
  Milestone,
  MilestoneType,
  GameMode,
  GameQuestion,
} from '../../types';
import {
  calculateBossHp,
  calculateXpReward,
  determineDifficultyCategory,
} from '../../lib/gamification';
import {
  clampQuestionCount,
  normalizeGameMode,
  sanitizeGameConfig,
} from '../../lib/game-generator';
import { triggerQuestCelebration, triggerLevelUpCelebration } from '../../lib/celebration';

interface SyllabusUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCourseId?: string;
}

export type ProcessingPipelineStep =
  | 'uploaded'
  | 'extracting_content'
  | 'analyzing_syllabus'
  | 'validating_game_content'
  | 'ready_to_play';

type ModalStage = 'upload' | 'processing' | 'review' | 'manual_fallback';

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export const SyllabusUploadModal: React.FC<SyllabusUploadModalProps> = ({
  isOpen,
  onClose,
  defaultCourseId,
}) => {
  const navigate = useNavigate();
  const {
    courses,
    settings,
    updateSettings,
    saveCourse,
    saveUnits,
    saveMilestone,
    saveGradingCategories,
    saveDocument,
    saveJob,
    logActivity,
  } = useSyllaborn();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const selectedQuestionCount = clampQuestionCount(settings.preferredQuestionCount);

  const [questionCount, setQuestionCount] = useState<number>(selectedQuestionCount);
  const handleQuestionCountChange = (nextCount: number) => {
    const clamped = clampQuestionCount(nextCount);
    setQuestionCount(clamped);
    updateSettings({ preferredQuestionCount: clamped });
  };

  const [stage, setStage] = useState<ModalStage>('upload');
  const [pipelineStep, setPipelineStep] = useState<ProcessingPipelineStep>('uploaded');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const targetCourseId = defaultCourseId || 'new';
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);

  // Extraction State
  const [extractionProgress, setExtractionProgress] = useState(0);
  const [extractedText, setExtractedText] = useState('');
  const [pageCount, setPageCount] = useState(0);
  const [wordCount, setWordCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Review State
  const [reviewCourseName, setReviewCourseName] = useState('');
  const [reviewCourseCode, setReviewCourseCode] = useState('');
  const [reviewRegionName, setReviewRegionName] = useState('');
  const [reviewUnits, setReviewUnits] = useState<
    Array<{
      id: string;
      unit_number: number;
      title: string;
      location_name: string;
      description?: string;
      topics: Array<{
        id: string;
        title: string;
        quest_title: string;
        description?: string;
        game_mode: GameMode;
        difficulty: 'easy' | 'medium' | 'hard';
        questions: GameQuestion[];
      }>;
    }>
  >([]);
  const [reviewCategories, setReviewCategories] = useState<
    Array<{ name: string; weight_percent: number; evidence?: string | null }>
  >([]);
  const [reviewMilestones, setReviewMilestones] = useState<
    Array<{
      id: string;
      title: string;
      description?: string;
      type: MilestoneType;
      weight_percent: number | null;
      due_date: string | null;
      due_time: string | null;
      boss_name?: string;
      confidence?: number;
      evidence?: string | null;
      game_mode: GameMode;
      questions: GameQuestion[];
    }>
  >([]);
  const [isDuplicateCourse, setIsDuplicateCourse] = useState(false);

  // Manual Fallback Form State
  const [manualCourseName, setManualCourseName] = useState('');
  const [manualCourseCode, setManualCourseCode] = useState('');
  const [manualUnitName, setManualUnitName] = useState('');
  const [manualQuestTitle, setManualQuestTitle] = useState('');
  const [manualGameMode, setManualGameMode] = useState<GameMode>('car-game');
  const [manualSyllabusExcerpt, setManualSyllabusExcerpt] = useState('');
  const [manualQuestionText, setManualQuestionText] = useState('');
  const [manualOptionA, setManualOptionA] = useState('');
  const [manualOptionB, setManualOptionB] = useState('');
  const [manualCorrectOption, setManualCorrectOption] = useState<0 | 1>(0);
  const [manualAssessmentName, setManualAssessmentName] = useState('');
  const [manualAssessmentDate, setManualAssessmentDate] = useState('');
  const [manualAssessmentWeight, setManualAssessmentWeight] = useState<string>('');
  const [manualFormError, setManualFormError] = useState<string | null>(null);
  const [isManualSaving, setIsManualSaving] = useState(false);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const resetWorkflow = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setStage('upload');
    setPipelineStep('uploaded');
    setSelectedFile(null);
    setActiveDocId(null);
    setActiveJobId(null);
    setExtractedText('');
    setExtractionProgress(0);
    setErrorMessage(null);
    setReviewError(null);
    setReviewMilestones([]);
    setReviewCategories([]);
    setReviewUnits([]);
    setIsDuplicateCourse(false);
    setManualFormError(null);
    setIsManualSaving(false);
  };

  // Step 1: Read and Extract PDF
  const processSelectedFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMessage('Please select a valid PDF syllabus document.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setErrorMessage('PDF file size exceeds 25 MB limit.');
      return;
    }

    setErrorMessage(null);
    setSelectedFile(file);
    setStage('processing');
    setPipelineStep('extracting_content');
    setExtractionProgress(15);

    try {
      const result = await extractTextFromPDF(file, (progress) => {
        setExtractionProgress(Math.max(15, progress));
      });

      if (!result.success || !result.text || result.text.trim().length === 0) {
        setErrorMessage(
          result.error ||
            'This PDF appears to contain scanned pages or unreadable text. Please upload a text-based PDF or enter your course details manually.'
        );
        return;
      }

      setExtractedText(result.text);
      setPageCount(result.numPages);
      setWordCount(result.wordCount);

      // Proceed directly to AI analysis using extracted PDF text
      await executeAIAnalysis(result.text, file.name, file.size);
    } catch (err: unknown) {
      console.error('Extraction error:', err);
      setErrorMessage(extractErrorMessage(err, 'Failed to read PDF file.'));
    }
  };

  // Step 2: Analyze Syllabus & Extract Real Playable Questions via Backend AI
  const executeAIAnalysis = async (text: string, filename: string, filesize: number) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setStage('processing');
    setPipelineStep('analyzing_syllabus');
    setErrorMessage(null);
    setReviewError(null);

    const docId = crypto.randomUUID();
    const jobId = crypto.randomUUID();
    const startedAt = new Date().toISOString();
    setActiveDocId(docId);
    setActiveJobId(jobId);

    saveDocument({
      id: docId,
      courseId: targetCourseId === 'new' ? 'pending' : targetCourseId,
      originalFilename: filename,
      fileSizeBytes: filesize,
      processingStatus: 'analyzing_syllabus',
      createdAt: startedAt,
      updatedAt: startedAt,
    });

    saveJob({
      id: jobId,
      documentId: docId,
      status: 'analyzing_syllabus',
      attemptCount: 1,
      startedAt,
      createdAt: startedAt,
      updatedAt: startedAt,
    });

    try {
      const response = await requestSyllabusAnalysis(text, {
        signal: controller.signal,
        questionCount,
      });
      if (controller.signal.aborted) return;

      if (!response.success || !response.data) {
        const failedAt = new Date().toISOString();
        const errMsg = response.error || 'AI analysis could not be completed.';
        setErrorMessage(errMsg);
        saveDocument({
          id: docId,
          courseId: targetCourseId === 'new' ? 'pending' : targetCourseId,
          originalFilename: filename,
          fileSizeBytes: filesize,
          processingStatus: 'failed',
          processingError: errMsg,
          createdAt: startedAt,
          updatedAt: failedAt,
        });
        saveJob({
          id: jobId,
          documentId: docId,
          status: 'failed',
          attemptCount: 1,
          lastError: errMsg,
          startedAt,
          finishedAt: failedAt,
          createdAt: startedAt,
          updatedAt: failedAt,
        });
        return;
      }

      // Validating extracted game content truthfully
      setPipelineStep('validating_game_content');

      const aiData: AISyllabusResponse = response.data;
      const cName = (aiData.course_name || '').trim() || filename.replace(/\.pdf$/i, '').trim();
      const cCode = (aiData.course_code || '').trim().toUpperCase();

      const parsedUnits = (aiData.units || [])
        .map((u, uIdx) => {
          const parsedTopics = (u.topics || [])
            .map((t) => {
              const mode = normalizeGameMode(t.game_mode) || 'car-game';
              const { sanitizedConfig } = sanitizeGameConfig({
                questId: crypto.randomUUID(),
                topic: t.title,
                gameMode: mode,
                difficulty: t.difficulty || 'easy',
                questions: Array.isArray(t.questions) ? t.questions : [],
              });

              return {
                id: crypto.randomUUID(),
                title: (t.title || '').trim(),
                quest_title: (t.quest_title || '').trim() || `Master ${t.title}`,
                description: t.description || '',
                game_mode: sanitizedConfig.gameMode,
                difficulty: sanitizedConfig.difficulty || 'easy',
                questions: sanitizedConfig.questions,
              };
            })
            .filter((t) => t.title.length > 0);

          return {
            id: crypto.randomUUID(),
            unit_number: u.unit_number || uIdx + 1,
            title: (u.title || '').trim() || `Unit ${uIdx + 1}`,
            location_name:
              (u.location_name || '').trim() || `Unit ${uIdx + 1}: ${u.title || 'Course Module'}`,
            description: u.description || '',
            topics: parsedTopics,
          };
        })
        .filter((u) => u.topics.length > 0);

      const parsedMilestones = (aiData.milestones || [])
        .map((m) => {
          const matchingAssessment = (aiData.assessments || []).find(
            (a) => a.title.toLowerCase() === m.title.toLowerCase()
          );
          const rawQuestions = Array.isArray(matchingAssessment?.questions)
            ? matchingAssessment.questions
            : [];
          const bossGameMode: GameMode =
            m.type === 'midterm' || m.type === 'final_exam' ? 'temple-run' : 'car-game';
          const { sanitizedConfig } = sanitizeGameConfig({
            questId: crypto.randomUUID(),
            topic: m.title,
            gameMode: bossGameMode,
            difficulty: 'hard',
            questions: rawQuestions,
          });

          return {
            id: crypto.randomUUID(),
            title: (m.title || '').trim(),
            description: m.description,
            type: m.type || 'assignment',
            weight_percent: m.weight_percent ?? null,
            due_date: m.due_date ?? null,
            due_time: m.due_time ?? null,
            boss_name: matchingAssessment?.boss_name || m.title,
            confidence: m.confidence ?? 0.9,
            evidence: m.evidence ?? null,
            game_mode: bossGameMode,
            questions: sanitizedConfig.questions,
          };
        })
        .filter((m) => m.title.length > 0);

      if (parsedUnits.length === 0 && parsedMilestones.length === 0) {
        const errMsg =
          'No real course units, topics, or graded assessments could be extracted from this PDF. Please verify this is a text-based syllabus or add course details manually.';
        const failedAt = new Date().toISOString();
        setErrorMessage(errMsg);
        saveJob({
          id: jobId,
          documentId: docId,
          status: 'failed',
          attemptCount: 1,
          lastError: errMsg,
          startedAt,
          finishedAt: failedAt,
          createdAt: startedAt,
          updatedAt: failedAt,
        });
        return;
      }

      setReviewCourseName(cName);
      setReviewCourseCode(cCode);
      setReviewRegionName((aiData.region_name || '').trim() || (cName ? `Realm of ${cName}` : ''));

      const duplicateExists = courses.some(
        (c) =>
          (cName && c.courseName.toLowerCase() === cName.toLowerCase()) ||
          (cCode && c.courseCode.toLowerCase() === cCode.toLowerCase())
      );
      setIsDuplicateCourse(duplicateExists);
      setReviewUnits(parsedUnits);
      setReviewCategories(aiData.grading_structure || []);
      setReviewMilestones(parsedMilestones);

      const readyAt = new Date().toISOString();
      saveDocument({
        id: docId,
        courseId: targetCourseId === 'new' ? 'pending' : targetCourseId,
        originalFilename: filename,
        fileSizeBytes: filesize,
        processingStatus: 'awaiting_review',
        createdAt: startedAt,
        updatedAt: readyAt,
      });

      saveJob({
        id: jobId,
        documentId: docId,
        status: 'awaiting_review',
        attemptCount: 1,
        startedAt,
        createdAt: startedAt,
        updatedAt: readyAt,
      });

      setPipelineStep('ready_to_play');
      setStage('review');
    } catch (err: unknown) {
      if (controller.signal.aborted) return;
      console.error('AI Analysis failed:', err);
      const errMsg = extractErrorMessage(err, 'Failed to contact AI backend.');
      setErrorMessage(errMsg);
    }
  };

  // Step 3 & 4: Commit and Save Real Course Data to LocalStorage
  const handleStartMyAdventure = () => {
    const cleanName = reviewCourseName.trim();
    const cleanCode = reviewCourseCode.trim().toUpperCase();
    if (!cleanName || !cleanCode) {
      setReviewError('Both Course Title and Course Code are required before saving.');
      return;
    }
    setReviewError(null);

    let finalCourseId = targetCourseId;
    const now = new Date().toISOString();

    if (finalCourseId === 'new') {
      finalCourseId = crypto.randomUUID();
      const newCourse: Course = {
        id: finalCourseId,
        courseName: cleanName,
        courseCode: cleanCode,
        regionName: reviewRegionName.trim() || `Realm of ${cleanName}`,
        color: '#8b5cf6',
        createdAt: now,
        updatedAt: now,
      };
      saveCourse(newCourse);
    } else {
      const existing = courses.find((c) => c.id === finalCourseId);
      if (existing) {
        saveCourse({
          ...existing,
          courseName: cleanName,
          courseCode: cleanCode,
          regionName: reviewRegionName.trim() || existing.regionName || `Realm of ${cleanName}`,
          updatedAt: now,
        });
      }
    }

    // Save Units and Topics with validated questions only (omit fake gameConfig when 0 questions)
    const courseUnitsToSave: CourseUnit[] = reviewUnits.map((u) => ({
      id: u.id,
      courseId: finalCourseId,
      unitNumber: u.unit_number,
      title: u.title,
      locationName: u.location_name,
      description: u.description,
      topics: u.topics.map((t) => ({
        id: t.id,
        unitId: u.id,
        courseId: finalCourseId,
        title: t.title,
        questTitle: t.quest_title,
        description: t.description,
        xpReward: 50,
        status: 'pending',
        ...(t.questions.length > 0
          ? {
              gameConfig: {
                questId: t.id,
                topic: t.title,
                gameMode: t.game_mode,
                difficulty: t.difficulty,
                questions: t.questions,
                targetQuestionCount: questionCount,
              },
            }
          : {}),
      })),
    }));
    saveUnits(courseUnitsToSave);

    // Save Grading Categories
    const categoriesToSave: GradingCategory[] = reviewCategories.map((c) => ({
      id: crypto.randomUUID(),
      courseId: finalCourseId,
      name: c.name,
      weightPercent: c.weight_percent,
      sourceExcerpt: c.evidence,
    }));
    saveGradingCategories(categoriesToSave);

    // Save Milestones & Boss Fights with real questions only (never synthesize fallback trivia)
    reviewMilestones.forEach((m) => {
      const difficulty = determineDifficultyCategory(m.type, m.weight_percent);
      const bossHp = calculateBossHp(m.weight_percent);
      const xpReward = calculateXpReward(m.type, m.weight_percent);

      const milestone: Milestone = {
        id: m.id,
        courseId: finalCourseId,
        title: m.title,
        description: m.description,
        milestoneType: m.type,
        dueDate: m.due_date,
        dueTime: m.due_time,
        weightPercent: m.weight_percent,
        sourceExcerpt: m.evidence,
        extractionConfidence: m.confidence,
        difficultyCategory: difficulty,
        bossHp,
        xpReward,
        status: 'pending',
        sourceType: 'ai_extracted',
        ...(m.questions.length > 0
          ? {
              gameConfig: {
                questId: m.id,
                topic: m.title,
                gameMode: m.game_mode,
                difficulty: 'hard',
                questions: m.questions,
                targetQuestionCount: questionCount,
              },
            }
          : {}),
        createdAt: now,
        updatedAt: now,
      };
      saveMilestone(milestone);
    });

    if (activeDocId && selectedFile) {
      saveDocument({
        id: activeDocId,
        courseId: finalCourseId,
        originalFilename: selectedFile.name,
        fileSizeBytes: selectedFile.size,
        processingStatus: 'completed',
        createdAt: now,
        updatedAt: now,
      });
    }
    if (activeJobId && activeDocId) {
      saveJob({
        id: activeJobId,
        documentId: activeDocId,
        status: 'completed',
        attemptCount: 1,
        startedAt: now,
        finishedAt: now,
        createdAt: now,
        updatedAt: now,
      });
    }

    const totalTopics = reviewUnits.reduce((acc, u) => acc + u.topics.length, 0);

    logActivity({
      courseId: finalCourseId,
      eventType: 'syllabus_analyzed',
      title: 'Syllabus Analyzed!',
      description: `Saved "${cleanName}" (${cleanCode}) with ${reviewUnits.length} Units, ${totalTopics} Quests, and ${reviewMilestones.length} Assessments.`,
    });

    triggerLevelUpCelebration();
    resetWorkflow();
    onClose();
    navigate('/quests');
  };

  // Step 5: Manual Course & Quest Creation (Uses real user questions or AI excerpt — never fake questions)
  const handleSaveManualFallback = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCourse = manualCourseName.trim();
    const cleanCode = manualCourseCode.trim().toUpperCase();
    const cleanUnit = manualUnitName.trim();
    const cleanQuest = manualQuestTitle.trim();

    if (!cleanCourse) {
      setManualFormError('Course name is required.');
      return;
    }
    if (!cleanCode) {
      setManualFormError('Course code is required (e.g. CS-201).');
      return;
    }
    if (!cleanUnit) {
      setManualFormError('Unit name is required.');
      return;
    }
    if (!cleanQuest) {
      setManualFormError('Quest title is required.');
      return;
    }

    setManualFormError(null);

    const newTopicId = crypto.randomUUID();
    const manualQuestions: GameQuestion[] = [];

    if (manualQuestionText.trim() || manualOptionA.trim() || manualOptionB.trim()) {
      if (!manualQuestionText.trim() || !manualOptionA.trim() || !manualOptionB.trim()) {
        setManualFormError('Complete both options A & B and the question text, or leave the question fields blank.');
        return;
      }
      manualQuestions.push({
        id: crypto.randomUUID(),
        question: manualQuestionText.trim(),
        options: [manualOptionA.trim(), manualOptionB.trim()],
        correctAnswerIndex: manualCorrectOption,
        explanation: `Manually added question for ${cleanQuest}.`,
        hint: cleanQuest,
      });
    } else if (manualSyllabusExcerpt.trim().length >= 20) {
      setIsManualSaving(true);
      const genResult = await requestTopicGameGeneration({
        topicTitle: cleanQuest,
        courseName: cleanCourse,
        unitTitle: cleanUnit,
        preferredGameMode: manualGameMode,
        questionCount,
        syllabusExcerpt: manualSyllabusExcerpt.trim(),
      });
      setIsManualSaving(false);

      if (!genResult.success || !genResult.data || genResult.data.questions.length === 0) {
        setManualFormError(
          genResult.error ||
            'Could not generate questions from that syllabus excerpt. You can clear the excerpt to save as an untimed study quest or provide more syllabus detail.'
        );
        return;
      }
      manualQuestions.push(...genResult.data.questions);
    }

    const newCourseId = crypto.randomUUID();
    const newUnitId = crypto.randomUUID();
    const now = new Date().toISOString();

    const course: Course = {
      id: newCourseId,
      courseName: cleanCourse,
      courseCode: cleanCode,
      regionName: `Realm of ${cleanCourse}`,
      color: '#06b6d4',
      createdAt: now,
      updatedAt: now,
    };
    saveCourse(course);

    const { sanitizedConfig } = sanitizeGameConfig({
      questId: newTopicId,
      topic: cleanQuest,
      gameMode: manualGameMode,
      difficulty: 'easy',
      questions: manualQuestions,
      targetQuestionCount: questionCount,
    });

    const unit: CourseUnit = {
      id: newUnitId,
      courseId: newCourseId,
      unitNumber: 1,
      title: cleanUnit,
      locationName: `Sanctum of ${cleanUnit}`,
      topics: [
        {
          id: newTopicId,
          unitId: newUnitId,
          courseId: newCourseId,
          title: cleanQuest,
          questTitle: cleanQuest,
          description: manualSyllabusExcerpt.trim() || 'Manually inscribed syllabus study quest.',
          xpReward: 50,
          status: 'pending',
          ...(sanitizedConfig.questions.length > 0 ? { gameConfig: sanitizedConfig } : {}),
        },
      ],
    };
    saveUnits([unit]);

    if (manualAssessmentName.trim()) {
      const weightNum = manualAssessmentWeight ? parseFloat(manualAssessmentWeight) : null;
      const milestone: Milestone = {
        id: crypto.randomUUID(),
        courseId: newCourseId,
        title: manualAssessmentName.trim(),
        description: 'Manually added course examination.',
        milestoneType: 'midterm',
        dueDate: manualAssessmentDate || null,
        dueTime: null,
        weightPercent: Number.isFinite(weightNum) ? weightNum : null,
        difficultyCategory: 'boss_fight',
        bossHp: Number.isFinite(weightNum) && weightNum ? Math.round(weightNum * 10) : 200,
        xpReward: 150,
        status: 'pending',
        sourceType: 'manual',
        createdAt: now,
        updatedAt: now,
      };
      saveMilestone(milestone);
    }

    triggerQuestCelebration();
    resetWorkflow();
    onClose();
    navigate('/quests');
  };

  const PIPELINE_STAGES: Array<{ key: ProcessingPipelineStep; label: string; desc: string }> = [
    { key: 'uploaded', label: 'Document Uploaded', desc: 'Syllabus PDF validated' },
    { key: 'extracting_content', label: 'Extracting Content', desc: 'Reading readable text via PDF.js' },
    { key: 'analyzing_syllabus', label: 'Analyzing Syllabus', desc: 'Extracting units, topics, exams & real questions' },
    { key: 'validating_game_content', label: 'Validating Game Content', desc: 'Verifying syllabus-grounded options & answers' },
    { key: 'ready_to_play', label: 'Ready for Review', desc: 'Course structure ready to save' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        resetWorkflow();
        onClose();
      }}
      title={
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#D97706]" />
          <span>Syllabus Quest &amp; Game Forge</span>
        </div>
      }
      description="Upload your syllabus to generate real, playable mini-games directly from your course curriculum."
      maxWidth="3xl"
    >
      {/* Dynamic Professor Panic Commentary */}
      <div className="p-4 rounded-3xl bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm flex items-start gap-3.5 mb-4">
        <span className="text-xl shrink-0 mt-0.5">🧙‍♂️</span>
        <div className="text-xs text-[#F5EBE0] leading-relaxed">
          <span className="font-bold text-[#D97706] block text-[11px] uppercase tracking-wider mb-0.5">
            Professor Panic:
          </span>
          {stage === 'upload' &&
            "An ancient syllabus has appeared! Drop your PDF here and let me forge it into playable survival games."}
          {stage === 'processing' &&
            pipelineStep === 'extracting_content' &&
            "Extracting syllabus text... Scanning for topics and exam traps!"}
          {stage === 'processing' &&
            pipelineStep === 'analyzing_syllabus' &&
            "Summoning academic AI to extract your real units, topics, exams, and syllabus questions..."}
          {stage === 'processing' &&
            pipelineStep === 'validating_game_content' &&
            "Verifying answer keys and extracted syllabus questions. Almost ready for review!"}
          {stage === 'review' &&
            "Extraction complete! Review your course units, topics, and syllabus questions below before saving."}
          {stage === 'manual_fallback' &&
            "No worries, hero. We can forge this course and its playable quests by hand!"}
          {errorMessage &&
            " A magical interruption occurred. Your existing data is safe. You can retry anytime."}
        </div>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* STAGE 1: UPLOAD                                                   */}
      {/* ----------------------------------------------------------------- */}
      {stage === 'upload' && (
        <div className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processSelectedFile(file);
            }}
          />

          {/* Drag & Drop Zone - Sunken Neumorphic Container */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files[0];
              if (file) processSelectedFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="border border-dashed border-white/10 hover:border-[#D97706]/50 rounded-3xl p-8 sm:p-12 text-center bg-[#17100D] hover:bg-[#0a0f1d] shadow-neu-inset transition-all cursor-pointer group"
          >
            <div className="w-16 h-16 rounded-full neu-dial text-[#D97706] border border-white/[0.06] shadow-neu-raised flex items-center justify-center mx-auto mb-4 group-hover:scale-105 transition-all">
              <FileUp className="w-7 h-7" />
            </div>
            <h4 className="text-base font-bold text-white mb-1">
              Select or Drop Your Syllabus PDF
            </h4>
            <p className="text-xs text-[#BCAAA4] max-w-sm mx-auto mb-4">
              Your syllabus automatically generates real playable mini-games integrated with syllabus questions.
            </p>
            <Button
              size="sm"
              variant="secondary"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
            >
              Browse Files
            </Button>
          </div>

          <QuestionCountPicker
            variant="full"
            tone="warm"
            value={questionCount}
            onChange={handleQuestionCountChange}
            label="Questions per Quest (5–20)"
            helperText="Pick how many syllabus-grounded questions to generate per topic and boss assessment (lowest 5, highest 20)."
          />

          <div className="flex items-center justify-between text-xs text-[#BCAAA4] pt-2">
            <span>Don't have a PDF right now?</span>
            <button
              type="button"
              onClick={() => setStage('manual_fallback')}
              className="text-[#D97706] hover:text-[#D97706] font-semibold flex items-center gap-1 transition-colors"
            >
              <span>Create Course &amp; Quests Manually</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Error Message banner in Upload stage if an error occurred */}
          {errorMessage && (
            <div className="p-4 rounded-3xl bg-rose-950/20 border border-rose-800/40 shadow-neu-inset-sm text-rose-300 text-xs space-y-3 mt-4">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{errorMessage}</span>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button size="sm" variant="ghost" onClick={() => setErrorMessage(null)}>
                  Dismiss
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setStage('manual_fallback')}>
                  Add Manually
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* STAGE 2: 7-STEP ASYNCHRONOUS PROCESSING PIPELINE                   */}
      {/* ----------------------------------------------------------------- */}
      {stage === 'processing' && (
        <div className="py-6 px-4 space-y-6">
          <div className="text-center space-y-1">
            <h4 className="font-bold text-lg text-white">
              Forging Playable Games from Syllabus...
            </h4>
            <p className="text-xs text-[#BCAAA4]">
              Target preparation time: under 10 minutes (usually ready in seconds!)
            </p>
          </div>

          {/* Pipeline Visual Stepper */}
          <div className="p-5 rounded-3xl bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset space-y-2.5">
            {PIPELINE_STAGES.map((s, idx) => {
              const currentStepIdx = PIPELINE_STAGES.findIndex((st) => st.key === pipelineStep);
              const isPast = idx < currentStepIdx;
              const isCurrent = idx === currentStepIdx;

              return (
                <div
                  key={s.key}
                  className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                    isCurrent
                      ? 'bg-[#2F231D] border-[#D97706]/40 text-white shadow-neu-raised-sm'
                      : isPast
                      ? 'bg-[#2F231D]/50 border-[#F5EBE0]/08 text-[#D97706] shadow-neu-inset-sm'
                      : 'bg-[#17100D] border-transparent text-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center font-mono text-xs font-bold border ${
                        isPast
                          ? 'bg-[#2A1D16] text-[#D97706] border-[#D97706]/40 shadow-neu-inset-sm'
                          : isCurrent
                          ? 'neu-dial text-white border-[#D97706]/40 shadow-neu-raised-sm'
                          : 'bg-[#2F231D] text-slate-500 border-[#F5EBE0]/10'
                      }`}
                    >
                      {isPast ? '✓' : idx + 1}
                    </div>
                    <div>
                      <span className={`text-xs font-bold block ${isCurrent ? 'text-white' : ''}`}>
                        {s.label}
                      </span>
                      <span className="text-[10px] text-[#BCAAA4]">
                        {s.key === 'extracting_content' && extractionProgress > 0
                          ? `${s.desc} (${extractionProgress}%)`
                          : s.desc}
                      </span>
                    </div>
                  </div>

                  {isCurrent && (
                    <span className="text-[10px] font-mono text-[#D97706] animate-pulse font-semibold">
                      Processing...
                    </span>
                  )}
                  {isPast && (
                    <span className="text-[10px] font-mono text-[#D97706] font-semibold">
                      Completed
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Error Message and Recovery Options */}
          {errorMessage && (
            <div className="p-4 rounded-3xl bg-rose-950/20 border border-rose-800/40 shadow-neu-inset-sm text-rose-300 text-xs space-y-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{errorMessage}</span>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <Button size="sm" variant="ghost" onClick={() => setStage('upload')}>
                  Back to Upload
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    executeAIAnalysis(
                      extractedText,
                      selectedFile?.name || 'syllabus.pdf',
                      selectedFile?.size || 0
                    )
                  }
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1" />
                  Retry Generation
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setStage('manual_fallback')}>
                  Add Manually
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* STAGE 3: REVIEW & START ADVENTURE                                  */}
      {/* ----------------------------------------------------------------- */}
      {stage === 'review' && (
        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          {/* Duplicate Course Warning */}
          {isDuplicateCourse && (
            <div className="p-3.5 rounded-2xl bg-amber-950/25 border border-amber-800/40 text-[#F5EBE0] text-xs flex items-center gap-2 shadow-neu-inset-sm">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
              <span>
                A course with this code or title already exists in your semester. Starting will update this course realm.
              </span>
            </div>
          )}

          {/* Course Name & Region */}
          <div className="p-5 rounded-3xl bg-[#2F231D] border border-[#F5EBE0]/10 shadow-neu-raised space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#D7C8B8] mb-1">
                  Course Title
                </label>
                <input
                  type="text"
                  value={reviewCourseName}
                  onChange={(e) => setReviewCourseName(e.target.value)}
                  className="w-full bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm rounded-2xl px-3 py-2 text-xs text-[#F5EBE0] focus:outline-none focus:border-[#D97706]/60 transition-all"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#D7C8B8] mb-1">
                  Course Code
                </label>
                <input
                  type="text"
                  value={reviewCourseCode}
                  placeholder="Required (e.g. CS-201)"
                  onChange={(e) => setReviewCourseCode(e.target.value)}
                  className="w-full bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm rounded-2xl px-3 py-2 text-xs text-[#F5EBE0] focus:outline-none focus:border-[#D97706]/60 transition-all uppercase"
                />
              </div>
            </div>

            {pageCount > 0 && (
              <div className="pt-2 border-t border-[#F5EBE0]/10 flex items-center justify-between text-[11px] text-[#BCAAA4] font-mono">
                <span>Source: {selectedFile?.name || 'Uploaded Syllabus'}</span>
                <span>{pageCount} page{pageCount > 1 ? 's' : ''} ({wordCount.toLocaleString()} words)</span>
              </div>
            )}
          </div>

          {/* Generated Playable Quests Summary */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Gamepad2 className="w-4 h-4 text-[#D97706]" />
              <span>
                Generated Playable Quests ({reviewUnits.reduce((acc, u) => acc + u.topics.length, 0)} Quests)
              </span>
            </h4>

            <div className="space-y-2.5 max-h-56 overflow-y-auto">
              {reviewUnits.map((u) => (
                <div
                  key={u.id}
                  className="p-3.5 rounded-2xl bg-[#2F231D] border border-[#F5EBE0]/10 shadow-neu-raised-sm space-y-2"
                >
                  <div className="flex justify-between items-center text-xs font-bold text-[#D97706]">
                    <span>{u.title}</span>
                    <span className="text-[10px] text-[#BCAAA4] font-mono">
                      {u.topics.length} Playable Quests
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {u.topics.map((t) => (
                      <div
                        key={t.id}
                        className="text-[11px] text-[#F5EBE0] bg-[#17100D] p-2.5 rounded-xl border border-[#F5EBE0]/08 shadow-neu-inset-sm flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <button
                            type="button"
                            onClick={() => {
                              const nextMode: GameMode =
                                t.game_mode === 'temple-run' ? 'car-game' : 'temple-run';
                              setReviewUnits((prev) =>
                                prev.map((unit) =>
                                  unit.id !== u.id
                                    ? unit
                                    : {
                                        ...unit,
                                        topics: unit.topics.map((tp) =>
                                          tp.id === t.id ? { ...tp, game_mode: nextMode } : tp
                                        ),
                                      }
                                )
                              );
                            }}
                            title="Click to toggle between Car Game and Temple Run"
                            className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded-full border cursor-pointer transition-colors ${
                              t.game_mode === 'temple-run'
                                ? 'bg-amber-950/50 text-amber-300 border-amber-500/40'
                                : 'bg-[#2A1D16] text-cyan-300 border-cyan-500/40'
                            }`}
                          >
                            {t.game_mode}
                          </button>
                          <span className="truncate">{t.quest_title || t.title}</span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-[10px] font-mono ${
                              t.questions.length > 0 ? 'text-[#BCAAA4]' : 'text-rose-400 font-semibold'
                            }`}
                          >
                            {t.questions.length} {t.questions.length === 1 ? 'Question' : 'Questions'}
                          </span>
                          <span className="text-emerald-400 font-mono text-[10px] font-bold">
                            +50 XP
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Assessments & Boss Fights */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-rose-400" />
              <span>Extracted Boss Encounters ({reviewMilestones.length} Exams / Assessments)</span>
            </h4>

            <div className="space-y-2 max-h-36 overflow-y-auto">
              {reviewMilestones.map((m) => (
                <div
                  key={m.id}
                  className="p-3 rounded-2xl bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm flex items-center justify-between text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-[#F5EBE0] block truncate">{m.title}</span>
                    <span className="text-[10px] text-[#BCAAA4]">
                      {m.due_date ? `Due: ${m.due_date}` : 'Date TBA'} •{' '}
                      {m.weight_percent ? `Weight: ${m.weight_percent}%` : 'Standard Exam Scale'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const nextMode: GameMode =
                          m.game_mode === 'temple-run' ? 'car-game' : 'temple-run';
                        setReviewMilestones((prev) =>
                          prev.map((item) =>
                            item.id === m.id ? { ...item, game_mode: nextMode } : item
                          )
                        );
                      }}
                      title="Click to switch game engine"
                      className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded-full border cursor-pointer ${
                        m.game_mode === 'temple-run'
                          ? 'bg-amber-950/50 text-amber-300 border-amber-500/40'
                          : 'bg-[#2A1D16] text-cyan-300 border-cyan-500/40'
                      }`}
                    >
                      {m.game_mode}
                    </button>
                    <span
                      className={`text-[10px] font-mono font-semibold ${
                        m.questions.length > 0 ? 'text-[#D97706]' : 'text-rose-400'
                      }`}
                    >
                      {m.questions.length} Boss Questions
                    </span>
                    <span className="font-mono text-rose-400 font-bold">
                      {m.weight_percent ? `${Math.round(m.weight_percent * 10)} HP` : '200 HP'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {reviewError && (
            <div className="p-3 rounded-2xl bg-rose-950/25 border border-rose-800/40 text-rose-300 text-xs">
              {reviewError}
            </div>
          )}

          {/* Action Footer */}
          <div className="pt-3 border-t border-[#F5EBE0]/10 flex items-center justify-between gap-3">
            <Button variant="ghost" size="sm" onClick={() => setStage('upload')}>
              Cancel
            </Button>

            <button
              type="button"
              onClick={handleStartMyAdventure}
              className="flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#D97706] to-[#B45309] hover:from-[#EA580C] hover:to-[#B45309] text-white font-bold text-sm shadow-neu-raised hover:shadow-neu-raised-lg active:shadow-neu-inset active:translate-y-0.5 transition-all group"
            >
              <Play className="w-4 h-4 fill-white text-white group-hover:scale-105 transition-transform" />
              <span>Start My Adventure</span>
            </button>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* STAGE 4: MANUAL FALLBACK                                          */}
      {/* ----------------------------------------------------------------- */}
      {stage === 'manual_fallback' && (
        <form onSubmit={handleSaveManualFallback} className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm text-xs text-[#D97706] font-medium">
            Create your course and quest manually. Paste a real syllabus excerpt (for AI question generation) or enter a syllabus question directly below.
          </div>

          {manualFormError && (
            <div className="p-2.5 rounded-2xl bg-rose-950/25 border border-rose-800/40 text-rose-300 text-xs shadow-neu-inset-sm">
              {manualFormError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#D7C8B8] mb-1">
                Course Name <span className="text-[#D97706] font-bold">*</span>
              </label>
              <input
                type="text"
                required
                value={manualCourseName}
                onChange={(e) => setManualCourseName(e.target.value)}
                placeholder="e.g. Data Structures & Algorithms"
                className="w-full bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm rounded-2xl px-3 py-2 text-xs text-[#F5EBE0] focus:outline-none focus:border-[#D97706]/60 transition-all"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#D7C8B8] mb-1">
                Course Code <span className="text-[#D97706] font-bold">*</span>
              </label>
              <input
                type="text"
                required
                value={manualCourseCode}
                onChange={(e) => setManualCourseCode(e.target.value)}
                placeholder="e.g. CS-201"
                className="w-full bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm rounded-2xl px-3 py-2 text-xs text-[#F5EBE0] focus:outline-none focus:border-[#D97706]/60 transition-all uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#D7C8B8] mb-1">
                First Unit / Module <span className="text-[#D97706] font-bold">*</span>
              </label>
              <input
                type="text"
                required
                value={manualUnitName}
                onChange={(e) => setManualUnitName(e.target.value)}
                placeholder="e.g. Linked Lists & Pointer Operations"
                className="w-full bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm rounded-2xl px-3 py-2 text-xs text-[#F5EBE0] focus:outline-none focus:border-[#D97706]/60 transition-all"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#D7C8B8] mb-1">
                First Quest Title <span className="text-[#D97706] font-bold">*</span>
              </label>
              <input
                type="text"
                required
                value={manualQuestTitle}
                onChange={(e) => setManualQuestTitle(e.target.value)}
                placeholder="e.g. Master Singly Linked Lists"
                className="w-full bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm rounded-2xl px-3 py-2 text-xs text-[#F5EBE0] focus:outline-none focus:border-[#D97706]/60 transition-all"
              />
            </div>
          </div>

          <div className="p-4 rounded-3xl bg-[#2F231D] border border-[#F5EBE0]/10 shadow-neu-raised space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5 text-[#D97706]" />
                <span>Syllabus-Grounded Challenge &amp; Game Engine</span>
              </span>
              <div className="flex items-center gap-1 bg-[#17100D] p-1 rounded-xl border border-[#F5EBE0]/10">
                <button
                  type="button"
                  onClick={() => setManualGameMode('car-game')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                    manualGameMode === 'car-game'
                      ? 'bg-cyan-500 text-[#070918]'
                      : 'text-[#D7C8B8]'
                  }`}
                >
                  Car Game
                </button>
                <button
                  type="button"
                  onClick={() => setManualGameMode('temple-run')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                    manualGameMode === 'temple-run'
                      ? 'bg-[#D97706] text-white'
                      : 'text-[#D7C8B8]'
                  }`}
                >
                  Temple Run
                </button>
              </div>
            </div>
            <QuestionCountPicker
              variant="compact"
              tone="warm"
              label="Questions (5–20)"
              value={questionCount}
              onChange={handleQuestionCountChange}
            />
            <textarea
              rows={2}
              value={manualSyllabusExcerpt}
              onChange={(e) => setManualSyllabusExcerpt(e.target.value)}
              placeholder="Paste syllabus notes/topics for this unit to generate Car Game questions via AI..."
              className="w-full bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm rounded-xl px-3 py-2 text-xs text-[#F5EBE0] focus:outline-none focus:border-[#D97706]"
            />
            <div className="text-[10px] text-[#BCAAA4]">
              Or add a custom syllabus question directly (optional):
            </div>
            <input
              type="text"
              value={manualQuestionText}
              onChange={(e) => setManualQuestionText(e.target.value)}
              placeholder="Question prompt..."
              className="w-full bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm rounded-xl px-2.5 py-1.5 text-xs text-[#F5EBE0] focus:outline-none focus:border-[#D97706]"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={manualOptionA}
                onChange={(e) => setManualOptionA(e.target.value)}
                placeholder="Option A"
                className="w-full bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm rounded-xl px-2.5 py-1.5 text-xs text-[#F5EBE0] focus:outline-none focus:border-[#D97706]"
              />
              <input
                type="text"
                value={manualOptionB}
                onChange={(e) => setManualOptionB(e.target.value)}
                placeholder="Option B"
                className="w-full bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm rounded-xl px-2.5 py-1.5 text-xs text-[#F5EBE0] focus:outline-none focus:border-[#D97706]"
              />
            </div>
            {manualQuestionText.trim() && (
              <div className="flex items-center gap-3 text-[11px] text-[#D7C8B8]">
                <span>Correct answer:</span>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    checked={manualCorrectOption === 0}
                    onChange={() => setManualCorrectOption(0)}
                  />
                  Option A
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    checked={manualCorrectOption === 1}
                    onChange={() => setManualCorrectOption(1)}
                  />
                  Option B
                </label>
              </div>
            )}
          </div>

          <div className="p-4 rounded-3xl bg-[#2F231D] border border-[#F5EBE0]/10 shadow-neu-raised space-y-3">
            <span className="text-xs font-bold text-white block">
              Optional Exam / Boss Fight
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[10px] text-[#BCAAA4] mb-1">Exam Name</label>
                <input
                  type="text"
                  value={manualAssessmentName}
                  onChange={(e) => setManualAssessmentName(e.target.value)}
                  placeholder="e.g. Midterm 1"
                  className="w-full bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm rounded-xl px-2.5 py-1.5 text-xs text-[#F5EBE0] focus:outline-none focus:border-[#D97706]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#BCAAA4] mb-1">Exam Date</label>
                <input
                  type="date"
                  value={manualAssessmentDate}
                  onChange={(e) => setManualAssessmentDate(e.target.value)}
                  className="w-full bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm rounded-xl px-2 py-1.5 text-xs text-[#F5EBE0] focus:outline-none focus:border-[#D97706]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#BCAAA4] mb-1">Grading Weight %</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={manualAssessmentWeight}
                  onChange={(e) => setManualAssessmentWeight(e.target.value)}
                  placeholder="e.g. 25"
                  className="w-full bg-[#17100D] border border-[#F5EBE0]/08 shadow-neu-inset-sm rounded-xl px-2.5 py-1.5 text-xs text-[#F5EBE0] focus:outline-none focus:border-[#D97706]"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setStage('upload')}>
              Back to Upload
            </Button>
            <Button type="submit" variant="primary" size="md" disabled={isManualSaving}>
              <Play className="w-3.5 h-3.5 mr-1" />
              <span>{isManualSaving ? 'Saving...' : 'Create Course & Quest'}</span>
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
