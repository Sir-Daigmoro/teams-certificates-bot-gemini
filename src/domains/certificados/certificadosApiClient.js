'use strict';

const apiConfig = require('../../config/apiConfig');
const { httpGet, httpPatch, httpPost } = require('../../integrations/httpClient');
const logger = require('../../utils/logger');

/**
 * Obtiene un certificado por su identificador.
 * Endpoint:
 * GET /transversales/certificados/<ID>
 *
 * @param {string|number} id
 * @returns {Promise<any>}
 */
async function getCertificadoById(id) {
    const url = `${apiConfig.certificados.basePath}/${encodeURIComponent(id)}`;
    logger.log(`[CERTIFICADOS][API] GET certificado por ID: ${id}`);

    return await httpGet(url, {
        authScope: apiConfig.certificados.scopeRead,
    });
}

/**
 * Obtiene una lista de certificados según filtros.
 * Endpoint:
 * GET /transversales/certificados?queryString
 *
 * Filtros aceptados:
 * - OperacionNumero
 * - ClienteCodigo
 * - EstadoCodigo
 * - TipoCodigo
 * - FechaDesde
 * - FechaHasta
 *
 * @param {object} filters
 * @returns {Promise<any>}
 */
async function getCertificadosByFilters(filters = {}) {
    const url = apiConfig.certificados.basePath;

    const params = {
        OperacionNumero: filters.OperacionNumero,
        ClienteCodigo: filters.ClienteCodigo,
        EstadoCodigo: filters.EstadoCodigo,
        TipoCodigo: filters.TipoCodigo,
        FechaDesde: filters.FechaDesde,
        FechaHasta: filters.FechaHasta,
    };

    logger.log(
        `[CERTIFICADOS][API] GET certificados por filtros: ${JSON.stringify(params)}`
    );

    return await httpGet(url, {
        params,
        authScope: apiConfig.certificados.scopeRead,
    });
}

/**
 * Actualiza un certificado por su identificador.
 * Endpoint:
 * PATCH /transversales/certificados/<ID>
 *
 * @param {string|number} id
 * @param {object} payload
 * @returns {Promise<any>}
 */
async function patchCertificadoById(id, payload = {}) {
    const url = `${apiConfig.certificados.basePath}/${encodeURIComponent(id)}`;
    logger.log(`[CERTIFICADOS][API] PATCH certificado por ID: ${id}`);

    return await httpPatch(url, payload, {
        authScope: apiConfig.certificados.scopeWrite,
    });
}

/**
 * Crea una observación para un certificado.
 * Endpoint:
 * POST /transversales/certificados/observaciones
 *
 * @param {object} payload
 * @returns {Promise<any>}
 */
async function postCertificadoObservacion(payload = {}) {
    const url = apiConfig.certificados.observacionesPath;
    logger.log('[CERTIFICADOS][API] POST observación para certificado');

    return await httpPost(url, payload, {
        authScope: apiConfig.certificados.scopeWrite,
    });
}

module.exports = {
    getCertificadoById,
    getCertificadosByFilters,
    patchCertificadoById,
    postCertificadoObservacion,
};