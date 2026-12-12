const express = require('express');
const router = express.Router();
const Course = require('../models/Course');
const User = require('../models/User');
const { protect, admin } = require('../middleware/auth');
const Certificate = require('../models/Certificate');

// Get all courses
router.get('/', async (req, res) => {
    try {
        const courses = await Course.find({}).select('-lessons.youtubeId');
        res.json(courses);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Get a single course details
router.get('/:id', protect, async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);
        if (!course) return res.status(404).json({ message: 'Course not found' });

        // Check if user is enrolled (Robust String Comparison)
        const isEnrolled = req.user.enrolledCourses && req.user.enrolledCourses.some(id => {
            const courseIdStr = course._id ? course._id.toString() : '';
            const userIdStr = id ? (typeof id === 'string' ? id : id._id ? id._id.toString() : id.toString()) : '';
            return courseIdStr === userIdStr;
        });

        if (!isEnrolled && req.user.role !== 'admin') {
            // Hide video IDs if not enrolled
            const safeCourse = course.toObject();
            safeCourse.lessons.forEach(l => {
                delete l.youtubeId;
            });
            return res.json(safeCourse);
        }

        res.json(course);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Enroll in a course
router.post('/enroll/:id', protect, async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);
        if (!course) return res.status(404).json({ message: 'Course not found' });

        const alreadyEnrolled = req.user.enrolledCourses.some(eId => eId.toString() === course._id.toString());
        if (!alreadyEnrolled) {
            req.user.enrolledCourses.push(course._id);
            await req.user.save();
        }

        res.json({ message: 'Enrolled successfully', enrolledCourses: req.user.enrolledCourses });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Admin: Get all users with stats
router.get('/admin/users', protect, admin, async (req, res) => {
    try {
        const users = await User.find({ role: 'student' }).populate('enrolledCourses certificates');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Admin: Get platform-wide analytics
router.get('/admin/analytics', protect, admin, async (req, res) => {
    try {
        const totalUsers = await User.countDocuments({ role: 'student' });
        const totalCourses = await Course.countDocuments();
        
        // Sum total certificates issued
        const certCount = await Certificate.countDocuments();

        // Calculate average system focus score
        const users = await User.find({ role: 'student' }).select('focusScore');
        const avgFocusScore = users.length > 0 
            ? Math.round(users.reduce((acc, user) => acc + (user.focusScore || 100), 0) / users.length) 
            : 100;

        res.json({
            totalUsers,
            totalCourses,
            totalCertificates: certCount,
            avgFocusScore
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Admin: Delete a user
router.delete('/admin/users/:id', protect, admin, async (req, res) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        res.json({ message: 'User deleted' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Admin: Create a new course
router.post('/', protect, admin, async (req, res) => {
    try {
        const course = new Course(req.body);
        const savedCourse = await course.save();
        res.status(201).json(savedCourse);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Admin: Update a course
router.put('/:id', protect, admin, async (req, res) => {
    try {
        const updatedCourse = await Course.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!updatedCourse) return res.status(404).json({ message: 'Course not found' });
        res.json(updatedCourse);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Admin: Delete a course
router.delete('/:id', protect, admin, async (req, res) => {
    try {
        const deletedCourse = await Course.findByIdAndDelete(req.params.id);
        if (!deletedCourse) return res.status(404).json({ message: 'Course not found' });
        res.json({ message: 'Course deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
