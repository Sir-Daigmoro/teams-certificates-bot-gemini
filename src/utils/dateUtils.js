'use strict';

const { hasValue } = require('./validators');

/**
 * Valida si una cadena ya viene en formato YYYY-MM-DD.
 *
 * @param {string} value
 * @returns {boolean}
 */
function isIsoDateString(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/**
 * Normaliza una fecha al formato YYYY-MM-DD si es posible.
 * Si no puede convertirla, retorna null.
 *
 * Importante:
 * Si ya viene en formato YYYY-MM-DD, se devuelve tal cual
 * para evitar desfases por zona horaria.
 *
 * @param {string|Date} value
 * @returns {string|null}
 */
function toIsoDate(value) {
    if (!hasValue(value)) {
        return null;
    }

    if (isIsoDateString(value)) {
        return value;
    }

    if (value instanceof Date) {
        return formatDate(value);
    }

    const parsedDate = new Date(value);
    if (Number.isNaN(parsedDate.getTime())) {
        return null;
    }

    return formatDate(parsedDate);
}

/**
 * Formatea un objeto Date a YYYY-MM-DD.
 *
 * @param {Date} date
 * @returns {string}
 */
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

/**
 * Limpia y normaliza un rango de fechas.
 *
 * @param {string|Date} fechaDesde
 * @param {string|Date} fechaHasta
 * @returns {{ fechaDesde: string|null, fechaHasta: string|null }}
 */
function normalizeDateRange(fechaDesde, fechaHasta) {
    return {
        fechaDesde: toIsoDate(fechaDesde),
        fechaHasta: toIsoDate(fechaHasta),
    };
}

module.exports = {
    toIsoDate,
    formatDate,
    normalizeDateRange,
};