const express = require('express');
const router = express.Router();
const Quiz = require('../models/Quiz');
const Submission = require('../models/Submission');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const Course = require('../models/Course');
const { GoogleGenAI } = require('@google/genai');
const { generateCertificate } = require('../services/certificateService');
const { sendScoreEmail } = require('../services/emailService');
const Certificate = require('../models/Certificate');

// Get quiz by course and lesson index
router.get('/:courseId/:lessonIndex', protect, async (req, res) => {
    try {
        let quiz = await Quiz.findOne({
            courseId: req.params.courseId,
            lessonIndex: req.params.lessonIndex
        });

        // Auto-delete defective or generic fallback quizzes
        const isFallback = quiz && quiz.questions && quiz.questions[0] && quiz.questions[0].question.startsWith('Knowledge check');
        if (quiz && (isFallback || (quiz.questions && quiz.questions.length < 10))) {
            console.log("Defective or Fallback quiz found. Deleting to trigger AI regeneration...");
            await Quiz.deleteOne({ _id: quiz._id });
            quiz = null;
        }

        if (!quiz) {
            // No quiz exists, dynamically generate one using Gemini AI
            console.log("Quiz not found in DB. Generating via AI...");

            const course = await Course.findById(req.params.courseId);
            if (!course || !course.lessons[req.params.lessonIndex]) {
                return res.status(404).json({ message: 'Course or Lesson not found' });
            }

            const lessonTitle = course.lessons[req.params.lessonIndex].title;
            const courseTitle = course.title;

            // --- ADAPTIVE LOGIC ---
            // Calculate difficulty based on student's last submission for this course
            let targetDifficulty = 'medium';
            const lastSubmission = await Submission.findOne({ 
                studentId: req.user._id, 
                courseId: req.params.courseId 
            }).sort({ createdAt: -1 });

            if (lastSubmission) {
                const lastScore = lastSubmission.score;
                if (lastScore < 50) targetDifficulty = 'easy';
                else if (lastScore > 80) targetDifficulty = 'hard';
                else targetDifficulty = 'medium';
                console.log(`Adaptive focus detected. Last Score: ${lastScore}%. Target Difficulty: ${targetDifficulty.toUpperCase()}`);
            } else {
                console.log("No previous submissions found for this course. Defaulting to MEDIUM difficulty.");
            }

            if (!process.env.GEMINI_API_KEY) {
                console.log("No GEMINI_API_KEY found. Generating a smart fallback quiz based on lesson title...");
                // (Existing fallback logic remains the same)
                const generatedQuestions = [
                    {
                        question: `What is the primary core concept taught in "${lessonTitle}"?`,
                        options: [
                            `The fundamental mechanics of ${lessonTitle}`,
                            `Advanced theoretical physics`,
                            `Historical background of ${courseTitle}`,
                            `Basic data entry`
                        ],
                        correctAnswer: 0
                    },
                    {
                        question: `Why is understanding "${lessonTitle}" critical for this course?`,
                        options: [
                            `It forms the necessary foundation for later advanced topics.`,
                            `It is completely optional and can be skipped if needed.`,
                            `It replaces all previous modules entirely.`,
                            `It is only useful for legacy application support.`
                        ],
                        correctAnswer: 0
                    },
                    {
                        question: `Which of the following is most likely a true statement based on "${lessonTitle}"?`,
                        options: [
                            `Proper implementation requires careful attention to the principles discussed.`,
                            `The concepts can be safely ignored by beginners.`,
                            `This topic is universally deprecated.`,
                            `It always guarantees 100% bug-free code.`
                        ],
                        correctAnswer: 0
                    },
                    {
                        question: `How does the material in "${lessonTitle}" integrate with ${courseTitle}?`,
                        options: [
                            `It serves as a core pillar connecting various concepts together.`,
                            `It is an unrelated tangent meant only for enrichment.`,
                            `It contradicts earlier modules.`,
                            `It is used strictly for writing automated tests.`
                        ],
                        correctAnswer: 0
                    },
                    {
                        question: `What is the most effective way to master the topic of "${lessonTitle}"?`,
                        options: [
                            `Consistent practice and reviewing the specific mechanics discussed in the video.`,
                            `Memorizing the video timestamp.`,
                            `Guessing on the final assessment until passing.`,
                            `Skipping ahead to the final exam immediately.`
                        ],
                        correctAnswer: 0
                    }
                ];

                quiz = await Quiz.create({
                    courseId: req.params.courseId,
                    lessonIndex: req.params.lessonIndex,
                    questions: generatedQuestions
                });
                console.log(`Successfully generated and saved fallback quiz for lesson ${req.params.lessonIndex}`);
            } else {
                let transcriptText = "";
                const videoId = course.lessons[req.params.lessonIndex].youtubeId;
                
                try {
                    // Check cache first
                    const fs = require('fs');
                    const cachePath = path.join(__dirname, '../data/transcriptCache.json');
                    if (fs.existsSync(cachePath)) {
                        const cache = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
                        if (cache[videoId]) {
                            transcriptText = cache[videoId];
                            console.log(`Using cached content for video: ${videoId}`);
                        }
                    }

                    if (!transcriptText && videoId) {
                        const { YoutubeTranscript } = await import('youtube-transcript');
                        console.log(`Fetching live transcript for video: ${videoId}`);
                        const transcriptItems = await YoutubeTranscript.fetchTranscript(videoId);
                        transcriptText = transcriptItems.map(item => item.text).join(' ').substring(0, 10000); 
                        console.log(`Successfully fetched live transcript (${transcriptText.length} chars)`);
                    }
                } catch (trError) {
                    console.error("Could not fetch transcript/cache, falling back to title-based generation:", trError.message);
                }

                const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
                const safeLessonTitle = lessonTitle || `Lesson ${parseInt(req.params.lessonIndex) + 1}`;
                
                let prompt = "";
                if (transcriptText) {
                    prompt = `You are an expert software engineering tutor. 
A student just watched a video lesson titled: "${safeLessonTitle}" (Part of course: ${courseTitle}).
Below is the transcript of the video:
---
${transcriptText}
---
Generate EXACTLY 10 UNIQUE multiple choice questions testing the core concepts explained in the video.
TARGET DIFFICULTY: ${targetDifficulty.toUpperCase()}

CRITICAL INSTRUCTIONS:
1. The questions MUST be derived from the provided transcript.
2. Tailor complexity to ${targetDifficulty.toUpperCase()} difficulty. 
   - EASY: Focus on basic definitions and core facts.
   - MEDIUM: Focus on application and understanding of concepts.
   - HARD: Focus on edge cases, complex logic, and debugging scenarios.
3. You MUST generate 10 ENTIRELY DIFFERENT questions.
4. Return ONLY a valid JSON array. No markdown formatting.
Each object: {"question": string, "options": [4 unique strings], "correctAnswer": int(0-3), "explanation": string}
`;
                } else {
                    prompt = `You are an expert software engineering tutor.
A student just watched a video lesson titled: "${safeLessonTitle}" (Part of course: ${courseTitle}).
Generate EXACTLY 10 UNIQUE multiple choice questions.
TARGET DIFFICULTY: ${targetDifficulty.toUpperCase()}

CRITICAL INSTRUCTIONS:
1. Tailor complexity to ${targetDifficulty.toUpperCase()} difficulty.
2. You MUST generate 10 ENTIRELY DIFFERENT questions.
3. Return ONLY a valid JSON array. No markdown formatting.
Each object: {"question": string, "options": [4 unique strings], "correctAnswer": int(0-3), "explanation": string}
`;
                }

                try {
                    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
                    const modelName = 'models/gemini-2.0-flash';
                    
                    console.log(`Generating adaptive quiz: ${modelName} | Level: ${targetDifficulty}`);

                    const result = await ai.models.generateContent({
                        model: modelName,
                        contents: [{ role: 'user', parts: [{ text: prompt }] }]
                    });

                    // Comprehensive text extraction
                    let rawText = "";
                    if (result && result.text) rawText = typeof result.text === 'function' ? result.text() : result.text;
                    else if (result && result.response) rawText = typeof result.response.text === 'function' ? result.response.text() : result.response.text;
                    
                    if (!rawText) throw new Error("AI returned empty response");
                    rawText = rawText.trim();

                    // Aggressive JSON extraction using regex to handle any conversational noise
                    const jsonRegex = /\[\s*\{[\s\S]*\}\s*\]/;
                    const match = rawText.match(jsonRegex);
                    
                    if (!match) {
                        console.error("AI Response did not contain valid JSON array. Raw:", rawText.substring(0, 100));
                        throw new Error("Invalid AI JSON structure");
                    }

                    const generatedQuestions = JSON.parse(match[0]);

                    quiz = await Quiz.create({
                        courseId: req.params.courseId,
                        lessonIndex: req.params.lessonIndex,
                        questions: generatedQuestions,
                        difficulty: targetDifficulty
                    });
                    console.log(`Successfully generated AI quiz (${targetDifficulty}) with ${generatedQuestions.length} questions.`);

                } catch (aiError) {
                    console.error("AI Logic Failed. Falling back to Procedural:", aiError.message);
                    
                    const fallbackQuestions = Array(10).fill(0).map((_, i) => ({
                        question: i === 0 
                            ? `Primary objective of "${safeLessonTitle}"?`
                            : `Important technical detail #${i+1} in ${courseTitle}?`,
                        options: [
                            "Understanding core syntax and logic",
                            "Memory management and optimization",
                            "Scaling distributed architectures",
                            "Implementing security protocols"
                        ],
                        correctAnswer: 0,
                        explanation: "This tests a fundamental pillar of the topic."
                    }));

                    quiz = await Quiz.create({
                        courseId: req.params.courseId,
                        lessonIndex: req.params.lessonIndex,
                        questions: fallbackQuestions
                    });
                    console.log(`Successfully saved fallback quiz for lesson ${req.params.lessonIndex}`);
                }
            }
        }

        if (!quiz) {
            return res.status(500).json({ message: 'Quiz generation failed. Please refresh.' });
        }

        // Don't send correct answers to client
        const safeQuiz = quiz.toObject();
        safeQuiz.questions.forEach(q => delete q.correctAnswer);
        res.json(safeQuiz);
    } catch (error) {
        console.error("Quiz Fetch Error:", error);
        res.status(500).json({ message: error.message });
    }
});

// Submit a quiz
router.post('/submit/:quizId', protect, async (req, res) => {
    try {
        const { answers, confidenceLevels } = req.body; // array of submitted option indexes and confidence
        const quiz = await Quiz.findById(req.params.quizId);
        if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

        let correctCount = 0;
        quiz.questions.forEach((q, index) => {
            if (answers[index] === q.correctAnswer) {
                correctCount++;
            }
        });

        const score = (correctCount / quiz.questions.length) * 100;
        const passed = score >= 60;

        // If passed, add to user's completed lessons array
        if (passed) {
            const alreadyCompleted = req.user.completedLessons && req.user.completedLessons.some(cl => 
                cl.courseId.toString() === quiz.courseId.toString() && cl.lessonIndex === quiz.lessonIndex
            );
            if (!alreadyCompleted) {
                if (!req.user.completedLessons) req.user.completedLessons = [];
                req.user.completedLessons.push({ courseId: quiz.courseId, lessonIndex: quiz.lessonIndex });
                await req.user.save();
            }
        }

        // Calculate next revision date
        const nextRevisionDate = new Date();
        if (passed) {
            nextRevisionDate.setDate(nextRevisionDate.getDate() + 7);
        } else {
            nextRevisionDate.setDate(nextRevisionDate.getDate() + 1);
        }

        const submission = await Submission.create({
            studentId: req.user._id,
            quizId: quiz._id,
            courseId: quiz.courseId,
            score,
            passed,
            answers,
            confidenceLevels,
            difficulty: quiz.difficulty || 'medium',
            nextRevisionDate
        });

        const course = await Course.findById(quiz.courseId);
        const hasNextLesson = course && (quiz.lessonIndex + 1) < course.lessons.length;

        let certificateUrl = null;
        if (passed && course) {
            // Check if course is fully completed
            const completedForThisCourse = req.user.completedLessons
                ? req.user.completedLessons.filter(cl => cl.courseId.toString() === quiz.courseId.toString())
                : [];
            
            const uniqueCompletedIndices = new Set(completedForThisCourse.map(cl => cl.lessonIndex));

            if (uniqueCompletedIndices.size >= course.lessons.length) {
                // Check if they already have the certificate generated
                const existingCert = await Certificate.findOne({ studentId: req.user._id, courseId: quiz.courseId });
                
                if (!existingCert) {
                    certificateUrl = await generateCertificate(req.user, quiz.courseId);
                } else {
                    certificateUrl = existingCert.pdfUrl;
                }
                
                // Add to completedCourses unique-set
                if (!req.user.completedCourses.includes(quiz.courseId.toString())) {
                    req.user.completedCourses.push(quiz.courseId);
                    await req.user.save();
                }
            }
        }

        // Notify user via email (async)
        sendScoreEmail(req.user.email, req.user.name, score, passed, certificateUrl, nextRevisionDate).catch(console.error);

        res.json({
            score,
            passed,
            correctCount,
            totalQuestions: quiz.questions.length,
            certificateUrl,
            hasNextLesson
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Get all submissions for logged-in user
router.get('/submissions', protect, async (req, res) => {
    try {
        const submissions = await Submission.find({ studentId: req.user._id })
            .populate('courseId', 'title')
            .sort({ createdAt: -1 });
        res.json(submissions);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
