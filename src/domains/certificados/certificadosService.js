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

async function obtenerCertificadoPorId(id) {
    if (!isValidId(id)) {
        throw new Error('El identificador del certificado es obligatorio.');
    }

    logger.logService('CERTIFICATES_SERVICE', 'Resolving certificate by id.');

    const apiResponse = await getCertificadoById(id);
    return mapCertificado(apiResponse);
}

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
        throw new Error('El rango de fechas informado no es valido.');
    }

    logger.logService('CERTIFICATES_SERVICE', 'Searching certificates.', {
        filterCount: Object.values(cleanFilters).filter(Boolean).length,
    });

    const apiResponse = await getCertificadosByFilters(cleanFilters);
    return mapCertificadosCollection(apiResponse);
}

async function actualizarCertificado(id, payload = {}) {
    if (!isValidId(id)) {
        throw new Error('El identificador del certificado es obligatorio para actualizar.');
    }

    if (!payload || typeof payload !== 'object' || Object.keys(payload).length === 0) {
        throw new Error('Debes informar un payload de actualizacion.');
    }

    logger.logService('CERTIFICATES_SERVICE', 'Forwarding certificate update request.', {
        payloadKeys: Object.keys(payload).length,
    });

    return await patchCertificadoById(id, payload);
}

async function crearObservacionCertificado(payload = {}) {
    if (!payload || typeof payload !== 'object' || Object.keys(payload).length === 0) {
        throw new Error('Debes informar un payload para crear la observacion.');
    }

    logger.logService('CERTIFICATES_SERVICE', 'Forwarding observation creation request.', {
        payloadKeys: Object.keys(payload).length,
    });

    return await postCertificadoObservacion(payload);
}

module.exports = {
    obtenerCertificadoPorId,
    buscarCertificados,
    actualizarCertificado,
    crearObservacionCertificado,
};
