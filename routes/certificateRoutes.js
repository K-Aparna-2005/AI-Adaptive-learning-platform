const express = require('express');
const router = express.Router();
const Certificate = require('../models/Certificate');
const { protect } = require('../middleware/auth');

// Get student's certificates
router.get('/', protect, async (req, res) => {
    try {
        const certificates = await Certificate.find({ studentId: req.user._id }).populate('courseId', 'title');
        res.json(certificates);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
