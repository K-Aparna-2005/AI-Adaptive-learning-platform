const express = require('express');
const router = express.Router();
const CourseRequest = require('../models/CourseRequest');
const Course = require('../models/Course');
const Quiz = require('../models/Quiz');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect, admin } = require('../middleware/auth');
const { GoogleGenAI } = require('@google/genai');
const yts = require('youtube-search-api');

// POST /api/course-requests - Student creates a new request
router.post('/', protect, async (req, res) => {
    try {
        const { topic, description } = req.body;
        if (!topic) return res.status(400).json({ message: 'Topic is required' });

        const newRequest = new CourseRequest({
            topic,
            description,
            student: req.user._id
        });

        await newRequest.save();

        // Notify admins of the new request
        try {
            const admins = await User.find({ role: 'admin' });
            const notifications = admins.map(admin => ({
                recipient: admin._id,
                message: `New Course Request: A student has proposed a new topic: "${topic}".`,
                type: 'request_update',
                link: '/admin#course-requests'
            }));
            await Notification.insertMany(notifications);
        } catch (notifyErr) {
            console.error("Admin notification error:", notifyErr);
        }

        res.status(201).json(newRequest);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// GET /api/course-requests/my-requests - Student view their own requests
router.get('/my-requests', protect, async (req, res) => {
    try {
        const requests = await CourseRequest.find({ student: req.user._id })
            .populate('courseId')
            .sort({ createdAt: -1 });
        res.json(requests);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// GET /api/course-requests - Admin view all requests
router.get('/', protect, admin, async (req, res) => {
    try {
        const requests = await CourseRequest.find()
            .populate('student', 'name email')
            .populate('courseId', 'title')
            .sort({ createdAt: -1 });
        res.json(requests);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// PUT /api/course-requests/:id/approve - Admin approves and generates course
router.put('/:id/approve', protect, admin, async (req, res) => {
    try {
        const request = await CourseRequest.findById(req.params.id);
        if (!request) return res.status(404).json({ message: 'Request not found' });
        if (request.status === 'Approved') return res.status(400).json({ message: 'Already approved' });

        let courseData;
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
            const prompt = `You are an expert curriculum designer. A student requested a course on: "${request.topic}".
Additional details: "${request.description || 'None'}"

Design a high-quality online course syllabus.
Return ONLY valid JSON representing the course. Do NOT include markdown formatting or backticks around the JSON.
Schema requirement:
{
  "title": "A captivating course title",
  "description": "A 2-sentence description of the course.",
  "category": "Technology",
  "difficultyLevel": "Beginner",
  "tags": ["tag1", "tag2", "tag3"],
  "lessons": [
    {
      "title": "Lesson 1: Intro",
      "searchQuery": "Exact Youtube search query to find the best tutorial video for this specific lesson",
      "quiz": [
        {
          "question": "Clear and conceptual multiple choice question",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctAnswer": 0,
          "explanation": "Brief explanation of why Option A is correct"
        }
      ]
    }
  ]
}
Requirements:
1. Exactly 5 sequential video lessons.
2. Exactly 10 high-quality multiple choice questions (MCQs) per lesson in the 'quiz' array.
3. Every question must have exactly 4 options.
4. 'correctAnswer' must be the index (0-3) of the correct option.`;

            const genAI = new GoogleGenAI(process.env.GEMINI_API_KEY);
            const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
            
            const result = await model.generateContent(prompt);
            const response = await result.response;
            let rawJson = response.text().trim();
            if (rawJson.startsWith('\`\`\`json')) rawJson = rawJson.replace(/^\`\`\`json/, '').replace(/\`\`\`$/, '').trim();
            else if (rawJson.startsWith('\`\`\`')) rawJson = rawJson.replace(/^\`\`\`/, '').replace(/\`\`\`$/, '').trim();

            courseData = JSON.parse(rawJson);
        } catch(e) {
            console.error("AI Error or Quota hit. Falling back to Procedural Generation:", e);
            // Procedural Fallback Curriculum
            courseData = {
                title: `${request.topic} Masterclass`,
                description: `A fast-tracked introductory course diving into ${request.topic}.`,
                category: "Technology",
                difficultyLevel: "Beginner",
                tags: [request.topic],
                lessons: [
                    { 
                        title: "Lesson 1: Introduction", 
                        searchQuery: `${request.topic} intro tutorial for beginners`,
                        quiz: Array(10).fill(0).map((_, i) => ({
                            question: `Basic concept question ${i+1} about ${request.topic}?`,
                            options: ["Correct Answer", "Distractor 1", "Distractor 2", "Distractor 3"],
                            correctAnswer: 0,
                            explanation: "This is a fundamental concept in this field."
                        }))
                    },
                    { 
                        title: "Lesson 2: Core Concepts", 
                        searchQuery: `${request.topic} core concepts explained`,
                        quiz: Array(10).fill(0).map((_, i) => ({
                            question: `Core concept question ${i+1} about ${request.topic}?`,
                            options: ["Distractor 1", "Correct Answer", "Distractor 2", "Distractor 3"],
                            correctAnswer: 1,
                            explanation: "Understanding this is crucial for the topic."
                        }))
                    },
                    { 
                        title: "Lesson 3: Practical Setup", 
                        searchQuery: `How to setup and install ${request.topic}`,
                        quiz: Array(10).fill(0).map((_, i) => ({
                            question: `Practical question ${i+1} about ${request.topic} setup?`,
                            options: ["Distractor 1", "Distractor 2", "Correct Answer", "Distractor 3"],
                            correctAnswer: 2,
                            explanation: "Correct setup ensures a smooth workflow."
                        }))
                    },
                    { 
                        title: "Lesson 4: Intermediate Techniques", 
                        searchQuery: `${request.topic} intermediate techniques`,
                        quiz: Array(10).fill(0).map((_, i) => ({
                            question: `Intermediate question ${i+1} about ${request.topic}?`,
                            options: ["Distractor 1", "Distractor 2", "Distractor 3", "Correct Answer"],
                            correctAnswer: 3,
                            explanation: "Intermediate skills separate fans from pros."
                        }))
                    },
                    { 
                        title: "Lesson 5: Project Build", 
                        searchQuery: `${request.topic} project build from scratch tutorial`,
                        quiz: Array(10).fill(0).map((_, i) => ({
                            question: `Project-based question ${i+1} about ${request.topic}?`,
                            options: ["Correct Answer", "Distractor 1", "Distractor 2", "Distractor 3"],
                            correctAnswer: 0,
                            explanation: "Building projects is the best way to learn."
                        }))
                    }
                ]
            };
        }

        // 2. Resolve YouTube links and prepare quiz data
        const finalLessons = [];
        const quizPayloads = [];

        for (let i = 0; i < (courseData.lessons || []).length; i++) {
            const lesson = courseData.lessons[i];
            try {
                // search youtube - Add "Part X" or "Lesson X" to ensure variety
                const query = `${lesson.searchQuery} lesson ${i+1}`;
                const ytRes = await yts.GetListByKeyword(query, false, 1);
                const youtubeId = (ytRes && ytRes.items && ytRes.items.length > 0 && ytRes.items[0].id) 
                    ? ytRes.items[0].id 
                    : 'dQw4w9WgXcQ';

                finalLessons.push({
                    title: lesson.title,
                    youtubeId: youtubeId
                });

                quizPayloads.push(lesson.quiz || []);
            } catch (err) {
                console.error("YouTube search error for query:", lesson.searchQuery, err);
                finalLessons.push({
                    title: lesson.title,
                    youtubeId: 'dQw4w9WgXcQ'
                });
                quizPayloads.push(lesson.quiz || []);
            }
        }

        // 3. Save the new course
        const newCourse = new Course({
            title: courseData.title || `Mastering ${request.topic}`,
            description: courseData.description || `An automatically generated course about ${request.topic}.`,
            category: courseData.category || 'Technology',
            difficultyLevel: courseData.difficultyLevel || 'Beginner',
            tags: courseData.tags || [request.topic],
            imageUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=600&fit=crop', 
            lessons: finalLessons
        });

        const savedCourse = await newCourse.save();

        // 4. Create and link Quizzes
        for (let i = 0; i < quizPayloads.length; i++) {
            if (quizPayloads[i] && quizPayloads[i].length > 0) {
                const newQuiz = new Quiz({
                    courseId: savedCourse._id,
                    lessonIndex: i,
                    questions: quizPayloads[i]
                });
                const savedQuiz = await newQuiz.save();
                
                // Link back to lesson
                savedCourse.lessons[i].quizId = savedQuiz._id;
            }
        }
        await savedCourse.save();

        // 5. Auto-enroll the requesting student
        try {
            const studentUser = await User.findById(request.student);
            if (studentUser && !studentUser.enrolledCourses.includes(savedCourse._id)) {
                studentUser.enrolledCourses.push(savedCourse._id);
                await studentUser.save();
            }
        } catch (enrollErr) {
            console.error("Auto-enroll error:", enrollErr);
        }

        // 6. Update the request
        request.status = 'Approved';
        request.courseId = savedCourse._id;
        await request.save();

        // 7. Notify all students about the new course
        try {
            const students = await User.find({ role: 'student' });
            const notifications = students.map(student => ({
                recipient: student._id,
                message: `Course Added: "${savedCourse.title}" is now live and available in the library!`,
                type: 'new_course',
                link: `/course/${savedCourse._id}`
            }));
            await Notification.insertMany(notifications);
        } catch (notifyErr) {
            console.error("Mass notification error:", notifyErr);
        }

        res.json({ message: 'Course generated with full quizzes and student enrolled successfully', course: savedCourse, request });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
});

// DELETE /api/course-requests/:id - Admin rejects/deletes request
router.delete('/:id', protect, admin, async (req, res) => {
    try {
        await CourseRequest.findByIdAndDelete(req.params.id);
        res.json({ message: 'Request deleted' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
