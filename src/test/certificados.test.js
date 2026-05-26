'use strict';

const axios = require('axios');
const qs = require('querystring');
const env = require('../config/env');
const { resolveIntent } = require('../core/intentResolver');
const { dispatchByIntent } = require('../core/dispatcher');

/**
 * Script manual de pruebas en modo solo lectura.
 *
 * IMPORTANTE:
 * - usar un entorno de pruebas o sandbox autorizado
 * - no probar escritura
 * - no imprimir tokens ni secretos en consola
 */
const TEST_DATA = {
    OPERACION_EXISTENTE: '100001',
    OPERACION_INEXISTENTE: '999999999',
    OPERACION_MULTIPLE: 'REEMPLAZAR_POR_OPERACION_DE_EJEMPLO',
    CERTIFICADO_ID_EXISTENTE: '12345',
    CLIENTE_CODIGO_EXISTENTE: 'CLIENTE-DEMO-001',
    FECHA_DESDE: '2026-01-01',
    FECHA_HASTA: '2026-12-31',
};

async function probarTokenAislado() {
    console.log('\n==========================================');
    console.log('PRUEBA AISLADA DE TOKEN');
    console.log('==========================================');

    const response = await axios.post(
        env.api.tokenUrl,
        qs.stringify({
            grant_type: 'client_credentials',
            client_id: env.api.clientId,
            client_secret: env.api.clientSecret,
            scope: env.api.certificatesScopeRead,
        }),
        {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Accept: 'application/json',
            },
            timeout: env.api.timeoutMs,
        }
    );

    console.log('[TOKEN AISLADO][OK]');
    console.log(
        JSON.stringify(
            {
                token_type: response.data.token_type,
                expires_in: response.data.expires_in,
                scope: response.data.scope,
            },
            null,
            2
        )
    );
}

async function probarMensaje(mensaje) {
    console.log('\n--------------------------------------------------');
    console.log('[MENSAJE USUARIO]');
    console.log(mensaje);

    const { intent, extractedData } = await resolveIntent(mensaje);

    console.log('\n[INTENT DETECTADO]');
    console.log(intent);

    console.log('\n[DATOS EXTRAIDOS]');
    console.log(JSON.stringify(extractedData, null, 2));

    const respuesta = await dispatchByIntent({
        intent,
        userText: mensaje,
        extractedData,
        userContext: {
            userId: 'test-user-local',
            area: 'portfolio-demo',
        },
    });

    console.log('\n[RESPUESTA BOT]');
    console.log(respuesta);
}

function buildTestMessages() {
    const mensajes = [
        `Necesito el estado de la operacion ${TEST_DATA.OPERACION_EXISTENTE}`,
        `Necesito el estado del despacho I-${TEST_DATA.OPERACION_EXISTENTE}`,
        `Necesito el estado del despacho i-${TEST_DATA.OPERACION_EXISTENTE}`,
        `Necesito el estado de la operacion ${TEST_DATA.OPERACION_INEXISTENTE}`,
        `Consulta certificado ${TEST_DATA.CERTIFICADO_ID_EXISTENTE}`,
        `buscar certificados cliente ${TEST_DATA.CLIENTE_CODIGO_EXISTENTE} desde ${TEST_DATA.FECHA_DESDE} hasta ${TEST_DATA.FECHA_HASTA}`,
        'actualiza certificado 1',
        'crear observacion para certificado 1',
    ];

    if (
        TEST_DATA.OPERACION_MULTIPLE &&
        TEST_DATA.OPERACION_MULTIPLE !== 'REEMPLAZAR_POR_OPERACION_DE_EJEMPLO'
    ) {
        mensajes.push(
            `Necesito el estado de la operacion ${TEST_DATA.OPERACION_MULTIPLE}`
        );
    } else {
        console.log('\n[INFO]');
        console.log(
            'La prueba de operacion con multiples certificados fue omitida porque TEST_DATA.OPERACION_MULTIPLE aun no tiene un valor de ejemplo.'
        );
    }

    return mensajes;
}

async function main() {
    try {
        console.log('==========================================');
        console.log('PRUEBA CONVERSACIONAL DE CERTIFICADOS');
        console.log('==========================================');

        await probarTokenAislado();

        const mensajes = buildTestMessages();

        for (const mensaje of mensajes) {
            await probarMensaje(mensaje);
        }

        console.log('\n==========================================');
        console.log('FIN DE PRUEBA CONVERSACIONAL');
        console.log('==========================================');
    } catch (error) {
        console.error('\n[TEST][ERROR]');
        console.error('Mensaje:', error?.message || error);
        console.error('Status:', error?.status || error?.response?.status || null);
        console.error('Code:', error?.code || null);
        console.error('Request Context:', error?.requestContext || null);
    }
}

main();
