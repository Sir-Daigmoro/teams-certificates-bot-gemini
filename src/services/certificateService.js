'use strict';

const axios = require('axios');
const config = require('../config/env');

let accessTokenCache = {
    token: null,
    expiresAt: 0,
};

/**
 * Normaliza texto para comparar sin acentos ni diferencias de mayúsculas.
 * @param {string} value
 * @returns {string}
 */
function normalizeText(value) {
    return String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

/**
 * Extrae un arreglo de certificados desde distintas formas posibles de respuesta.
 * @param {any} data
 * @returns {object[]}
 */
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

/**
 * Obtiene token OAuth por client_credentials.
 * @returns {Promise<string>}
 */
async function getAccessToken() {
    const now = Date.now();

    if (accessTokenCache.token && accessTokenCache.expiresAt > now) {
        return accessTokenCache.token;
    }

    const formData = new URLSearchParams();
    formData.append('grant_type', 'client_credentials');
    formData.append('client_id', config.api.clientId);
    formData.append('client_secret', config.api.clientSecret);
    formData.append('scope', config.api.certificadosScopeRead);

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
        throw new Error('No se recibió access_token desde el endpoint OAuth');
    }

    accessTokenCache = {
        token,
        expiresAt: now + Math.max(expiresIn - 60, 60) * 1000,
    };

    return token;
}

/**
 * Construye headers autenticados.
 * @returns {Promise<object>}
 */
async function buildHeaders() {
    const token = await getAccessToken();

    return {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
    };
}

/**
 * Ejecuta GET autenticado.
 * @param {string} path
 * @param {object} params
 * @returns {Promise<any>}
 */
async function apiGet(path, params = {}) {
    const baseUrl = config.api.baseUrl.replace(/\/+$/, '');
    const safePath = path.startsWith('/') ? path : `/${path}`;
    const url = `${baseUrl}${safePath}`;
    const headers = await buildHeaders();

    const response = await axios.get(url, {
        headers,
        params,
        timeout: config.api.timeoutMs,
    });

    return response.data;
}

/**
 * Extrae operación desde el texto.
 * @param {string} userText
 * @returns {string|null}
 */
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

/**
 * Extrae ID explícito de certificado.
 * @param {string} userText
 * @returns {string|null}
 */
function extractCertificateId(userText) {
    if (!userText) {
        return null;
    }

    const match = userText.match(/\bcertificado\b[\s:#-]*([0-9]{4,})/i);
    return match && match[1] ? match[1] : null;
    }

    /**
     * Extrae selección ordinal.
     * @param {string} userText
     * @returns {number|null}
     */
    function extractOrdinalSelection(userText) {
    if (!userText) {
        return null;
    }

    const match = userText.match(/\b(?:certificado|detalle|ver|mostrar|resultado)\s+([1-9][0-9]*)\b/i);
    return match ? Number(match[1]) : null;
    }

    /**
     * Obtiene certificados por operación.
     * Prioriza nombres de parámetro en español.
     * @param {string} operationId
     * @returns {Promise<object[]>}
     */
    async function getCertificatesByOperation(operationId) {
    const candidates = [
        { path: '/transversales/certificados', params: { operacion: operationId } },
        { path: '/certificados', params: { operacion: operationId } },

        { path: '/transversales/certificados', params: { operacionId: operationId } },
        { path: '/certificados', params: { operacionId: operationId } },

        { path: '/transversales/certificados', params: { operationId: operationId } },
        { path: '/certificados', params: { operationId: operationId } },
    ];

    let lastError = null;

    for (const candidate of candidates) {
        try {
        console.log(
            '[BOT][CERT][TRY]',
            JSON.stringify({
            path: candidate.path,
            params: candidate.params,
            })
        );

        const data = await apiGet(candidate.path, candidate.params);
        const items = extractCertificatesArray(data);

        console.log(
            '[BOT][CERT][OK]',
            JSON.stringify({
            path: candidate.path,
            params: candidate.params,
            count: items.length,
            })
        );

        if (items.length > 0) {
            return items;
        }
        } catch (error) {
        lastError = error;

        console.error(
            '[BOT][CERT][FAIL]',
            JSON.stringify({
            path: candidate.path,
            params: candidate.params,
            status: error.response?.status || null,
            body: error.response?.data || null,
            })
        );
        }
    }

    if (lastError) {
        throw lastError;
    }

    return [];
}

/**
 * Obtiene certificado por ID.
 * @param {string} certificateId
 * @returns {Promise<object|null>}
 */
async function getCertificateById(certificateId) {
    const candidates = [
        `/transversales/certificados/${certificateId}`,
        `/certificados/${certificateId}`,
    ];

    for (const path of candidates) {
        try {
        console.log('[BOT][CERT][TRY_ID]', path);

        const data = await apiGet(path);

        if (data && typeof data === 'object' && !Array.isArray(data)) {
            return data;
        }

        const items = extractCertificatesArray(data);
        if (items.length > 0) {
            return items[0];
        }
        } catch (error) {
        console.error(
            '[BOT][CERT][FAIL_ID]',
            JSON.stringify({
            path,
            status: error.response?.status || null,
            body: error.response?.data || null,
            })
        );
        }
    }

    return null;
}

/**
 * Filtra por intención.
 * @param {object[]} certificates
 * @param {string} userText
 * @returns {object[]}
 */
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

/**
 * Agrega índice.
 * @param {object[]} certificates
 * @returns {object[]}
 */
function addListIndex(certificates) {
    return certificates.map((item, index) => ({
        ...item,
        _listIndex: index + 1,
    }));
}

/**
 * Resuelve consulta del usuario.
 * @param {string} userText
 * @param {object|null} conversationState
 * @returns {Promise<{mode: string, data: any, meta: object}>}
 */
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