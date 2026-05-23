'use strict';

/**
 * Convierte observaciones de distintos formatos a texto legible.
 *
 * @param {any} rawObservaciones
 * @param {string|null} fallback
 * @returns {string}
 */
function normalizeObservaciones(rawObservaciones, fallback = null) {
    if (Array.isArray(rawObservaciones)) {
        const parts = rawObservaciones
            .map((item) => {
                if (item === null || item === undefined) {
                    return null;
                }

                if (typeof item === 'string') {
                    return item.trim() || null;
                }

                if (typeof item === 'object') {
                    return (
                        item.descripcion ||
                        item.Descripcion ||
                        item.observacion ||
                        item.Observacion ||
                        item.nombre ||
                        item.Nombre ||
                        JSON.stringify(item)
                    );
                }

                return String(item);
            })
            .filter(Boolean);

        if (parts.length > 0) {
            return parts.join(' | ');
        }
    }

    if (typeof rawObservaciones === 'string' && rawObservaciones.trim()) {
        return rawObservaciones.trim();
    }

    if (fallback && String(fallback).trim()) {
        return String(fallback).trim();
    }

    return 'No existen observaciones.';
}

/**
 * Normaliza el bloque archivo desde la API.
 *
 * @param {object} apiItem
 * @returns {object|null}
 */
function normalizeArchivo(apiItem = {}) {
    const rawArchivo = apiItem.archivo ?? apiItem.Archivo ?? null;

    if (!rawArchivo || typeof rawArchivo !== 'object') {
        return null;
    }

    const id =
        rawArchivo.id ??
        rawArchivo.ID ??
        rawArchivo.Id ??
        null;

    const uuid =
        rawArchivo.uuid ??
        rawArchivo.UUID ??
        rawArchivo.Uuid ??
        null;

    if (!id && !uuid) {
        return null;
    }

    return {
        id,
        uuid,
        raw: rawArchivo,
    };
}

/**
 * Normaliza un certificado individual proveniente desde la API.
 * Devuelve un objeto consistente para el resto de la aplicación.
 *
 * Se incluyen alias compatibles con el formatter nuevo:
 * - cliente
 * - tipo
 * - estado
 * - fecha
 * - referencia
 * - archivo
 *
 * @param {object} apiItem
 * @returns {object|null}
 */
function mapCertificado(apiItem) {
    if (!apiItem || typeof apiItem !== 'object') {
        return null;
    }

    const clienteNombre =
        apiItem.clienteNombre ??
        apiItem.ClienteNombre ??
        apiItem.cliente_nombre ??
        apiItem.operacion?.cliente?.nombre ??
        apiItem.cliente?.nombre ??
        null;

    const tipoNombre =
        apiItem.tipoNombre ??
        apiItem.TipoNombre ??
        apiItem.tipo_nombre ??
        apiItem.tipo?.nombre ??
        null;

    const estadoNombre =
        apiItem.estadoNombre ??
        apiItem.EstadoNombre ??
        apiItem.estado_nombre ??
        apiItem.estado?.nombre ??
        null;

    const fecha =
        apiItem.fecha ??
        apiItem.Fecha ??
        apiItem.fechaCreacion ??
        apiItem.FechaCreacion ??
        apiItem.fechaEmision ??
        apiItem.FechaEmision ??
        null;

    const operacionNumero =
        apiItem.operacionNumero ??
        apiItem.OperacionNumero ??
        apiItem.operacion_numero ??
        apiItem.operacion?.numero ??
        null;

    const observacionSimple =
        apiItem.observacion ??
        apiItem.Observacion ??
        null;

    const observacionesTexto = normalizeObservaciones(
        apiItem.observaciones ?? apiItem.Observaciones ?? null,
        observacionSimple
    );

    const archivo = normalizeArchivo(apiItem);

    return {
        id: apiItem.id ?? apiItem.ID ?? apiItem.Id ?? null,

        operacionNumero,

        clienteCodigo:
            apiItem.clienteCodigo ??
            apiItem.ClienteCodigo ??
            apiItem.cliente_codigo ??
            apiItem.operacion?.cliente?.codigo ??
            apiItem.cliente?.codigo ??
            null,

        clienteNombre,
        cliente: clienteNombre,
        cliente_nombre: clienteNombre,
        razon_social: clienteNombre,

        estadoCodigo:
            apiItem.estadoCodigo ??
            apiItem.EstadoCodigo ??
            apiItem.estado_codigo ??
            apiItem.estado?.codigo ??
            null,

        estadoNombre,
        estado: estadoNombre,
        status: estadoNombre,
        situacion: estadoNombre,

        tipoCodigo:
            apiItem.tipoCodigo ??
            apiItem.TipoCodigo ??
            apiItem.tipo_codigo ??
            apiItem.tipo?.codigo ??
            null,

        tipoNombre,
        tipo: tipoNombre,
        tipo_certificado: tipoNombre,
        nombre_tipo: tipoNombre,

        naturalezaCodigo:
            apiItem.naturalezaCodigo ??
            apiItem.NaturalezaCodigo ??
            apiItem.naturaleza?.codigo ??
            null,

        naturalezaNombre:
            apiItem.naturalezaNombre ??
            apiItem.NaturalezaNombre ??
            apiItem.naturaleza?.nombre ??
            null,

        fecha,
        fecha_emision: fecha,
        created_at: fecha,

        fechaAprobacion:
            apiItem.fechaAprobacion ??
            apiItem.FechaAprobacion ??
            null,

        numeroResolucion:
            apiItem.numeroResolucion ??
            apiItem.NumeroResolucion ??
            null,

        numeroSolicitud:
            apiItem.numeroSolicitud ??
            apiItem.NumeroSolicitud ??
            null,

        numeroAprobacion:
            apiItem.numeroAprobacion ??
            apiItem.NumeroAprobacion ??
            null,

        estaPagado:
            apiItem.estaPagado ??
            apiItem.EstaPagado ??
            null,

        tieneVistoBueno:
            apiItem.tieneVistoBueno ??
            apiItem.TieneVistoBueno ??
            null,

        observacion: observacionSimple,
        observaciones: observacionesTexto,
        comentarios: observacionesTexto,

        referencia: operacionNumero,
        referencia_numero: operacionNumero,
        referencia_id: operacionNumero,

        folio:
            apiItem.folio ??
            apiItem.Folio ??
            apiItem.numeroResolucion ??
            apiItem.NumeroResolucion ??
            apiItem.numeroAprobacion ??
            apiItem.NumeroAprobacion ??
            null,

        archivo,

        raw: apiItem,
    };
}

/**
 * Normaliza una colección de certificados.
 *
 * @param {any} apiResponse
 * @returns {object}
 */
function mapCertificadosCollection(apiResponse) {
    const items =
        Array.isArray(apiResponse)
            ? apiResponse
            : Array.isArray(apiResponse?.items)
                ? apiResponse.items
                : Array.isArray(apiResponse?.results)
                    ? apiResponse.results
                    : Array.isArray(apiResponse?.data)
                        ? apiResponse.data
                        : [];

    return {
        total:
            apiResponse?.total ??
            apiResponse?.Total ??
            apiResponse?.count ??
            items.length,
        items: items.map(mapCertificado).filter(Boolean),
        raw: apiResponse,
    };
}

module.exports = {
    mapCertificado,
    mapCertificadosCollection,
};