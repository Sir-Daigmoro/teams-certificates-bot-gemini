'use strict';

const { resolveIntent } = require('../core/intentResolver');
const { dispatchByIntent } = require('../core/dispatcher');
const { INTENTS } = require('../config/intentConfig');
const { resolveStrictUnknownIntentResponse } = require('../core/strictCapabilityPolicy');
const { getUserContextFromActivity, hasBotAccess } = require('../services/authService');
const { resolveUserArea } = require('../core/areaResolver');
const logger = require('../utils/logger');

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

        logger.logService('BOT_LOGIC', 'Processing user message.', {
            area: userArea || 'unassigned',
            userId: logger.maskIdentifier(userContext.userId),
        });

        const { intent, extractedData } = await resolveIntent(userText);

        logger.logService('BOT_LOGIC', 'Intent resolved.', {
            intent,
            extractedFieldCount: Object.keys(extractedData || {}).length,
        });

        if (intent === INTENTS.INTENT_DESCONOCIDO) {
            logger.logService('BOT_LOGIC', 'Unknown intent resolved with strict capability policy.');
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

        logger.logService('BOT_LOGIC', 'Intent had no effective handler. Returning safe fallback.');
        return await resolveStrictUnknownIntentResponse(userText);
    } catch (error) {
        logger.logServiceError({
            service: 'BOT_LOGIC',
            message: 'Message processing failed.',
            error,
        });

        return 'Tuvimos un problema procesando tu consulta. Intentalo de nuevo en un momento.';
    }
}

module.exports = {
    handleBotMessage,
};
