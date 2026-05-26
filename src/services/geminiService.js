// src/services/geminiService.js
'use strict';

const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('../config/env');
const logger = require('../utils/logger');

let modelInstance = null;

function initGemini() {
    const apiKey = config.gemini.apiKey;
    const modelId = config.gemini.modelId;

    if (!apiKey || !modelId) {
        logger.warn('[GEMINI] Gemini configuration is incomplete in this environment.');
        throw new Error('The AI service is not configured for this environment.');
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    modelInstance = genAI.getGenerativeModel({ model: modelId });

    logger.logService('GEMINI', 'AI model initialized.');
}

async function askGemini(prompt) {
    try {
        if (!modelInstance) {
            initGemini();
        }

        const result = await modelInstance.generateContent({
            contents: [
                {
                    role: 'user',
                    parts: [{ text: prompt }],
                },
            ],
        });

        const responseText = result.response?.text?.();

        return responseText || 'No recibi respuesta del servicio de IA.';
    } catch (error) {
        logger.logServiceError({
            service: 'GEMINI',
            message: 'AI response generation failed.',
            error,
        });

        throw new Error('The AI service is temporarily unavailable.');
    }
}

module.exports = {
    askGemini,
};
