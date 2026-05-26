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

const READ_ONLY_MESSAGE =
    'Por el momento este bot solo esta habilitado para consultas de lectura de certificados. Las acciones de modificacion no estan disponibles.';

const MAX_CERTIFICADOS_DETALLE = 5;

async function handleCertificadosIntent({
    intent,
    userText,
    extractedData = {},
    userContext = {},
}) {
    logger.logService('CERTIFICATES_BOT', 'Certificate intent received.', {
        intent,
        userId: logger.maskIdentifier(userContext.userId),
    });

    switch (intent) {
        case INTENTS.CONSULTAR_CERTIFICADOS_POR_OPERACION:
            return await handleConsultarCertificadosPorOperacion(userText, extractedData);

        case INTENTS.CONSULTAR_CERTIFICADO_POR_ID:
            return await handleConsultarCertificadoPorId(userText, extractedData);

        case INTENTS.BUSCAR_CERTIFICADOS:
            return await handleBuscarCertificados(userText, extractedData);

        case INTENTS.ACTUALIZAR_CERTIFICADO:
        case INTENTS.CREAR_OBSERVACION_CERTIFICADO:
            logger.logService('CERTIFICATES_BOT', 'Write intent blocked by read-only policy.');
            return READ_ONLY_MESSAGE;

        default:
            return 'No pude identificar una operacion valida para certificados.';
    }
}

async function handleConsultarCertificadosPorOperacion(userText, extractedData = {}) {
    const operacionNumero = extractedData.OperacionNumero;

    if (!operacionNumero) {
        return 'Debes indicar el numero de operacion o despacho que deseas consultar.';
    }

    const resultado = await buscarCertificados({
        OperacionNumero: operacionNumero,
    });

    const items = Array.isArray(resultado.items) ? resultado.items : [];

    if (items.length === 0) {
        return `No se encontraron certificados para la operacion ${operacionNumero}.`;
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

async function handleConsultarCertificadoPorId(userText, extractedData = {}) {
    const id = extractedData.id;

    if (!id) {
        return 'Debes indicar el identificador del certificado que deseas consultar.';
    }

    const certificado = await obtenerCertificadoPorId(id);

    if (!certificado) {
        return `No se encontro informacion para el certificado ${id}.`;
    }

    return await buildNaturalResponse({
        mode: 'certificado',
        operacionNumero: certificado.operacionNumero || null,
        certificados: [certificado],
        total: 1,
        userText,
    });
}

async function handleBuscarCertificados(userText, extractedData = {}) {
    if (!hasAtLeastOneFilter(extractedData)) {
        logger.logService('CERTIFICATES_BOT', 'Search requested without enough filters.');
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

        logger.logService('CERTIFICATES_BOT', 'AI response was empty. Using deterministic fallback.');
        return buildFallbackResponse({ mode, operacionNumero, certificados, total });
    } catch (error) {
        logger.logServiceError({
            service: 'CERTIFICATES_BOT',
            message: 'Natural language response generation failed.',
            error,
        });

        return buildFallbackResponse({ mode, operacionNumero, certificados, total });
    }
}

function buildFallbackResponse({
    mode,
    operacionNumero = null,
    certificados = [],
    total = 0,
}) {
    if (!Array.isArray(certificados) || certificados.length === 0) {
        return 'No se encontro informacion de certificados para la consulta realizada.';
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

function buildResumenEstados(items = []) {
    const resumen = {};

    for (const item of items) {
        const estado = (item.estadoNombre || item.estado || 'SIN ESTADO').toUpperCase();
        resumen[estado] = (resumen[estado] || 0) + 1;
    }

    return resumen;
}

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
