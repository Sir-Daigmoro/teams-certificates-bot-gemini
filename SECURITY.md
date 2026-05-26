# Security Policy

## Purpose

Este repositorio es una version sanitizada para portfolio publico. Su objetivo es mostrar arquitectura, patrones de integracion y manejo de IA sin exponer informacion sensible ni dependencias internas de un entorno corporativo real.

## Good Practices Applied

- Variables sensibles extraidas a entorno.
- `.env`, `.env.*`, certificados y credenciales excluidos del control de versiones.
- Endpoints externos anonimizados con rutas demostrativas.
- Logging reducido a mensajes genericos, status codes y request or correlation IDs no sensibles.
- Errores amigables sin stack traces, tokens, headers o payloads completos.
- Documentacion actualizada para dejar explicita la sanitizacion del proyecto.

## Never Commit

No debes subir nunca al repositorio:

- archivos `.env` reales
- API keys
- access tokens o refresh tokens
- client IDs o client secrets reales
- tenant IDs reales
- certificados, llaves privadas o keystores
- service accounts o credenciales cloud
- dumps, logs o respuestas de APIs con datos reales
- configuraciones privadas de CI o despliegue

## Local Environment Setup

1. Copia `.env.example` a `.env`.
2. Completa cada variable con valores locales o de sandbox.
3. Usa gestores de secretos o variables de entorno del sistema para entornos compartidos.
4. No reutilices credenciales productivas en demos ni portfolios.

## If a Secret Was Ever Exposed

Si una credencial real fue subida o compartida por error:

1. Revocala o rotala de inmediato.
2. Sustituye su uso por un valor nuevo.
3. Elimina el secreto del repositorio y de su historial si corresponde.
4. Revisa integraciones relacionadas por actividad sospechosa.
5. Actualiza la documentacion y los controles preventivos para evitar recurrencia.

## Reporting Guidance

Si detectas una exposicion sensible en este proyecto, tratala como incidente de seguridad y no la vuelvas a compartir en issues publicos. Corrigela localmente, rota credenciales afectadas y vuelve a publicar solo una version sanitizada.
