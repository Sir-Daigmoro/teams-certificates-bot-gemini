'use strict';

const apiConfig = require('../../config/apiConfig');
const { httpGet, httpPatch, httpPost } = require('../../integrations/httpClient');
const logger = require('../../utils/logger');

async function getCertificadoById(id) {
    const url = `${apiConfig.certificados.basePath}/${encodeURIComponent(id)}`;
    logger.logService('CERTIFICATES_API', 'Fetching certificate by id.');

    return await httpGet(url, {
        authScope: apiConfig.certificados.scopeRead,
        serviceName: 'CERTIFICATES_API',
    });
}

async function getCertificadosByFilters(filters = {}) {
    const url = apiConfig.certificados.searchPath;

    const params = {
        OperacionNumero: filters.OperacionNumero,
        ClienteCodigo: filters.ClienteCodigo,
        EstadoCodigo: filters.EstadoCodigo,
        TipoCodigo: filters.TipoCodigo,
        FechaDesde: filters.FechaDesde,
        FechaHasta: filters.FechaHasta,
    };

    logger.logService('CERTIFICATES_API', 'Searching certificates with sanitized filters.', {
        filterCount: Object.values(params).filter(Boolean).length,
    });

    return await httpGet(url, {
        params,
        authScope: apiConfig.certificados.scopeRead,
        serviceName: 'CERTIFICATES_API',
    });
}

async function patchCertificadoById(id, payload = {}) {
    const url = `${apiConfig.certificados.basePath}/${encodeURIComponent(id)}`;
    logger.logService('CERTIFICATES_API', 'Updating certificate payload.', {
        payloadKeys: Object.keys(payload || {}).length,
    });

    return await httpPatch(url, payload, {
        authScope: apiConfig.certificados.scopeWrite,
        serviceName: 'CERTIFICATES_API',
    });
}

async function postCertificadoObservacion(payload = {}) {
    const url = apiConfig.certificados.observacionesPath;
    logger.logService('CERTIFICATES_API', 'Creating certificate observation.', {
        payloadKeys: Object.keys(payload || {}).length,
    });

    return await httpPost(url, payload, {
        authScope: apiConfig.certificados.scopeWrite,
        serviceName: 'CERTIFICATES_API',
    });
}

module.exports = {
    getCertificadoById,
    getCertificadosByFilters,
    patchCertificadoById,
    postCertificadoObservacion,
};
