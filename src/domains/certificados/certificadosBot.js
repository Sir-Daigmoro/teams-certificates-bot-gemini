'use strict';

const {
    obtenerCertificadoPorId,
    buscarCertificados,
} = require('./certificadosService');

const { INTENTS } = require('../../config/intentConfig');
const logger = require('../../utils/logger');
const { askGemini } = require('../../services/geminiService');
const { hasAtLeastOneFilter } = require('../../utils/validators');
const { buildCertificadosPrompt } = require('./certificadosPrompts');
const { buildCertificadosClarificationMessage } = require('../../core/strictCapabilityPolicy');
const {
    formatCertificateMessage,
    formatCertificateListMessage,
    formatCertificateSummary,
} = require('../../utils/certificateFormatter');

/**
 * Modo productivo restringido:
 * solo se permiten operaciones de lectura.
 */
const READ_ONLY_MESSAGE =
    'Por el momento este bot solo está habilitado para consultas de lectura de certificados. Las acciones de modificación no están disponibles.';

/**
 * Cantidad máxima de certificados a mostrar en detalle al construir el contexto.
 */
const MAX_CERTIFICADOS_DETALLE = 5;

/**
 * Maneja los intents del dominio certificados.
 *
 * @param {object} params
 * @param {string} params.intent
 * @param {string} params.userText
 * @param {object} params.extractedData
 * @param {object} params.userContext
 * @returns {Promise<string>}
 */
async function handleCertificadosIntent({
    intent,
    userText,
    extractedData = {},
    userContext = {},
}) {
    logger.log(
        `[CERTIFICADOS][BOT] Intent recibido: ${intent} | UserId: ${userContext.userId || 'N/A'}`
    );

    switch (intent) {
        case INTENTS.CONSULTAR_CERTIFICADOS_POR_OPERACION:
            return await handleConsultarCertificadosPorOperacion(userText, extractedData);

        case INTENTS.CONSULTAR_CERTIFICADO_POR_ID:
            return await handleConsultarCertificadoPorId(userText, extractedData);

        case INTENTS.BUSCAR_CERTIFICADOS:
            return await handleBuscarCertificados(userText, extractedData);

        case INTENTS.ACTUALIZAR_CERTIFICADO:
        case INTENTS.CREAR_OBSERVACION_CERTIFICADO:
            logger.log('[CERTIFICADOS][BOT] Intent de escritura bloqueado por modo solo lectura.');
            return READ_ONLY_MESSAGE;

        default:
            return 'No pude identificar una operación válida para certificados.';
    }
}

/**
 * Consulta certificados por número de operación/despacho.
 *
 * @param {string} userText
 * @param {object} extractedData
 * @returns {Promise<string>}
 */
async function handleConsultarCertificadosPorOperacion(userText, extractedData = {}) {
    const operacionNumero = extractedData.OperacionNumero;

    if (!operacionNumero) {
        return 'Debes indicar el número de operación o despacho que deseas consultar.';
    }

    const resultado = await buscarCertificados({
        OperacionNumero: operacionNumero,
    });

    const items = Array.isArray(resultado.items) ? resultado.items : [];

    if (items.length === 0) {
        return `No se encontraron certificados para la operación ${operacionNumero}.`;
    }

    const processed = buildProcessedCollection(resultado);

    return await buildNaturalResponse({
        mode: 'operacion',
        operacionNumero,
        certificados: processed.items,
        total: processed.total,
        userText,
    });
}

/**
 * Consulta un certificado por ID.
 *
 * @param {string} userText
 * @param {object} extractedData
 * @returns {Promise<string>}
 */
async function handleConsultarCertificadoPorId(userText, extractedData = {}) {
    const id = extractedData.id;

    if (!id) {
        return 'Debes indicar el identificador del certificado que deseas consultar.';
    }

    const certificado = await obtenerCertificadoPorId(id);

    if (!certificado) {
        return `No se encontró información para el certificado ${id}.`;
    }

    return await buildNaturalResponse({
        mode: 'certificado',
        operacionNumero: certificado.operacionNumero || null,
        certificados: [certificado],
        total: 1,
        userText,
    });
}

/**
 * Búsqueda general por filtros.
 *
 * @param {string} userText
 * @param {object} extractedData
 * @returns {Promise<string>}
 */
async function handleBuscarCertificados(userText, extractedData = {}) {
    if (!hasAtLeastOneFilter(extractedData)) {
        logger.log('[CERTIFICADOS][BOT] Busqueda de certificados sin filtros suficientes.');
        return buildCertificadosClarificationMessage();
    }

    const resultado = await buscarCertificados(extractedData);
    const items = Array.isArray(resultado.items) ? resultado.items : [];

    if (items.length === 0) {
        return 'No se encontraron certificados con los filtros informados.';
    }

    const processed = buildProcessedCollection(resultado);

    return await buildNaturalResponse({
        mode: 'busqueda',
        operacionNumero: extractedData.OperacionNumero || null,
        certificados: processed.items,
        total: processed.total,
        userText,
    });
}

/**
 * Construye una respuesta natural con Gemini utilizando datos determinísticos.
 * Si Gemini falla, usa formatter como respaldo.
 *
 * @param {object} params
 * @param {'operacion'|'certificado'|'busqueda'} params.mode
 * @param {string|null} params.operacionNumero
 * @param {object[]} params.certificados
 * @param {number} params.total
 * @param {string} params.userText
 * @returns {Promise<string>}
 */
async function buildNaturalResponse({
    mode,
    operacionNumero = null,
    certificados = [],
    total = 0,
    userText = '',
}) {
    try {
        const prompt = buildCertificadosPrompt({
            mode,
            operacionNumero,
            certificados,
            total,
            userText,
            maxDetalle: MAX_CERTIFICADOS_DETALLE,
        });

        const aiResponse = await askGemini(prompt);

        if (aiResponse && aiResponse.trim()) {
            return aiResponse.trim();
        }

        logger.log('[CERTIFICADOS][BOT] Gemini respondió vacío. Se usará fallback determinístico.');
        return buildFallbackResponse({ mode, operacionNumero, certificados, total });
    } catch (error) {
        logger.error('[CERTIFICADOS][BOT][ERROR] Error generando respuesta natural con Gemini:', error);
        return buildFallbackResponse({ mode, operacionNumero, certificados, total });
    }
}

/**
 * Respuesta de respaldo si Gemini falla.
 *
 * @param {object} params
 * @param {'operacion'|'certificado'|'busqueda'} params.mode
 * @param {string|null} params.operacionNumero
 * @param {object[]} params.certificados
 * @param {number} params.total
 * @returns {string}
 */
function buildFallbackResponse({
    mode,
    operacionNumero = null,
    certificados = [],
    total = 0,
}) {
    if (!Array.isArray(certificados) || certificados.length === 0) {
        return 'No se encontró información de certificados para la consulta realizada.';
    }

    if (total === 1 || certificados.length === 1) {
        return formatCertificateMessage(certificados[0]);
    }

    if (total <= MAX_CERTIFICADOS_DETALLE) {
        return formatCertificateListMessage(certificados, operacionNumero);
    }

    return formatCertificateSummary(
        certificados,
        operacionNumero,
        total
    );
}

/**
 * Construye una colección procesada:
 * - ordenada
 * - con límite de detalle
 * - con índice visual
 *
 * @param {object} resultado
 * @returns {object}
 */
function buildProcessedCollection(resultado = {}) {
    const items = Array.isArray(resultado.items) ? resultado.items : [];
    const orderedItems = [...items].sort(compareCertificados);

    const detailItems = orderedItems
        .slice(0, MAX_CERTIFICADOS_DETALLE)
        .map((item, index) => ({
            ...item,
            _listIndex: index + 1,
        }));

    const hiddenCount = Math.max(0, orderedItems.length - detailItems.length);

    return {
        total: orderedItems.length,
        resumenEstados: buildResumenEstados(orderedItems),
        items: detailItems,
        hiddenCount,
        maxDetalle: MAX_CERTIFICADOS_DETALLE,
        raw: resultado.raw,
    };
}

/**
 * Resume cuántos certificados hay por estado.
 *
 * @param {Array<object>} items
 * @returns {object}
 */
function buildResumenEstados(items = []) {
    const resumen = {};

    for (const item of items) {
        const estado = (item.estadoNombre || item.estado || 'SIN ESTADO').toUpperCase();
        resumen[estado] = (resumen[estado] || 0) + 1;
    }

    return resumen;
}

/**
 * Orden:
 * 1. ACEPTADO / APROBADO / VIGENTE / EMITIDO
 * 2. SOLICITADO
 * 3. Otros estados
 * Luego por fecha más reciente.
 *
 * @param {object} a
 * @param {object} b
 * @returns {number}
 */
function compareCertificados(a = {}, b = {}) {
    const prioridadA = getEstadoPriority(a.estadoNombre || a.estado);
    const prioridadB = getEstadoPriority(b.estadoNombre || b.estado);

    if (prioridadA !== prioridadB) {
        return prioridadA - prioridadB;
    }

    const dateA = parseDateSafe(a.fecha);
    const dateB = parseDateSafe(b.fecha);

    return dateB - dateA;
}

/**
 * Define prioridad de orden para estados.
 *
 * @param {string} estadoNombre
 * @returns {number}
 */
function getEstadoPriority(estadoNombre) {
    const normalized = (estadoNombre || '').toUpperCase().trim();

    if (
        normalized === 'ACEPTADO' ||
        normalized === 'APROBADO' ||
        normalized === 'VIGENTE' ||
        normalized === 'EMITIDO'
    ) {
        return 1;
    }

    if (normalized === 'SOLICITADO') {
        return 2;
    }

    return 3;
}

/**
 * Convierte fecha a timestamp seguro.
 *
 * @param {string} value
 * @returns {number}
 */
function parseDateSafe(value) {
    if (!value) {
        return 0;
    }

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

module.exports = {
    handleCertificadosIntent,
};
