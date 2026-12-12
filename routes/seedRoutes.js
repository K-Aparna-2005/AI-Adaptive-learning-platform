const express = require('express');
const router = express.Router();
const Course = require('../models/Course');
const Quiz = require('../models/Quiz');

const sampleCourses = [
    {
        title: "C Programming",
        category: "Programming",
        imageUrl: `http://localhost:5000/images/c.png`,
        lessons: [
            { title: "Introduction to C", youtubeId: "KJgsSFOSQv0" },
            { title: "Variables & Data Types", youtubeId: "8PopR3x-VMY" },
            { title: "Logical Operators", youtubeId: "KJgsSFOSQv0" }
        ]
    },
    {
        title: "Java Masterclass",
        category: "Programming",
        imageUrl: `http://localhost:5000/images/java.png`,
        lessons: [
            { title: "Java Fundamentals", youtubeId: "A74TOX803D0" },
            { title: "Object Oriented Programming", youtubeId: "WPvGqX-TXP0" }
        ]
    },
    {
        title: "Python for Beginners",
        category: "Programming",
        imageUrl: `http://localhost:5000/images/python.png`,
        lessons: [
            { title: "Intro to Python", youtubeId: "kqtD5dpn9C8" },
            { title: "Functions & Loops", youtubeId: "WGJJIrtnfpk" }
        ]
    },
    {
        title: "C++ Programming",
        category: "Programming",
        imageUrl: `http://localhost:5000/images/cpp.png`,
        lessons: [
            { title: "C++ Basics", youtubeId: "vLnHmqGf9Ic" },
            { title: "Pointers and Memory", youtubeId: "KJgsSFOSQv0" }
        ]
    },
    {
        title: "Data Structures & Algorithms",
        category: "Computer Science",
        imageUrl: `http://localhost:5000/images/dsa.png`,
        lessons: [
            { title: "Big O Notation", youtubeId: "RBSGKlAvoiM" },
            { title: "Linked Lists", youtubeId: "0-vVz7uS4rE" }
        ]
    },
    {
        title: "Operating Systems",
        category: "Computer Science",
        imageUrl: `http://localhost:5000/images/os.png`,
        lessons: [
            { title: "Processes & Threads", youtubeId: "mXw9ruZaxzQ" },
            { title: "CPU Scheduling", youtubeId: "K_v67ETo3hA" }
        ]
    },
    {
        title: "Database Management (SQL)",
        category: "Software Engineering",
        imageUrl: `http://localhost:5000/images/sql.png`,
        lessons: [
            { title: "Introduction to SQL", youtubeId: "HXV3zeQKqGY" },
            { title: "Joins and Queries", youtubeId: "UrYLYV7WvHU" }
        ]
    },
    {
        title: "Data Communication & Networking",
        category: "Communication",
        imageUrl: `http://localhost:5000/images/networking.png`,
        lessons: [
            { title: "OSI Model", youtubeId: "IPvYjX9Bas8" },
            { title: "TCP/IP Suite", youtubeId: "rL8X2afSveM" }
        ]
    },
    {
        title: "Data Mining & Warehousing",
        category: "Data Science",
        imageUrl: `http://localhost:5000/images/datamining.png`,
        lessons: [
            { title: "Data Mining Intro", youtubeId: "WBy9X8Y7mI4" },
            { title: "Association Rules", youtubeId: "jX8mHeXpBqU" }
        ]
    },
    {
        title: "Software Engineering",
        category: "Software Engineering",
        imageUrl: `http://localhost:5000/images/se.png`,
        lessons: [
            { title: "SDLC Models", youtubeId: "IrGZ63n0X9s" },
            { title: "Agile Methodology", youtubeId: "WBy9X8Y7mI4" }
        ]
    },
    {
        title: "Generative AI & Prompt Engineering",
        category: "Artificial Intelligence",
        imageUrl: `http://localhost:5000/images/ai.png`,
        lessons: [
            { title: "Intro to Large Language Models", youtubeId: "zjkBMFhNj_g" },
            { title: "Advanced Prompting Techniques", youtubeId: "jC4v5AS4ART" }
        ]
    },
    {
        title: "Full-Stack Next.js 14",
        category: "Web Development",
        imageUrl: `http://localhost:5000/images/nextjs.png`,
        lessons: [
            { title: "React Server Components", youtubeId: "Vqa9NMzF3qc" },
            { title: "Routing and Server Actions", youtubeId: "c2Z4B1x6g4M" }
        ]
    },
    {
        title: "Web3 & Blockchain Fundamentals",
        category: "Blockchain",
        imageUrl: `http://localhost:5000/images/web3.png`,
        lessons: [
            { title: "How Bitcoin Works", youtubeId: "bBC-nXj3Ng4" },
            { title: "Smart Contracts & Solidity", youtubeId: "v_hE_FWad_U" }
        ]
    },
    {
        title: "Cloud Architecture (AWS)",
        category: "Cloud Computing",
        imageUrl: `http://localhost:5000/images/aws.png`,
        lessons: [
            { title: "AWS EC2 & S3 Basics", youtubeId: "k1EYrtH88y" },
            { title: "Serverless with Lambda", youtubeId: "eOBq__h2XjQ" }
        ]
    },
    {
        title: "Cybersecurity & Ethical Hacking",
        category: "Security",
        imageUrl: `http://localhost:5000/images/cybersecurity.png`,
        lessons: [
            { title: "Network Penetration Basics", youtubeId: "3Kq1MIfTWCE" },
            { title: "Common Web Vulnerabilities", youtubeId: "V5brC33A8" }
        ]
    }
];

router.get('/', async (req, res) => {
    try {
        await Course.deleteMany({});
        await Quiz.deleteMany({});

        const createdCourses = await Course.create(sampleCourses);
        const User = require('../models/User');
        const student = await User.findOne({ email: 'student@gmail.com' });
        if (student) {
            // Auto-enroll in first 3 courses for testing
            student.enrolledCourses = createdCourses.slice(0, 3).map(c => c._id);
            await student.save();
        }

        // Add 10 questions to EACH quiz
        for (const course of createdCourses) {
            for (let i = 0; i < course.lessons.length; i++) {
                const lesson = course.lessons[i];
                await Quiz.create({
                    courseId: course._id,
                    lessonIndex: i,
                    questions: Array.from({ length: 10 }).map((_, qIdx) => ({
                        question: `Question ${qIdx + 1} for ${lesson.title}: What is the core concept being discussed in this ${course.category} module?`,
                        options: [
                            "Understanding basic syntax and control flow",
                            "Managing memory allocation and efficiency",
                            "Designing scalable architectural patterns",
                            "Implementing secure data encryption"
                        ],
                        correctAnswer: 0,
                        explanation: `This question tests your fundamental understanding of the topic: ${lesson.title}.`
                    }))
                });
            }
        }

        res.json({ message: "Database seeded with robust local images", courses: createdCourses });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
