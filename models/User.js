const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'admin'], default: 'student' },
  focusScore: { type: Number, default: 100 },
  enrolledCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
  completedCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
  certificates: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Certificate' }],
  completedLessons: [{
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
    lessonIndex: Number
  }]
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
