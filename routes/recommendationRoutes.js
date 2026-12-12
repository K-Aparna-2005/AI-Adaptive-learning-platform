const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Course = require('../models/Course');
const User = require('../models/User');

router.get('/', protect, async (req, res) => {
    try {
        const user = await User.findById(req.user._id).populate('completedCourses enrolledCourses');
        const allCourses = await Course.find();

        // Ensure we handle cases where populated arrays might be empty or undefined
        const completedCourseIds = (user.completedCourses || []).map(c => c._id.toString());
        const enrolledCourseIds = (user.enrolledCourses || []).map(c => c._id.toString());

        // Extract metadata from completed courses to build user affinity profile
        const userTags = new Set();
        const userCategories = new Set();
        
        (user.completedCourses || []).forEach(course => {
            if (course.tags) course.tags.forEach(tag => userTags.add(tag.toLowerCase()));
            if (course.category) userCategories.add(course.category.toLowerCase());
        });

        // Filter out courses already taken or enrolled
        let availableCourses = allCourses.filter(course => 
            !completedCourseIds.includes(course._id.toString()) && 
            !enrolledCourseIds.includes(course._id.toString())
        );

        // Score courses
        const scoredCourses = availableCourses.map(course => {
            let score = 0;
            let matchReasons = [];

            // 1. Tag Matching (+2 points per tag)
            if (course.tags) {
                const matchingTags = course.tags.filter(tag => userTags.has(tag.toLowerCase()));
                if (matchingTags.length > 0) {
                    score += matchingTags.length * 2;
                    matchReasons.push(`shares topics like '${matchingTags[0]}' with your past courses`);
                }
            }

            // 2. Category Matching (+1 point)
            if (course.category && userCategories.has(course.category.toLowerCase())) {
                score += 1;
                matchReasons.push(`in exploring more ${course.category} courses`);
            }

            let reason = '';
            if (score > 0) {
                reason = `Because you've shown interest ${matchReasons.join(' and ')}.`;
            } else {
                reason = 'Trending in the catalog for your skill level.'; // Fallback
            }

            return {
                ...course.toObject(),
                score,
                reason
            };
        });

        // Sort by score descending
        scoredCourses.sort((a, b) => b.score - a.score);

        // Return top 4 recommendations
        res.status(200).json(scoredCourses.slice(0, 4));

    } catch (error) {
        console.error('Recommendations Error:', error);
        res.status(500).json({ message: 'Server error fetching recommendations' });
    }
});

module.exports = router;
