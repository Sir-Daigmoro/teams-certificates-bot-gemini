'use strict';

function log(...args) {
    console.log('[BOT]', ...args);
}

function warn(...args) {
    console.warn('[BOT][WARN]', ...args);
}

function error(...args) {
    console.error('[BOT][ERROR]', ...args);
}

function cleanMeta(meta = {}) {
    return Object.fromEntries(
        Object.entries(meta).filter(([, value]) => value !== undefined && value !== null && value !== '')
    );
}

function formatMeta(meta = {}) {
    const sanitizedMeta = cleanMeta(meta);
    const keys = Object.keys(sanitizedMeta);

    if (keys.length === 0) {
        return '';
    }

    return ` | ${JSON.stringify(sanitizedMeta)}`;
}

function maskIdentifier(value = '') {
    const text = String(value || '').trim();

    if (!text) {
        return '';
    }

    if (text.length <= 6) {
        return `${text.slice(0, 1)}***`;
    }

    return `${text.slice(0, 3)}***${text.slice(-2)}`;
}

function extractRequestContext(source = {}) {
    const headers = source?.response?.headers || source?.headers || {};

    return cleanMeta({
        requestId:
            headers['x-request-id'] ||
            headers['request-id'] ||
            headers['x-ms-request-id'] ||
            headers['x-amzn-requestid'],
        correlationId:
            headers['x-correlation-id'] ||
            headers['correlation-id'] ||
            headers['x-ms-correlation-request-id'],
    });
}

function logService(service, message, meta = {}) {
    console.log(`[BOT][${service}] ${message}${formatMeta(meta)}`);
}

function logServiceError({
    service = 'APP',
    message = 'Unexpected service error.',
    error: err = null,
    status,
    requestId,
    correlationId,
    code,
} = {}) {
    const requestContext = err ? extractRequestContext(err) : {};
    const finalMeta = cleanMeta({
        status: status || err?.response?.status,
        code: code || err?.code,
        requestId: requestId || requestContext.requestId,
        correlationId: correlationId || requestContext.correlationId,
    });

    console.error(`[BOT][${service}][ERROR] ${message}${formatMeta(finalMeta)}`);
}

module.exports = {
    log,
    warn,
    error,
    logService,
    logServiceError,
    maskIdentifier,
    extractRequestContext,
};
