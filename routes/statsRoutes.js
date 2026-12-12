const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Submission = require('../models/Submission');
const User = require('../models/User');
const Course = require('../models/Course');

// @route   GET api/stats
// @desc    Get real-time statistics for the logged-in student
// @access  Private
router.get('/', protect, async (req, res) => {
    try {
        const userId = req.user._id;

        // 1. Get all submissions for the user
        const submissions = await Submission.find({ studentId: userId }).populate('courseId');

        // 2. Knowledge Score (Average score)
        const knowledgeScore = submissions.length > 0
            ? Math.round(submissions.reduce((acc, s) => acc + s.score, 0) / submissions.length)
            : 0;

        // 3. Learning Hours (Estimate: each submission/lesson passed = 2 hours)
        const uniqueLessons = [...new Set(submissions.filter(s => s.passed).map(s => s.quizId.toString()))];
        const learningHours = uniqueLessons.length * 2;

        const user = await User.findById(userId).populate('certificates');
        const completedCourses = user.certificates.length;
        const activeCoursesCount = user.enrolledCourses.length - completedCourses;
        const focusScore = user.focusScore || 100;

        // 4. Streak Logic
        let streak = 0;
        if (submissions.length > 0) {
            const sortedDates = submissions
                .map(s => new Date(s.createdAt).toDateString())
                .filter((v, i, a) => a.indexOf(v) === i)
                .map(d => new Date(d))
                .sort((a, b) => b - a);

            let current = new Date(new Date().toDateString());
            for (let date of sortedDates) {
                const diffTime = Math.abs(current - date);
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                if (diffDays <= 1) {
                    streak++;
                    current = date;
                } else {
                    break;
                }
            }
        }

        // 5. Historical Activity (Last 7 Days)
        const history = [];
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const today = new Date();
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(today.getDate() - i);
            const dateStr = d.toDateString();
            const count = submissions.filter(s => new Date(s.createdAt).toDateString() === dateStr).length;
            history.push({
                day: days[d.getDay()],
                count: count,
                value: count * 10 // scale for chart
            });
        }

        // 6. Skill Data (Aggregate by course title or generic categories)
        const skillMap = {};
        submissions.forEach(s => {
            const category = s.courseId?.title || 'General';
            if (!skillMap[category]) {
                skillMap[category] = { total: 0, count: 0 };
            }
            skillMap[category].total += s.score;
            skillMap[category].count += 1;
        });

        const skills = Object.keys(skillMap).map(name => ({
            name: name.length > 20 ? name.substring(0, 17) + '...' : name,
            val: Math.round(skillMap[name].total / skillMap[name].count),
            color: 'blue'
        })).slice(0, 3);

        // Fill in defaults if empty
        if (skills.length === 0) {
            skills.push({ name: 'Foundations', val: 0, color: 'blue' });
            skills.push({ name: 'Architecture', val: 0, color: 'indigo' });
            skills.push({ name: 'Algorithms', val: 0, color: 'emerald' });
        }

        // 7. Course Progress Map
        const progressMap = {};
        for (const courseId of user.enrolledCourses) {
            const course = await Course.findById(courseId);
            if (course) {
                const totalLessons = course.lessons.length;
                if (totalLessons === 0) {
                    progressMap[courseId] = 0;
                    continue;
                }
                const passedLessons = submissions.filter(s =>
                    s.courseId?._id.toString() === courseId.toString() && s.passed
                ).length;
                progressMap[courseId] = Math.min(100, Math.round((passedLessons / totalLessons) * 100));
            }
        }

        // 8. Recent Submissions (for Neural Feed Activity Timeline)
        const recentSubmissions = await Submission.find({ studentId: userId })
            .sort({ createdAt: -1 })
            .limit(5)
            .populate('courseId', 'title');

        // 9. Confidence vs Accuracy Insights
        let overconfidentCount = 0;
        let underconfidentCount = 0;
        let alignedCount = 0;
        let totalWithConfidence = 0;

        submissions.forEach(sub => {
            if (sub.confidenceLevels && sub.confidenceLevels.length > 0) {
                let highCount = sub.confidenceLevels.filter(c => c === 'High').length;
                let lowCount = sub.confidenceLevels.filter(c => c === 'Low').length;
                
                let avgConfidence = 'Medium';
                if (highCount >= sub.confidenceLevels.length / 2) avgConfidence = 'High';
                else if (lowCount >= sub.confidenceLevels.length / 2) avgConfidence = 'Low';

                if (avgConfidence === 'High' && sub.score < 70) overconfidentCount++;
                else if (avgConfidence === 'Low' && sub.score >= 80) underconfidentCount++;
                else alignedCount++;
                totalWithConfidence++;
            }
        });
        const confidenceInsights = { overconfidentCount, underconfidentCount, alignedCount, totalWithConfidence };

        res.json({
            learningHours,
            streak,
            knowledgeScore,
            completedCourses,
            activeCourses: activeCoursesCount,
            history,
            skills,
            progressMap,
            recentSubmissions,
            focusScore,
            confidenceInsights,
            certificates: user.certificates
        });


    } catch (error) {
        console.error('Stats Error:', error);
        res.status(500).json({ message: "Error calculating analytics" });
    }
});

// @route   POST api/stats/record-distraction
// @desc    Record a distraction event (tab switch)
// @access  Private
router.post('/record-distraction', protect, async (req, res) => {
    try {
        const userId = req.user._id;
        const user = await User.findById(userId);
        
        // Decrease focus score by 5 (min 0)
        user.focusScore = Math.max(0, (user.focusScore || 100) - 5);
        await user.save();

        res.json({ message: "Distraction recorded", focusScore: user.focusScore });
    } catch (error) {
        console.error('Record Distraction Error:', error);
        res.status(500).json({ message: "Error recording distraction" });
    }
});

module.exports = router;
