'use strict';

const logger = require('../utils/logger');

/**
 * Servicio base de autenticación/autorización.
 *
 * Por ahora:
 * - extrae datos mínimos del usuario desde Teams
 * - deja preparado el punto donde luego se podrá validar
 *   área, permisos, grupos o integración con API corporativa
 */

/**
 * Extrae contexto básico del usuario desde el activity de Teams.
 *
 * @param {object} activity
 * @returns {object}
 */
function getUserContextFromActivity(activity = {}) {
    const from = activity.from || {};
    const conversation = activity.conversation || {};
    const channelData = activity.channelData || {};

    const userContext = {
        userId: from.id || '',
        userName: from.name || '',
        conversationId: conversation.id || '',
        channelId: activity.channelId || '',
        tenantId: channelData?.tenant?.id || '',
    };

    logger.log(
        `[AUTH][SERVICE] Contexto de usuario extraído. userId: ${userContext.userId || '(vacío)'}`
    );

    return userContext;
}

/**
 * Valida si el usuario posee acceso general al bot.
 *
 * Por ahora se deja abierto para no bloquear pruebas.
 * Más adelante aquí podrías integrar:
 * - Azure AD groups
 * - API corporativa de permisos
 * - tabla local de autorizaciones
 *
 * @param {object} userContext
 * @returns {Promise<boolean>}
 */
async function hasBotAccess(userContext = {}) {
    logger.log(
        `[AUTH][SERVICE] Validando acceso general al bot para userId: ${userContext.userId || '(vacío)'}`
    );

    return true;
}

module.exports = {
    getUserContextFromActivity,
    hasBotAccess,
};