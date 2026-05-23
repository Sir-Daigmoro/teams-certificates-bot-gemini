'use strict';

const { resolveIntent } = require('../core/intentResolver');
const { dispatchByIntent } = require('../core/dispatcher');
const { INTENTS } = require('../config/intentConfig');
const { resolveStrictUnknownIntentResponse } = require('../core/strictCapabilityPolicy');
const { getUserContextFromActivity, hasBotAccess } = require('../services/authService');
const { resolveUserArea } = require('../core/areaResolver');
const logger = require('../utils/logger');

/**
 * Orquesta el procesamiento principal del mensaje del usuario.
 *
 * Flujo:
 * 1. Obtiene texto y contexto del usuario
 * 2. Valida acceso general
 * 3. Resuelve area del usuario
 * 4. Detecta intent y entidades extraidas
 * 5. Despacha al dominio correspondiente
 * 6. Si la consulta no esta soportada, responde con una salida cerrada
 *
 * @param {object} activity
 * @returns {Promise<string>}
 */
async function handleBotMessage(activity) {
    const userText = (activity?.text || '').trim();

    if (!userText) {
        return 'Hola, escribeme tu consulta y con gusto intentare ayudarte.';
    }

    try {
        const userContext = getUserContextFromActivity(activity);

        const accessGranted = await hasBotAccess(userContext);
        if (!accessGranted) {
            return 'No tienes permisos para utilizar este bot.';
        }

        const userArea = await resolveUserArea(userContext);
        userContext.area = userArea;

        logger.log(
            `[BOT][LOGIC] Procesando mensaje. userId: ${userContext.userId || '(vacio)'} | area: ${userArea}`
        );

        const { intent, extractedData } = await resolveIntent(userText);

        logger.log(
            `[BOT][LOGIC] Intent detectado: ${intent} | ExtractedData: ${JSON.stringify(extractedData)}`
        );

        if (intent === INTENTS.INTENT_DESCONOCIDO) {
            logger.log('[BOT][LOGIC] Intent desconocido. Se aplicara modo estricto sin fallback generativo.');
            return await resolveStrictUnknownIntentResponse(userText);
        }

        const dispatchedResponse = await dispatchByIntent({
            intent,
            userText,
            extractedData,
            userContext,
        });

        if (dispatchedResponse) {
            return dispatchedResponse;
        }

        logger.log('[BOT][LOGIC] Intent sin handler efectivo. Se devolvera respuesta cerrada.');
        return await resolveStrictUnknownIntentResponse(userText);
    } catch (error) {
        logger.error('[BOT][LOGIC][ERROR] Error en handleBotMessage:', error);
        return 'Tuvimos un problema procesando tu consulta. Intentalo de nuevo en un momento.';
    }
}

module.exports = {
    handleBotMessage,
};
