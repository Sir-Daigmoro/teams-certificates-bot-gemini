'use strict';

const axios = require('axios');
const qs = require('querystring');
const apiConfig = require('../config/apiConfig');
const logger = require('../utils/logger');

const tokenCache = {};

async function getAccessToken(scope) {
    if (!scope) {
        throw new Error('A read or write scope is required to obtain an access token.');
    }

    const cachedToken = tokenCache[scope];
    const now = Date.now();

    if (cachedToken && cachedToken.accessToken && cachedToken.expiresAt > now + 60000) {
        logger.logService('AUTH_TOKEN', 'Using cached access token.');
        return cachedToken.accessToken;
    }

    logger.logService('AUTH_TOKEN', 'Requesting a new access token.');

    try {
        const response = await axios.post(
            apiConfig.token.url,
            qs.stringify({
                grant_type: apiConfig.token.grantType,
                client_id: apiConfig.token.clientId,
                client_secret: apiConfig.token.clientSecret,
                scope,
            }),
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    Accept: 'application/json',
                },
                timeout: apiConfig.timeoutMs,
            }
        );

        const accessToken = response?.data?.access_token;
        const expiresIn = Number(response?.data?.expires_in || 3600);

        if (!accessToken) {
            throw new Error('The authentication response did not include an access token.');
        }

        tokenCache[scope] = {
            accessToken,
            expiresAt: now + expiresIn * 1000,
        };

        logger.logService('AUTH_TOKEN', 'Access token obtained successfully.');
        return accessToken;
    } catch (error) {
        logger.logServiceError({
            service: 'AUTH_TOKEN',
            message: 'Token request failed.',
            error,
        });

        throw new Error('Authentication with the external service is temporarily unavailable.');
    }
}

function clearTokenCache() {
    Object.keys(tokenCache).forEach((key) => delete tokenCache[key]);
    logger.logService('AUTH_TOKEN', 'Token cache cleared.');
}

module.exports = {
    getAccessToken,
    clearTokenCache,
};
