'use strict';

const axios = require('axios');
const config = require('../config/env');
const apiConfig = require('../config/apiConfig');
const logger = require('../utils/logger');

let accessTokenCache = {
    token: null,
    expiresAt: 0,
};

function normalizeText(value) {
    return String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

function extractCertificatesArray(data) {
    if (Array.isArray(data)) {
        return data;
    }

    if (Array.isArray(data?.results)) {
        return data.results;
    }

    if (Array.isArray(data?.data)) {
        return data.data;
    }

    if (Array.isArray(data?.items)) {
        return data.items;
    }

    if (Array.isArray(data?.certificados)) {
        return data.certificados;
    }

    if (Array.isArray(data?.rows)) {
        return data.rows;
    }

    return [];
}

async function getAccessToken() {
    const now = Date.now();

    if (accessTokenCache.token && accessTokenCache.expiresAt > now) {
        logger.logService('LEGACY_CERTIFICATES', 'Using cached authentication token.');
        return accessTokenCache.token;
    }

    const formData = new URLSearchParams();
    formData.append('grant_type', 'client_credentials');
    formData.append('client_id', config.api.clientId);
    formData.append('client_secret', config.api.clientSecret);
    formData.append('scope', apiConfig.certificados.scopeRead);

    try {
        const response = await axios.post(config.api.tokenUrl, formData.toString(), {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Accept: 'application/json',
            },
            timeout: config.api.timeoutMs,
        });

        const token = response.data?.access_token;
        const expiresIn = Number(response.data?.expires_in || 3600);

        if (!token) {
            throw new Error('The authentication response did not include an access token.');
        }

        accessTokenCache = {
            token,
            expiresAt: now + Math.max(expiresIn - 60, 60) * 1000,
        };

        logger.logService('LEGACY_CERTIFICATES', 'Authentication token refreshed.');
        return token;
    } catch (error) {
        logger.logServiceError({
            service: 'LEGACY_CERTIFICATES',
            message: 'Authentication request failed.',
            error,
        });

        throw new Error('No fue posible autenticar la consulta al servicio externo.');
    }
}

async function buildHeaders() {
    const token = await getAccessToken();

    return {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
    };
}

async function apiGet(path, params = {}) {
    const baseUrl = config.api.baseUrl.replace(/\/+$/, '');
    const safePath = path.startsWith('/') ? path : `/${path}`;
    const url = `${baseUrl}${safePath}`;
    const headers = await buildHeaders();

    try {
        const response = await axios.get(url, {
            headers,
            params,
            timeout: config.api.timeoutMs,
        });

        return response.data;
    } catch (error) {
        logger.logServiceError({
            service: 'LEGACY_CERTIFICATES',
            message: 'External read request failed.',
            error,
        });

        throw new Error('No fue posible consultar el servicio externo de certificados.');
    }
}

function extractOperationId(userText) {
    if (!userText) {
        return null;
    }

    const patterns = [
        /\boperaci[oó]n\b[\s:#-]*([0-9]{4,})/i,
        /\bop\b[\s:#-]*([0-9]{4,})/i,
    ];

    for (const pattern of patterns) {
        const match = userText.match(pattern);
        if (match && match[1]) {
            return match[1];
        }
    }

    return null;
}

function extractCertificateId(userText) {
    if (!userText) {
        return null;
    }

    const match = userText.match(/\bcertificado\b[\s:#-]*([0-9]{4,})/i);
    return match && match[1] ? match[1] : null;
}

function extractOrdinalSelection(userText) {
    if (!userText) {
        return null;
    }

    const match = userText.match(/\b(?:certificado|detalle|ver|mostrar|resultado)\s+([1-9][0-9]*)\b/i);
    return match ? Number(match[1]) : null;
}

async function getCertificatesByOperation(operationId) {
    const candidates = [
        { path: apiConfig.certificados.basePath, params: { operacion: operationId } },
        { path: apiConfig.certificados.basePath, params: { operacionId: operationId } },
        { path: apiConfig.certificados.basePath, params: { operationId: operationId } },
        { path: apiConfig.certificados.searchPath, params: { operacion: operationId } },
        { path: apiConfig.certificados.searchPath, params: { operacionId: operationId } },
        { path: apiConfig.certificados.searchPath, params: { operationId: operationId } },
    ];

    let lastError = null;

    for (const candidate of candidates) {
        try {
            logger.logService('LEGACY_CERTIFICATES', 'Trying operation lookup candidate.');
            const data = await apiGet(candidate.path, candidate.params);
            const items = extractCertificatesArray(data);

            if (items.length > 0) {
                logger.logService('LEGACY_CERTIFICATES', 'Operation lookup returned certificate results.', {
                    resultCount: items.length,
                });
                return items;
            }
        } catch (error) {
            lastError = error;
            logger.logServiceError({
                service: 'LEGACY_CERTIFICATES',
                message: 'Operation lookup candidate failed.',
                error,
            });
        }
    }

    if (lastError) {
        throw lastError;
    }

    return [];
}

async function getCertificateById(certificateId) {
    const candidates = [
        `${apiConfig.certificados.basePath}/${certificateId}`,
        `${apiConfig.certificados.searchPath}/${certificateId}`,
    ];

    for (const path of candidates) {
        try {
            logger.logService('LEGACY_CERTIFICATES', 'Trying certificate detail lookup.');
            const data = await apiGet(path);

            if (data && typeof data === 'object' && !Array.isArray(data)) {
                return data;
            }

            const items = extractCertificatesArray(data);
            if (items.length > 0) {
                return items[0];
            }
        } catch (error) {
            logger.logServiceError({
                service: 'LEGACY_CERTIFICATES',
                message: 'Certificate detail candidate failed.',
                error,
            });
        }
    }

    return null;
}

function filterCertificatesByIntent(certificates, userText) {
    if (!Array.isArray(certificates) || certificates.length === 0) {
        return [];
    }

    const normalized = normalizeText(userText);

    if (
        normalized.includes('archivo') ||
        normalized.includes('descarga') ||
        normalized.includes('descargar') ||
        normalized.includes('open') ||
        normalized.includes('download')
    ) {
        return certificates.filter((item) => item && item.archivo !== null && item.archivo !== undefined);
    }

    if (normalized.includes('aceptado') || normalized.includes('aprobado') || normalized.includes('vigente')) {
        return certificates.filter((item) => {
            const estado = normalizeText(item.estado || item.status || item.situacion);
            return (
                estado.includes('aceptado') ||
                estado.includes('aprobado') ||
                estado.includes('vigente') ||
                estado.includes('emitido')
            );
        });
    }

    if (normalized.includes('solicitado')) {
        return certificates.filter((item) => {
            const estado = normalizeText(item.estado || item.status || item.situacion);
            return estado.includes('solicitado');
        });
    }

    return certificates;
}

function addListIndex(certificates) {
    return certificates.map((item, index) => ({
        ...item,
        _listIndex: index + 1,
    }));
}

async function resolveCertificatesQuery(userText, conversationState = null) {
    const operationId = extractOperationId(userText);
    const certificateId = extractCertificateId(userText);
    const ordinalSelection = extractOrdinalSelection(userText);

    if (
        ordinalSelection &&
        conversationState &&
        Array.isArray(conversationState.lastCertificates) &&
        conversationState.lastCertificates.length >= ordinalSelection
    ) {
        const selected = conversationState.lastCertificates[ordinalSelection - 1] || null;

        return {
            mode: selected ? 'single' : 'empty',
            data: selected,
            meta: {
                operationId: conversationState.lastOperationId || null,
            },
        };
    }

    if (certificateId) {
        const cert = await getCertificateById(certificateId);

        return {
            mode: cert ? 'single' : 'empty',
            data: cert,
            meta: {},
        };
    }

    if (operationId) {
        let certificates = await getCertificatesByOperation(operationId);
        certificates = filterCertificatesByIntent(certificates, userText);
        certificates = addListIndex(certificates);

        if (!certificates.length) {
            return {
                mode: 'empty',
                data: [],
                meta: {
                    operationId,
                },
            };
        }

        if (certificates.length === 1) {
            return {
                mode: 'single',
                data: certificates[0],
                meta: {
                    operationId,
                },
            };
        }

        return {
            mode: 'list',
            data: certificates.slice(0, config.api.resultsLimit),
            meta: {
                operationId,
                totalFound: certificates.length,
            },
        };
    }

    return {
        mode: 'empty',
        data: null,
        meta: {},
    };
}

module.exports = {
    resolveCertificatesQuery,
};
