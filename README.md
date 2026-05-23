# Teams Certificates Bot with Gemini

Version sanitizada de un bot conversacional orientado a consultas de certificados, preparada para publicarse como repositorio publico de portafolio. Este repositorio no incluye credenciales, endpoints privados ni documentacion interna.

## Descripcion del Proyecto

El proyecto implementa un bot para Microsoft Teams usando Bot Framework, Node.js y Gemini. El flujo actual esta enfocado en consultas de solo lectura sobre certificados y aplica una politica estricta para evitar respuestas fuera del alcance funcional definido.

## Arquitectura General

1. `POST /api/messages` recibe actividades de Bot Framework.
2. `src/bot/botLogic.js` coordina autenticacion, resolucion de intencion y respuesta.
3. `src/core/intentResolver.js` detecta intenciones y extrae datos.
4. `src/core/dispatcher.js` enruta al dominio correspondiente.
5. `src/domains/certificados/` implementa reglas, mapeo y consumo de API.
6. `src/services/geminiService.js` redacta respuestas sobre datos previamente validados.
7. `src/utils/certificateFormatter.js` entrega un fallback deterministico si Gemini no responde.

## Stack Tecnologico

- Node.js
- Restify
- Microsoft Bot Framework
- Axios
- Gemini API
- Docker

## Instalacion Local

```bash
npm install
copy .env.example .env
```

Completa `.env` con tus propios valores antes de ejecutar el proyecto.

## Variables de Entorno

Variables principales incluidas en `.env.example`:

| Variable | Requerida | Descripcion |
| --- | --- | --- |
| `PORT` | No | Puerto HTTP local. |
| `MICROSOFT_APP_ID` | Si | App ID del bot registrado en Microsoft. |
| `MICROSOFT_APP_PASSWORD` | Si | Secret del bot. |
| `MICROSOFT_APP_TYPE` | No | Tipo de aplicacion del bot. Default: `SingleTenant`. |
| `MICROSOFT_APP_TENANT_ID` | Si | Tenant ID del bot. |
| `GEMINI_API_KEY` | Si | API key de Gemini. |
| `GEMINI_MODEL_ID` | No | Modelo a utilizar. |
| `API_BASE_URL` | Si | Base URL de la API externa de certificados. |
| `AUTH_TOKEN_URL` | Si | Endpoint OAuth para obtener tokens. |
| `CLIENT_ID` | Si | Client ID de la integracion externa. |
| `CLIENT_SECRET` | Si | Client secret de la integracion externa. |
| `FILES_BASE_URL` | No | Base URL para enlaces de apertura y descarga de archivos. |
| `API_TIMEOUT_MS` | No | Timeout HTTP en milisegundos. |
| `API_CERTIFICADOS_SCOPE_READ` | No | Scope de lectura para certificados. |
| `API_CERTIFICADOS_SCOPE_WRITE` | No | Scope de escritura reservado para futuras extensiones. |

El cargador de configuracion tambien acepta nombres legacy como `MicrosoftAppId`, `API_TOKEN_URL` y `API_CLIENT_ID` para compatibilidad local.

## Ejecucion

Desarrollo:

```bash
npm run dev
```

Produccion local:

```bash
npm start
```

## Estructura del Proyecto

```text
src/
|-- bot/
|-- config/
|-- core/
|-- domains/
|   `-- certificados/
|-- integrations/
|-- server/
|-- services/
|-- test/
`-- utils/
```

Archivos relevantes:

- `src/server/server.js`
- `src/config/env.js`
- `src/domains/certificados/certificadosService.js`
- `src/services/tokenService.js`

## Seguridad

- `.env`, secretos, logs, certificados y artefactos de build estan ignorados en `.gitignore`.
- Este repositorio no contiene credenciales activas, endpoints corporativos ni valores de produccion.
- Los ejemplos usan placeholders de `example.com` e identificadores ficticios.
- Cualquier configuracion real debe inyectarse localmente o desde un gestor de secretos.

## Nota de Seguridad y Portafolio

Este repositorio es una version sanitizada para demostracion publica. Se conservaron la estructura tecnica y los flujos principales, pero se eliminaron o reemplazaron referencias sensibles, operativas y propietarias.
