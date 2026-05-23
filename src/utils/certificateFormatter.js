'use strict';

const config = require('../config/env');

/**
 * Devuelve un texto seguro cuando el valor es nulo o vacío.
 * @param {any} value
 * @param {string} fallback
 * @returns {string}
 */
function safeText(value, fallback = 'No informado') {
    if (value === null || value === undefined || value === '') {
        return fallback;
    }

    return String(value);
}

/**
 * Obtiene el primer valor disponible entre varias propiedades.
 * @param {object} obj
 * @param {string[]} keys
 * @param {string} fallback
 * @returns {string}
 */
function pickFirst(obj, keys, fallback = 'No informado') {
    if (!obj || typeof obj !== 'object') {
        return fallback;
    }

    for (const key of keys) {
        if (obj[key] !== undefined && obj[key] !== null && obj[key] !== '') {
            return String(obj[key]);
        }
    }

    return fallback;
}

/**
 * Indica si el certificado posee archivo asociado.
 * @param {object} certificado
 * @returns {boolean}
 */
function hasAttachedFile(certificado) {
    return !!(
        certificado &&
        certificado.archivo &&
        certificado.archivo.id &&
        certificado.archivo.uuid
    );
}

/**
 * Construye los enlaces públicos de apertura y descarga.
 * @param {string} uuid
 * @returns {{ openUrl: string, downloadUrl: string }}
 */
function buildFileUrls(uuid) {
    const baseUrl = (config.api.filesBaseUrl || 'https://files.example.com').replace(/\/+$/, '');

    return {
        openUrl: `${baseUrl}/open/${uuid}`,
        downloadUrl: `${baseUrl}/download/${uuid}`,
    };
}

/**
 * Obtiene el estado del certificado.
 * @param {object} certificado
 * @returns {string}
 */
function getCertificateStatus(certificado) {
    return pickFirst(certificado, ['estado', 'status', 'situacion'], 'No informado');
}

/**
 * Determina si el estado permite tratarlo como aprobado/usable.
 * @param {object} certificado
 * @returns {boolean}
 */
function isApprovedCertificate(certificado) {
    const status = getCertificateStatus(certificado).toLowerCase();

    return (
        status.includes('aprobado') ||
        status.includes('aceptado') ||
        status.includes('vigente') ||
        status.includes('emitido')
    );
}

/**
 * Determina si el estado bloquea exposición del archivo.
 * @param {object} certificado
 * @returns {boolean}
 */
function isBlockedCertificate(certificado) {
    const status = getCertificateStatus(certificado).toLowerCase();

    return (
        status.includes('rechazado') ||
        status.includes('anulado') ||
        status.includes('eliminado') ||
        status.includes('descartado') ||
        status.includes('cancelado')
    );
}

/**
 * Normaliza el nombre del estado para mostrarlo de forma consistente.
 * @param {string} status
 * @returns {string}
 */
function formatStatusLabel(status) {
    const value = safeText(status, 'No informado').trim().toUpperCase();

    if (value === 'ACEPTADO' || value === 'APROBADO' || value === 'VIGENTE' || value === 'EMITIDO') {
        return `Aprobado (${value})`;
    }

    if (value === 'SOLICITADO') {
        return 'Pendiente (SOLICITADO)';
    }

    return value;
}

/**
 * Convierte una fecha a formato legible para usuarios.
 * @param {string} value
 * @returns {string}
 */
function formatDate(value) {
    if (!value) {
        return 'No informada';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return new Intl.DateTimeFormat('es-CL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    }).format(date);
}

/**
 * Resume los estados dentro de una lista.
 * @param {object[]} certificados
 * @returns {string}
 */
function buildStatusSummary(certificados) {
    const summary = {
        approved: 0,
        pending: 0,
        other: 0,
    };

    for (const item of certificados) {
        const status = getCertificateStatus(item).toUpperCase();

        if (
            status.includes('ACEPTADO') ||
            status.includes('APROBADO') ||
            status.includes('VIGENTE') ||
            status.includes('EMITIDO')
        ) {
            summary.approved += 1;
        } else if (status.includes('SOLICITADO')) {
            summary.pending += 1;
        } else {
            summary.other += 1;
        }
    }

    const parts = [];

    if (summary.approved > 0) {
        parts.push(`${summary.approved} aprobados`);
    }

    if (summary.pending > 0) {
        parts.push(`${summary.pending} pendientes`);
    }

    if (summary.other > 0) {
        parts.push(`${summary.other} en otros estados`);
    }

    return parts.length > 0 ? parts.join(', ') : 'Sin resumen disponible';
}

/**
 * Construye una línea compacta de archivo según estado.
 * @param {object} certificado
 * @returns {string[]}
 */
function buildFileSection(certificado) {
    const lines = [];
    const approved = isApprovedCertificate(certificado);
    const blocked = isBlockedCertificate(certificado);
    const hasFile = hasAttachedFile(certificado);

    if (!hasFile) {
        lines.push('Archivo digital: No disponible');
        return lines;
    }

    if (approved) {
        const { openUrl, downloadUrl } = buildFileUrls(certificado.archivo.uuid);
        lines.push('Archivo digital: Disponible');
        lines.push(`Abrir: ${openUrl}`);
        lines.push(`Descargar: ${downloadUrl}`);
        return lines;
    }

    if (blocked) {
        lines.push('Archivo digital: Disponible, pero no se expone por el estado actual');
        return lines;
    }

    lines.push('Archivo digital: Disponible, pero sujeto a validación según estado');
    return lines;
}

/**
 * Formatea un certificado en detalle.
 * @param {object} certificado
 * @returns {string}
 */
function formatCertificateMessage(certificado) {
    if (!certificado || typeof certificado !== 'object') {
        return 'No fue posible interpretar la información del certificado.';
    }

    const id = pickFirst(certificado, ['id']);
    const tipo = pickFirst(certificado, ['tipo', 'tipo_certificado', 'nombre_tipo']);
    const estado = formatStatusLabel(getCertificateStatus(certificado));
    const cliente = pickFirst(certificado, ['cliente', 'cliente_nombre', 'razon_social']);
    const fecha = formatDate(pickFirst(certificado, ['fecha', 'fecha_emision', 'created_at'], ''));
    const observaciones = pickFirst(certificado, ['observaciones', 'comentarios'], 'No existen observaciones.');
    const folio = pickFirst(certificado, ['folio', 'numero', 'codigo', 'certificado'], '');
    const referencia = pickFirst(certificado, ['referencia', 'referencia_id', 'referencia_numero'], '');

    const lines = [];
    lines.push('CERTIFICADO');
    lines.push(`ID: ${id}`);
    lines.push(`Tipo: ${tipo}`);
    lines.push(`Estado: ${estado}`);

    if (folio && folio !== 'No informado') {
        lines.push(`Folio: ${folio}`);
    }

    lines.push(`Cliente: ${cliente}`);
    lines.push(`Fecha: ${fecha}`);

    if (referencia && referencia !== 'No informado') {
        lines.push(`Operación: ${referencia}`);
    }

    lines.push(`Observaciones: ${observaciones}`);
    lines.push(...buildFileSection(certificado));

    return lines.join('\n');
}

/**
 * Formatea una lista detallada de certificados.
 * @param {object[]} certificados
 * @param {string|null} operationId
 * @returns {string}
 */
function formatCertificateListMessage(certificados, operationId = null) {
    if (!Array.isArray(certificados) || certificados.length === 0) {
        return 'No se encontraron certificados para la consulta realizada.';
    }

    const cliente = pickFirst(certificados[0], ['cliente', 'cliente_nombre', 'razon_social'], 'No informado');
    const total = certificados.length;
    const resumen = buildStatusSummary(certificados);

    const lines = [];

    lines.push('RESULTADO DE CERTIFICADOS');

    if (operationId) {
        lines.push(`Operación: ${operationId}`);
    }

    lines.push(`Cliente: ${cliente}`);
    lines.push(`Total: ${total}`);
    lines.push(`Resumen: ${resumen}`);
    lines.push('');

    certificados.forEach((item, index) => {
        const id = pickFirst(item, ['id']);
        const tipo = pickFirst(item, ['tipo', 'tipo_certificado', 'nombre_tipo']);
        const estado = formatStatusLabel(getCertificateStatus(item));
        const fecha = formatDate(pickFirst(item, ['fecha', 'fecha_emision', 'created_at'], ''));
        const folio = pickFirst(item, ['folio', 'numero', 'codigo', 'certificado'], '');
        const hasFileText = hasAttachedFile(item) ? 'Sí' : 'No';

        lines.push(`${index + 1}. ${tipo}`);
        lines.push(`   ID: ${id}`);
        lines.push(`   Estado: ${estado}`);
        lines.push(`   Fecha: ${fecha}`);

        if (folio && folio !== 'No informado') {
            lines.push(`   Folio: ${folio}`);
        }

        lines.push(`   Archivo: ${hasFileText}`);

        if (hasAttachedFile(item) && isApprovedCertificate(item)) {
            const { openUrl, downloadUrl } = buildFileUrls(item.archivo.uuid);
            lines.push(`   Abrir: ${openUrl}`);
            lines.push(`   Descargar: ${downloadUrl}`);
        }

        if (index < certificados.length - 1) {
            lines.push('');
        }
    });

    lines.push('');
    lines.push('Puedes pedir el detalle de uno indicando, por ejemplo: consultar certificado 12345');

    return lines.join('\n');
}

/**
 * Formatea un resumen de múltiples resultados.
 * @param {object[]} certificados
 * @param {string|null} operationId
 * @param {number|null} totalFound
 * @returns {string}
 */
function formatCertificateSummary(certificados, operationId = null, totalFound = null) {
    if (!Array.isArray(certificados) || certificados.length === 0) {
        return 'No se encontraron certificados para la consulta realizada.';
    }

    const cliente = pickFirst(certificados[0], ['cliente', 'cliente_nombre', 'razon_social'], 'No informado');
    const total = totalFound || certificados.length;
    const resumen = buildStatusSummary(certificados);
    const lines = [];

    lines.push('RESULTADO DE CERTIFICADOS');

    if (operationId) {
        lines.push(`Operación: ${operationId}`);
    }

    lines.push(`Cliente: ${cliente}`);
    lines.push(`Total: ${total}`);
    lines.push(`Resumen: ${resumen}`);
    lines.push('');

    certificados.forEach((item, index) => {
        const id = pickFirst(item, ['id']);
        const tipo = pickFirst(item, ['tipo', 'tipo_certificado', 'nombre_tipo']);
        const estado = formatStatusLabel(getCertificateStatus(item));
        const fecha = formatDate(pickFirst(item, ['fecha', 'fecha_emision', 'created_at'], ''));
        const hasFileText = hasAttachedFile(item) ? 'Sí' : 'No';

        lines.push(
            `${index + 1}. ID ${id} | ${tipo} | ${estado} | Fecha ${fecha} | Archivo ${hasFileText}`
        );
    });

    lines.push('');
    lines.push('Puedes pedirme el detalle de uno indicando, por ejemplo: consultar certificado 12345');

    return lines.join('\n');
}

module.exports = {
    hasAttachedFile,
    buildFileUrls,
    formatCertificateMessage,
    formatCertificateListMessage,
    formatCertificateSummary,
};
