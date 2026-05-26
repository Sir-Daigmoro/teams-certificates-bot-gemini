'use strict';

const axios = require('axios');
const apiConfig = require('../config/apiConfig');
const logger = require('../utils/logger');
const { getAccessToken } = require('../services/tokenService');

const httpClient = axios.create({
    baseURL: apiConfig.baseUrl,
    timeout: apiConfig.timeoutMs,
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
    },
});

async function buildRequestOptions(options = {}) {
    const finalOptions = { ...options };
    const headers = { ...(options.headers || {}) };

    if (options.authScope) {
        const token = await getAccessToken(options.authScope);
        headers.Authorization = `Bearer ${token}`;
    }

    finalOptions.headers = headers;
    delete finalOptions.authScope;
    delete finalOptions.serviceName;

    return finalOptions;
}

async function httpGet(url, options = {}) {
    return await requestWithLogging('GET', url, null, options);
}

async function httpPost(url, data = {}, options = {}) {
    return await requestWithLogging('POST', url, data, options);
}

async function httpPatch(url, data = {}, options = {}) {
    return await requestWithLogging('PATCH', url, data, options);
}

async function requestWithLogging(method, url, data, options = {}) {
    const serviceName = options.serviceName || 'EXTERNAL_API';

    try {
        logger.logService(serviceName, `${method} request started.`);
        const finalOptions = await buildRequestOptions(options);
        let response;

        if (method === 'GET') {
            response = await httpClient.get(url, finalOptions);
        } else if (method === 'POST') {
            response = await httpClient.post(url, data, finalOptions);
        } else {
            response = await httpClient.patch(url, data, finalOptions);
        }

        return response.data;
    } catch (error) {
        logHttpError(method, serviceName, error);
        throw buildSafeHttpError(error);
    }
}

function logHttpError(method, serviceName, error) {
    logger.logServiceError({
        service: serviceName,
        message: `${method} request failed.`,
        error,
    });
}

function buildSafeHttpError(error) {
    const safeError = new Error('The external service request could not be completed.');
    safeError.status = error?.response?.status || null;
    safeError.code = error?.code || null;
    safeError.requestContext = logger.extractRequestContext(error);

    return safeError;
}

module.exports = {
    httpClient,
    httpGet,
    httpPost,
    httpPatch,
};
