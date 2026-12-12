const mongoose = require('mongoose');

const SubmissionSchema = new mongoose.Schema({
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    score: { type: Number, required: true },
    passed: { type: Boolean, required: true },
    answers: [{ type: Number }],
    confidenceLevels: [{ type: String, enum: ['Low', 'Medium', 'High'] }],
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    nextRevisionDate: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('Submission', SubmissionSchema);
