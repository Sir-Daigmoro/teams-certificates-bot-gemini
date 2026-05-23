'use strict';

/**
 * Valida que un valor exista y no venga vacío.
 *
 * @param {any} value
 * @returns {boolean}
 */
function hasValue(value) {
    return value !== undefined && value !== null && String(value).trim() !== '';
}

/**
 * Valida que un identificador tenga contenido.
 *
 * @param {string|number} id
 * @returns {boolean}
 */
function isValidId(id) {
    return hasValue(id);
}

/**
 * Valida si el valor tiene formato de fecha YYYY-MM-DD.
 *
 * @param {string} dateString
 * @returns {boolean}
 */
function isValidIsoDate(dateString) {
    if (!hasValue(dateString)) {
        return false;
    }

    const regex = /^\d{4}-\d{2}-\d{2}$/;
    if (!regex.test(dateString)) {
        return false;
    }

    const date = new Date(dateString);
    return !Number.isNaN(date.getTime());
}

/**
 * Valida que al menos un filtro venga informado.
 *
 * @param {object} filters
 * @returns {boolean}
 */
function hasAtLeastOneFilter(filters = {}) {
    return Object.values(filters).some((value) => hasValue(value));
}

/**
 * Valida el rango de fechas si ambas vienen informadas.
 *
 * @param {string} fechaDesde
 * @param {string} fechaHasta
 * @returns {boolean}
 */
function isValidDateRange(fechaDesde, fechaHasta) {
    if (!hasValue(fechaDesde) || !hasValue(fechaHasta)) {
        return true;
    }

    if (!isValidIsoDate(fechaDesde) || !isValidIsoDate(fechaHasta)) {
        return false;
    }

    return new Date(fechaDesde) <= new Date(fechaHasta);
}

/**
 * Normaliza un número de operación/despacho.
 *
 * Casos esperados:
 * - 125646
 * - I-125646
 * - i-125646
 * - I 125646
 * - i 125646
 *
 * Devuelve sólo la parte numérica.
 *
 * @param {string|number} value
 * @returns {string|null}
 */
function normalizeOperacionNumero(value) {
    if (!hasValue(value)) {
        return null;
    }

    const text = String(value).trim();

    // Elimina prefijos como I- o I espacio
    const normalized = text
        .replace(/^[iI]\s*-\s*/i, '')
        .replace(/^[iI]\s+/i, '')
        .trim();

    const match = normalized.match(/\d+/);
    return match ? match[0] : null;
}

module.exports = {
    hasValue,
    isValidId,
    isValidIsoDate,
    hasAtLeastOneFilter,
    isValidDateRange,
    normalizeOperacionNumero,
};