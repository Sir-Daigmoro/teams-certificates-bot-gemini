// Resuelve a qué área pertenece el usuario según su rol y permisos.
// Utilizado para determinar qué dominios están disponibles para el usuario.

'use strict';

const logger = require('../utils/logger');

/**
 * Resuelve el área del usuario.
 *
 * Por ahora se deja como implementación base/stub.
 * Más adelante aquí podrías:
 * - consultar una API corporativa
 * - leer grupos de Azure AD / Teams
 * - consultar una tabla interna de usuarios-área
 *
 * @param {object} userContext
 * @returns {Promise<string>}
 */
async function resolveUserArea(userContext = {}) {
    logger.log(
        `[AREA][RESOLVER] Resolviendo área para userId: ${userContext.userId || '(vacío)'}`
    );

  // Implementación temporal:
  // se asume un área corporativa genérica mientras se define
  // la lógica real de autorización por departamento.
    return 'transversales';
}

module.exports = {
     resolveUserArea,
};