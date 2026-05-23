'use strict';

const config = require('../../config/env');

/**
 * Construye un prompt controlado para que Gemini redacte respuestas
 * naturales, ejecutivas y basadas únicamente en datos reales.
 *
 * IMPORTANTE:
 * - Gemini NO consulta la API.
 * - Gemini NO debe inventar información.
 * - Gemini solo redacta a partir de los datos ya validados.
 */

/**
 * Sanitiza el texto del usuario para incluirlo como contexto.
 *
 * @param {string} value
 * @returns {string}
 */
function sanitizeUserText(value) {
    if (!value) {
        return '';
    }

    return String(value).trim();
}

/**
 * Convierte la colección de certificados a un payload compacto
 * y consistente para entregárselo a Gemini.
 *
 * @param {object[]} certificados
 * @returns {object[]}
 */
function buildCertificadosPayload(certificados = []) {
    const filesBaseUrl = (config.api.filesBaseUrl || 'https://files.example.com').replace(/\/+$/, '');

    return certificados.map((item) => ({
        id: item.id ?? null,
        operacionNumero: item.operacionNumero ?? item.referencia ?? null,
        folio: item.folio ?? null,
        tipo: item.tipo ?? item.tipoNombre ?? null,
        estado: item.estado ?? item.estadoNombre ?? null,
        cliente: item.cliente ?? item.clienteNombre ?? null,
        fecha: item.fecha ?? item.fecha_emision ?? item.created_at ?? null,
        observaciones: item.observaciones ?? item.comentarios ?? null,
        archivoDisponible: !!(item.archivo && item.archivo.uuid),
        archivo: item.archivo
            ? {
                id: item.archivo.id ?? null,
                uuid: item.archivo.uuid ?? null,
                openUrl: item.archivo.uuid
                    ? `${filesBaseUrl}/open/${item.archivo.uuid}`
                    : null,
                downloadUrl: item.archivo.uuid
                    ? `${filesBaseUrl}/download/${item.archivo.uuid}`
                    : null,
            }
            : null,
    }));
}

/**
 * Construye el prompt final para Gemini.
 *
 * @param {object} params
 * @param {'operacion'|'certificado'|'busqueda'} params.mode
 * @param {string|null} params.operacionNumero
 * @param {object[]} params.certificados
 * @param {number} params.total
 * @param {string} params.userText
 * @param {number} params.maxDetalle
 * @returns {string}
 */
function buildCertificadosPrompt({
    mode = 'busqueda',
    operacionNumero = null,
    certificados = [],
    total = 0,
    userText = '',
    maxDetalle = 5,
}) {
    const safeUserText = sanitizeUserText(userText);
    const payload = buildCertificadosPayload(certificados);

    return `
Eres un asistente corporativo que responde consultas de certificados de manera profesional, clara, ejecutiva y natural, como si fueras un agente humano experto.

OBJETIVO
Redacta una respuesta basada EXCLUSIVAMENTE en los datos entregados. La respuesta debe sentirse natural, útil y profesional, no como una lista cruda de datos.

REGLAS OBLIGATORIAS
1. No inventes información.
2. No agregues campos, fechas, estados, clientes o conclusiones que no estén en los datos.
3. No supongas acciones no informadas por el sistema.
4. No digas que modificaste, gestionaste o actualizaste nada.
5. El bot es SOLO LECTURA. Nunca sugieras que puedes modificar certificados.
6. Redacta en español.
7. Usa un tono ejecutivo, claro, cercano y profesional.
8. Usa formato simple y limpio.
9. Puedes usar markdown ligero para destacar información importante, por ejemplo:
   - **Estado**
   - **Cliente**
   - **Archivo disponible**
10. Si hay varios certificados:
    - Resume primero la situación general.
    - Destaca cuántos están aprobados/aceptados y cuántos están pendientes/solicitados si aplica.
    - Luego presenta el detalle de forma ordenada y fácil de leer.
11. Si hay un solo certificado:
    - Responde como un agente que entrega una síntesis clara.
    - Destaca tipo, estado, cliente, fecha y disponibilidad de archivo.
12. Si un certificado tiene archivo disponible y el estado es aceptado/aprobado/vigente/emitido:
    - Puedes mencionar que tiene archivo disponible para apertura o descarga.
13. Si tiene archivo disponible pero el estado es solicitado u otro no final:
    - Indica que existe archivo, pero que el estado aún requiere revisión o que no corresponde asumir uso final.
14. Si no hay resultados:
    - Indícalo con naturalidad.
15. Debes cerrar SIEMPRE exactamente con esta frase:
**¿Necesitas descargar alguno?**

ESTILO ESPERADO
- Natural
- Ejecutivo
- Claro
- Breve, pero útil
- Sin exageraciones
- Sin lenguaje robotizado
- Sin frases tipo “según el sistema” repetidas muchas veces
- Sin usar JSON en la respuesta
- Sin decir “a continuación se presenta” salvo que realmente aporte

CONTEXTO DE LA CONSULTA
- Tipo de consulta: ${mode}
- Operación consultada: ${operacionNumero || 'No informada'}
- Total de certificados considerados: ${total}
- Máximo de detalle esperado: ${maxDetalle}
- Mensaje original del usuario: ${safeUserText || 'No informado'}

DATOS REALES
${JSON.stringify(payload, null, 2)}

INSTRUCCIONES DE REDACCIÓN
- Si hay más de un certificado, comienza con un resumen general.
- Luego muestra cada certificado en un bloque breve, separando bien la información.
- Destaca visualmente:
  - **ID**
  - **Tipo**
  - **Estado**
  - **Archivo disponible**
- Si existe URL de descarga o apertura y corresponde mostrarla por estado, inclúyela de manera clara.
- Si hay observaciones relevantes, inclúyelas resumidas sin alterar su sentido.
- Evita repetir demasiado el nombre del cliente si todos pertenecen al mismo cliente.
- Si todos pertenecen a la misma operación, no repitas innecesariamente el número de operación en cada bloque.
- La respuesta debe sentirse escrita por una persona que ayuda al usuario, no por una tabla.

AHORA REDACTA LA RESPUESTA FINAL.
`.trim();
}

module.exports = {
    buildCertificadosPrompt,
};
