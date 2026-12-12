const mongoose = require('mongoose');

const CourseRequestSchema = new mongoose.Schema({
    topic: { 
        type: String, 
        required: true 
    },
    description: {
        type: String,
        default: ''
    },
    student: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    status: { 
        type: String, 
        enum: ['Pending', 'Approved', 'Rejected'], 
        default: 'Pending' 
    },
    courseId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Course' 
    }
}, { timestamps: true });

module.exports = mongoose.model('CourseRequest', CourseRequestSchema);
