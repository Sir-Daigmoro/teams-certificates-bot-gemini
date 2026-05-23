'use strict';

const axios = require('axios');
const qs = require('querystring');
const apiConfig = require('../config/apiConfig');
const logger = require('../utils/logger');

/**
 * Cache en memoria por scope.
 * Estructura:
 * {
 *   [scope]: {
 *     accessToken: string,
 *     expiresAt: number
 *   }
 * }
 */
const tokenCache = {};

/**
 * Retorna un access token válido para el scope solicitado.
 * Si existe en cache y aún no expira, reutiliza el token.
 *
 * @param {string} scope
 * @returns {Promise<string>}
 */
async function getAccessToken(scope) {
    if (!scope) {
        throw new Error('El scope es obligatorio para obtener un access token.');
    }

    const cachedToken = tokenCache[scope];
    const now = Date.now();

    if (cachedToken && cachedToken.accessToken && cachedToken.expiresAt > now + 60000) {
        logger.log(`[TOKEN][CACHE] Reutilizando token en memoria para scope: ${scope}`);
        return cachedToken.accessToken;
    }

    logger.log(`[TOKEN][REQUEST] Solicitando nuevo token para scope: ${scope}`);
    logger.log(`[TOKEN][REQUEST][URL] ${apiConfig.token.url}`);
    logger.log(`[TOKEN][REQUEST][TIMEOUT_MS] ${apiConfig.timeoutMs}`);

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
        throw new Error('No fue posible obtener access_token desde el servidor de autenticación.');
        }

        tokenCache[scope] = {
        accessToken,
        expiresAt: now + expiresIn * 1000,
        };

        logger.log(`[TOKEN][SUCCESS] Token obtenido correctamente para scope: ${scope}`);
        return accessToken;
    } catch (error) {
        logger.error('[TOKEN][ERROR] Falló la obtención del token.');
        logger.error(`[TOKEN][ERROR][MESSAGE] ${error?.message || 'Error desconocido'}`);

        if (error?.code) {
        logger.error(`[TOKEN][ERROR][CODE] ${error.code}`);
        }

        if (error?.response?.status) {
        logger.error(`[TOKEN][ERROR][STATUS] ${error.response.status}`);
        }

        if (error?.response?.data) {
        logger.error(
            `[TOKEN][ERROR][DATA] ${JSON.stringify(error.response.data, null, 2)}`
        );
        }

        throw error;
    }
}

/**
 * Limpia manualmente la cache de tokens.
 */
function clearTokenCache() {
    Object.keys(tokenCache).forEach((key) => delete tokenCache[key]);
    logger.log('[TOKEN][CACHE] Cache limpiada manualmente.');
}

module.exports = {
    getAccessToken,
    clearTokenCache,
};