'use strict';

const env = require('./env');

/**
 * Configuración centralizada de integraciones HTTP y dominios de API.
 * Adaptada al formato actual de src/config/env.js y a las variables API_*
 * definidas en Cloud Run.
 */
const apiConfig = {
    baseUrl: env.api.baseUrl || '',
    timeoutMs: Number(env.api.timeoutMs || 15000),

    token: {
        url: env.api.tokenUrl || '',
        clientId: env.api.clientId || '',
        clientSecret: env.api.clientSecret || '',
        grantType: 'client_credentials',
    },

    certificados: {
        basePath: '/transversales/certificados',
        observacionesPath: '/transversales/certificados/observaciones',
        scopeRead: env.api.certificadosScopeRead || '',
        scopeWrite: env.api.certificadosScopeWrite || '',
    },
};

module.exports = apiConfig;