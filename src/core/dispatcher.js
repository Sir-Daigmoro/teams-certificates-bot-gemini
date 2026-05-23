'use strict';

const { INTENTS } = require('../config/intentConfig');
const { handleCertificadosIntent } = require('../domains/certificados/certificadosBot');
const logger = require('../utils/logger');

/**
 * Enruta la consulta según el intent detectado.
 *
 * @param {object} params
 * @param {string} params.intent
 * @param {string} params.userText
 * @param {object} params.extractedData
 * @param {object} params.userContext
 * @returns {Promise<string|null>}
 */
async function dispatchByIntent({
    intent,
    userText,
    extractedData = {},
    userContext = {},
    }) {
    logger.log(`[DISPATCHER] Intent a enrutar: ${intent}`);

    switch (intent) {
        case INTENTS.CONSULTAR_CERTIFICADOS_POR_OPERACION:
        case INTENTS.CONSULTAR_CERTIFICADO_POR_ID:
        case INTENTS.BUSCAR_CERTIFICADOS:
        case INTENTS.ACTUALIZAR_CERTIFICADO:
        case INTENTS.CREAR_OBSERVACION_CERTIFICADO:
        return await handleCertificadosIntent({
            intent,
            userText,
            extractedData,
            userContext,
        });

        case INTENTS.CONSULTAR_ESTADO_DOCUMENTO:
        return 'La funcionalidad de estado de documento aún no está implementada en esta versión del bot.';

        case INTENTS.INTENT_DESCONOCIDO:
        default:
        return null;
    }
}

module.exports = {
    dispatchByIntent,
};