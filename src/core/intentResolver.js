'use strict';

const { INTENTS } = require('../config/intentConfig');
const { normalizeOperacionNumero } = require('../utils/validators');
const logger = require('../utils/logger');

/**
 * Resuelve el intent del usuario y extrae datos básicos desde el texto.
 *
 * Caso principal:
 * - consulta por operación/despacho
 *
 * Casos secundarios:
 * - consulta por certificado ID
 * - búsqueda general por filtros
 *
 * @param {string} userText
 * @returns {Promise<{ intent: string, extractedData: object }>}
 */
async function resolveIntent(userText) {
    const text = (userText || '').trim();

    logger.log(`[INTENT][RESOLVER] Texto recibido: ${text}`);

    if (!text) {
        return {
        intent: INTENTS.INTENT_DESCONOCIDO,
        extractedData: {},
        };
    }

    /**
     * CASO PRINCIPAL:
     * CONSULTAR_CERTIFICADOS_POR_OPERACION
     *
     * Ejemplos:
     * - "Necesito el estado de la operación 125646"
     * - "Necesito el estado del despacho I-125646"
     * - "consulta operación 125646"
     * - "ver despacho I 125646"
     */
    const operacionMatch = text.match(
        /\b(?:operaci[oó]n|despacho)\s+([iI]?\s*-?\s*\d+)\b/i
    );

    if (
        operacionMatch &&
        /(estado|consulta|consultar|ver|buscar|necesito|indicar|mu[eé]strame)/i.test(text)
    ) {
        const operacionNumero = normalizeOperacionNumero(operacionMatch[1]);

        return {
        intent: INTENTS.CONSULTAR_CERTIFICADOS_POR_OPERACION,
        extractedData: {
            OperacionNumero: operacionNumero,
        },
        };
    }

    /**
     * CONSULTAR_CERTIFICADO_POR_ID
     * Caso secundario/técnico.
     */
    const certificadoIdMatch = text.match(/\bcertificado\s+(\d+)\b/i);

    if (
        certificadoIdMatch &&
        /(consulta|consultar|ver|obtener|obt[eé]n|buscar)/i.test(text)
    ) {
        return {
        intent: INTENTS.CONSULTAR_CERTIFICADO_POR_ID,
        extractedData: {
            id: certificadoIdMatch[1],
        },
        };
    }

    /**
     * BUSCAR_CERTIFICADOS
     * Búsqueda más general por múltiples filtros.
     */
    if (
        /certificados/i.test(text) &&
        /(buscar|listar|mostrar|ver)/i.test(text)
    ) {
        const extractedData = {
        OperacionNumero:
            normalizeOperacionNumero(
            extractField(text, /\boperaci[oó]n\s+([iI]?\s*-?\s*\d+)\b/i)
            ) ||
            normalizeOperacionNumero(
            extractField(text, /\bdespacho\s+([iI]?\s*-?\s*\d+)\b/i)
            ),

        ClienteCodigo:
            extractField(text, /\bcliente\s+([A-Za-z0-9\-\.]+)\b/i) ||
            extractField(text, /\bclientecodigo\s+([A-Za-z0-9\-\.]+)\b/i),

        EstadoCodigo:
            extractField(text, /\bestado\s+([A-Za-z0-9\-\.]+)\b/i) ||
            extractField(text, /\bestadocodigo\s+([A-Za-z0-9\-\.]+)\b/i),

        TipoCodigo:
            extractField(text, /\btipo\s+([A-Za-z0-9\-\.]+)\b/i) ||
            extractField(text, /\btipocodigo\s+([A-Za-z0-9\-\.]+)\b/i),

        FechaDesde:
            extractField(text, /\bdesde\s+(\d{4}-\d{2}-\d{2})\b/i) ||
            extractField(text, /\bfechadesde\s+(\d{4}-\d{2}-\d{2})\b/i),

        FechaHasta:
            extractField(text, /\bhasta\s+(\d{4}-\d{2}-\d{2})\b/i) ||
            extractField(text, /\bfechahasta\s+(\d{4}-\d{2}-\d{2})\b/i),
        };

        return {
        intent: INTENTS.BUSCAR_CERTIFICADOS,
        extractedData,
        };
    }

    /**
     * ACTUALIZAR_CERTIFICADO
     * Preparado para futuro.
     */
    const actualizarMatch = text.match(/\bactualiza[r]?\s+certificado\s+(\d+)\b/i);
    if (actualizarMatch) {
        return {
        intent: INTENTS.ACTUALIZAR_CERTIFICADO,
        extractedData: {
            id: actualizarMatch[1],
            payload: {},
        },
        };
    }

    /**
     * CREAR_OBSERVACION_CERTIFICADO
     * Preparado para futuro.
     */
    const observacionMatch = text.match(
        /\b(crear|agregar|añadir)\s+observaci[oó]n.*certificado\s+(\d+)\b/i
    );

    if (observacionMatch) {
        return {
        intent: INTENTS.CREAR_OBSERVACION_CERTIFICADO,
        extractedData: {
            id: observacionMatch[2],
            payload: {},
        },
        };
    }

    return {
        intent: INTENTS.INTENT_DESCONOCIDO,
        extractedData: {},
    };
}

/**
 * Extrae el primer grupo capturado de una expresión regular.
 *
 * @param {string} text
 * @param {RegExp} regex
 * @returns {string|null}
 */
function extractField(text, regex) {
    const match = text.match(regex);
    return match ? match[1] : null;
}

module.exports = {
    resolveIntent,
};