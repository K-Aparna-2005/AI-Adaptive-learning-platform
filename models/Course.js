const mongoose = require('mongoose');

const CourseSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String },
    imageUrl: { type: String },
    lessons: [{
        youtubeId: { type: String, required: true },
        title: { type: String, required: true },
        quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz' }
    }],
    tags: [{ type: String }],
    category: { type: String },
    difficultyLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' }
}, { timestamps: true });

module.exports = mongoose.model('Course', CourseSchema);
