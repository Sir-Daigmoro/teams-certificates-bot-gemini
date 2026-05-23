'use strict';

const axios = require('axios');
const apiConfig = require('../config/apiConfig');
const logger = require('../utils/logger');
const { getAccessToken } = require('../services/tokenService');

/**
 * Cliente HTTP reutilizable para centralizar:
 * - baseURL
 * - timeout
 * - headers comunes
 * - autenticación Bearer por scope
 * - logging
 * - manejo homogéneo de errores
 */
const httpClient = axios.create({
    baseURL: apiConfig.baseUrl,
    timeout: apiConfig.timeoutMs,
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
    },
});

/**
 * Construye opciones HTTP agregando Authorization si se informa authScope.
 *
 * @param {object} options
 * @returns {Promise<object>}
 */
async function buildRequestOptions(options = {}) {
    const finalOptions = { ...options };
    const headers = { ...(options.headers || {}) };

    if (options.authScope) {
        const token = await getAccessToken(options.authScope);
        headers.Authorization = `Bearer ${token}`;
    }

    finalOptions.headers = headers;
    delete finalOptions.authScope;

    return finalOptions;
}

/**
 * Ejecuta una petición GET.
 *
 * @param {string} url
 * @param {object} options
 * @returns {Promise<any>}
 */
async function httpGet(url, options = {}) {
    try {
        logger.log(`[HTTP][GET] ${url}`);
        const finalOptions = await buildRequestOptions(options);
        const response = await httpClient.get(url, finalOptions);
        return response.data;
    } catch (error) {
        logHttpError('GET', url, error);
        throw error;
    }
}

/**
 * Ejecuta una petición POST.
 *
 * @param {string} url
 * @param {object} data
 * @param {object} options
 * @returns {Promise<any>}
 */
async function httpPost(url, data = {}, options = {}) {
    try {
        logger.log(`[HTTP][POST] ${url}`);
        const finalOptions = await buildRequestOptions(options);
        const response = await httpClient.post(url, data, finalOptions);
        return response.data;
    } catch (error) {
        logHttpError('POST', url, error);
        throw error;
    }
}

/**
 * Ejecuta una petición PATCH.
 *
 * @param {string} url
 * @param {object} data
 * @param {object} options
 * @returns {Promise<any>}
 */
async function httpPatch(url, data = {}, options = {}) {
    try {
        logger.log(`[HTTP][PATCH] ${url}`);
        const finalOptions = await buildRequestOptions(options);
        const response = await httpClient.patch(url, data, finalOptions);
        return response.data;
    } catch (error) {
        logHttpError('PATCH', url, error);
        throw error;
    }
}

/**
 * Registra el detalle del error HTTP para facilitar diagnóstico.
 *
 * @param {string} method
 * @param {string} url
 * @param {any} error
 */
function logHttpError(method, url, error) {
    const status = error?.response?.status;
    const data = error?.response?.data;
    const message = error?.message || 'Error desconocido';

    logger.error(`[HTTP][${method}][ERROR] ${url}`);
    logger.error(`[HTTP][${method}][ERROR][MESSAGE] ${message}`);

    if (status) {
        logger.error(`[HTTP][${method}][ERROR][STATUS] ${status}`);
    }

    if (data) {
        logger.error(
        `[HTTP][${method}][ERROR][DATA] ${JSON.stringify(data, null, 2)}`
        );
    }
}

module.exports = {
    httpClient,
    httpGet,
    httpPost,
    httpPatch,
};