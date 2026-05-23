// src/services/geminiService.js
'use strict';

const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('../config/env');

let modelInstance = null;

function initGemini() {
  console.log('[BOT][GEMINI] Inicializando Gemini...');

  const apiKey = config.gemini.apiKey;
  const modelId = config.gemini.modelId;

  if (!apiKey) {
    console.error('[BOT][GEMINI][ERROR] GEMINI_API_KEY no está configurado');
    throw new Error('GEMINI_API_KEY no está configurado');
  }

  if (!modelId) {
    console.error('[BOT][GEMINI][ERROR] GEMINI_MODEL_ID no está configurado');
    throw new Error('GEMINI_MODEL_ID no está configurado');
  }

  console.log('[BOT][GEMINI] Modelo configurado:', modelId);
  console.log('[BOT][GEMINI] Entorno:', config.env);

  const genAI = new GoogleGenerativeAI(apiKey);
  modelInstance = genAI.getGenerativeModel({ model: modelId });

  console.log('[BOT] ✅ Gemini inicializado correctamente');
}

/**
  Llama a Gemini con un prompt de texto plano.
  @param {string} prompt
  @returns {Promise<string>}
 */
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

    return responseText || 'No recibí respuesta de Gemini.';
  
  } catch (error) {
    console.error('[BOT][ERROR] Error al consultar Gemini:', error);
    throw error;
  }
}

module.exports = {
  askGemini,
};
