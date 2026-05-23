'use strict';

const {
    getCertificadoById,
    getCertificadosByFilters,
    patchCertificadoById,
    postCertificadoObservacion,
} = require('./certificadosApiClient');

const {
    mapCertificado,
    mapCertificadosCollection,
} = require('./certificadosMapper');

const {
    hasAtLeastOneFilter,
    isValidDateRange,
    isValidId,
} = require('../../utils/validators');

const { normalizeDateRange } = require('../../utils/dateUtils');
const logger = require('../../utils/logger');

/**
 * Obtiene un certificado por ID y normaliza la respuesta.
 *
 * @param {string|number} id
 * @returns {Promise<object>}
 */
async function obtenerCertificadoPorId(id) {
    if (!isValidId(id)) {
        throw new Error('El identificador del certificado es obligatorio.');
    }

    logger.log(`[CERTIFICADOS][SERVICE] Obtener certificado por ID: ${id}`);

    const apiResponse = await getCertificadoById(id);
    return mapCertificado(apiResponse);
}

/**
 * Busca certificados por filtros y normaliza la respuesta.
 *
 * Filtros permitidos:
 * - OperacionNumero
 * - ClienteCodigo
 * - EstadoCodigo
 * - TipoCodigo
 * - FechaDesde
 * - FechaHasta
 *
 * @param {object} filters
 * @returns {Promise<object>}
 */
async function buscarCertificados(filters = {}) {
    const normalizedDates = normalizeDateRange(filters.FechaDesde, filters.FechaHasta);

    const cleanFilters = {
        OperacionNumero: filters.OperacionNumero || null,
        ClienteCodigo: filters.ClienteCodigo || null,
        EstadoCodigo: filters.EstadoCodigo || null,
        TipoCodigo: filters.TipoCodigo || null,
        FechaDesde: normalizedDates.fechaDesde,
        FechaHasta: normalizedDates.fechaHasta,
    };

    if (!hasAtLeastOneFilter(cleanFilters)) {
        throw new Error('Debes informar al menos un filtro para buscar certificados.');
    }

    if (!isValidDateRange(cleanFilters.FechaDesde, cleanFilters.FechaHasta)) {
        throw new Error('El rango de fechas informado no es válido.');
    }

    logger.log(
        `[CERTIFICADOS][SERVICE] Buscar certificados con filtros: ${JSON.stringify(cleanFilters)}`
    );

    const apiResponse = await getCertificadosByFilters(cleanFilters);
    return mapCertificadosCollection(apiResponse);
}

/**
 * Actualiza un certificado por ID.
 * Por ahora se deja preparado, aunque más adelante conviene agregar
 * validaciones más estrictas según el payload real del endpoint.
 *
 * @param {string|number} id
 * @param {object} payload
 * @returns {Promise<any>}
 */
async function actualizarCertificado(id, payload = {}) {
    if (!isValidId(id)) {
        throw new Error('El identificador del certificado es obligatorio para actualizar.');
    }

    if (!payload || typeof payload !== 'object' || Object.keys(payload).length === 0) {
        throw new Error('Debes informar un payload de actualización.');
    }

    logger.log(`[CERTIFICADOS][SERVICE] Actualizar certificado ID: ${id}`);

    return await patchCertificadoById(id, payload);
}

/**
 * Crea una observación para un certificado.
 * Por ahora se deja preparado, aunque luego conviene validar el payload
 * real esperado por la API.
 *
 * @param {object} payload
 * @returns {Promise<any>}
 */
async function crearObservacionCertificado(payload = {}) {
    if (!payload || typeof payload !== 'object' || Object.keys(payload).length === 0) {
        throw new Error('Debes informar un payload para crear la observación.');
    }

    logger.log('[CERTIFICADOS][SERVICE] Crear observación de certificado');

    return await postCertificadoObservacion(payload);
}

module.exports = {
    obtenerCertificadoPorId,
    buscarCertificados,
    actualizarCertificado,
    crearObservacionCertificado,
};