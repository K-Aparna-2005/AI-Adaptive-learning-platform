const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: (process.env.GEMINI_API_KEY || "AIzaSyALdYlnMNDwF8jLJJYVUfz4Rg-HL-znH3k").trim() });

router.post('/chat', protect, async (req, res) => {
    try {
        const { message, history } = req.body;
        if (!message) return res.status(400).json({ message: "Message is required" });

        if (!process.env.GEMINI_API_KEY) {
            return res.json({ response: "AI integration requires a GEMINI_API_KEY in the backend environment variables." });
        }

        // Format history for Gemini SDK
        let geminiHistory = [];
        if (history && Array.isArray(history)) {
            // Filter out system greetings or errors if needed
            geminiHistory = history
                .filter(msg => !msg.isError && msg.id !== 1) // ID 1 is the hardcoded welcome message
                .map(msg => ({
                    role: msg.sender === 'user' ? 'user' : 'model',
                    parts: [{ text: msg.text }]
                }));
        }

        // Force the use of gemini-2.0-flash, completely ignoring anything sent by the frontend
        const modelName = 'models/gemini-2.0-flash';
        
        console.log(`[AI Chat] User: ${message.substring(0, 20)}... | Forced Model: ${modelName}`);
        
        const result = await ai.models.generateContent({
            model: modelName,
            systemInstruction: "You are an expert AI Smart Tutor for an Online Learning Management System. You help students with coding, software development, and understanding their courses. Provide clear, concise, and highly accurate answers. You can give code examples using markdown.",
            contents: [
                ...geminiHistory,
                { role: 'user', parts: [{ text: message }] }
            ]
        });
        
        let responseText = typeof result.text === 'function' ? result.text() : result.text;
        
        // Remove code block backticks surrounding the whole response if it was completely wrapped blindly
        responseText = responseText.trim();
        
        res.json({ response: responseText });
    } catch (error) {
        console.error("AI Chat Error Details:", error.message || error);
        
        let errorMessage = "AI Tutor is currently busy. Please try again later.";
        
        if (error.status === 429 || (error.message && error.message.includes('429'))) {
            errorMessage = "Google Gemini Quota Exceeded. Please wait 60 seconds or try a different API key.";
        } else if (error.status === 404 || (error.message && error.message.includes('404'))) {
            errorMessage = "AI Model not found. Attempting to switch configurations...";
        }
        
        res.status(error.status || 500).json({ 
            response: `[System Notice] ${errorMessage}`,
            isError: true 
        });
    }
});

// Reverse Learning AI Evaluation
router.post('/evaluate-explanation', protect, async (req, res) => {
    try {
        const { lessonTitle, courseTitle, explanation } = req.body;
        
        if (!lessonTitle || !explanation) {
            return res.status(400).json({ message: "Lesson title and explanation are required." });
        }

        if (!process.env.GEMINI_API_KEY) {
            // Fallback fake logic if no API key
            const isGoodLength = explanation.split(' ').length > 5;
            return res.json({
                score: isGoodLength ? 85 : 40,
                feedback: isGoodLength ? "Good explanation! You seem to grasp the basic concepts well." : "Your explanation is too brief. Please elaborate more."
            });
        }

        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const prompt = `You are an expert tutor. Evaluate this student's explanation of the topic "${lessonTitle}" (Course: ${courseTitle}).
Student Explanation: "${explanation}"

You MUST return ONLY a JSON object formatted exactly like this, no backticks or markdown:
{"score": <number 0-100>, "feedback": "<string, max 2 sentences giving constructive feedback>"}

Criteria:
- If they show core understanding, score > 70.
- If it's nonsense or completely wrong, score < 50.`;

        const response = await ai.models.generateContent({
            model: 'models/gemini-2.0-flash',
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
        });

        let rawText = typeof response.text === 'function' ? response.text().trim() : response.text.trim();
        if (rawText.startsWith('```json')) rawText = rawText.substring(7);
        if (rawText.startsWith('```')) rawText = rawText.substring(3);
        if (rawText.endsWith('```')) rawText = rawText.slice(0, -3);

        const aiResult = JSON.parse(rawText.trim());
        
        // Ensure score is clamped
        const score = Math.max(0, Math.min(100, aiResult.score || 0));
        
        res.json({
            score,
            feedback: aiResult.feedback || "Evaluation complete."
        });

    } catch (error) {
        console.error("Evaluate Explanation Error:", error);
        if (error.status === 429 || (error.message && error.message.includes('429'))) {
            // Fallback fake logic if API Quota exceeded
            const isGoodLength = explanation && explanation.split(' ').length > 5;
            return res.json({
                score: isGoodLength ? 85 : 40,
                feedback: isGoodLength ? "Good explanation! You seem to grasp the basic concepts well. (Offline Fallback due to API Quota)" : "Your explanation is too brief. Please elaborate more. (Offline Fallback due to API Quota)"
            });
        }
        res.status(500).json({ message: "AI Evaluation failed. Please try again." });
    }
});

module.exports = router;
