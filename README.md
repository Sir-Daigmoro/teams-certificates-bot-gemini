# Teams Certificates Bot with Gemini

Version sanitizada de un chatbot empresarial para Microsoft Teams orientado a consultas de certificados. Esta edicion esta preparada para portfolio publico y conserva una arquitectura realista sin incluir credenciales, endpoints corporativos reales ni detalles internos propietarios.

## Portfolio Scope

Este repositorio demuestra:

- Integracion de Microsoft Bot Framework con Node.js.
- Orquestacion de intents y politicas estrictas de capacidad.
- Consumo de APIs externas autenticadas con OAuth client credentials.
- Generacion controlada de respuestas con Gemini.
- Fallback deterministico cuando la capa de IA no esta disponible.

No demuestra:

- Credenciales reales.
- Dominios corporativos reales.
- Estructuras internas de red o naming propietario.
- Payloads reales de clientes o entornos productivos.

## Architecture Overview

1. `POST /api/messages` recibe actividades de Bot Framework.
2. `src/bot/botLogic.js` coordina autenticacion, resolucion de intent y respuesta.
3. `src/core/intentResolver.js` detecta intents y extrae datos relevantes.
4. `src/core/dispatcher.js` enruta la consulta al dominio funcional.
5. `src/domains/certificados/` encapsula reglas, mapeo y acceso a la API externa.
6. `src/services/geminiService.js` redacta respuestas sobre datos validados.
7. `src/utils/certificateFormatter.js` entrega un fallback seguro y deterministico.

## Demo API Routes

Las rutas externas fueron anonimizadas para portfolio. El proyecto usa nombres demostrativos como:

- `GET /api/certificates/{id}`
- `GET /api/certificates/search`
- `PATCH /api/certificates/{id}`
- `POST /api/certificates/observations`

Estas rutas representan integraciones empresariales tipicas, pero no corresponden a endpoints corporativos reales.

## Tech Stack

- Node.js
- Restify
- Microsoft Bot Framework
- Axios
- Gemini API
- Docker

## Local Setup

```bash
npm install
copy .env.example .env
```

Luego completa `.env` con valores propios de desarrollo. Nunca subas ese archivo al repositorio.

## Environment Variables

Variables principales definidas en `.env.example`:

| Variable | Requerida | Descripcion |
| --- | --- | --- |
| `PORT` | No | Puerto HTTP local. |
| `MICROSOFT_APP_ID` | Si | App ID del bot registrado en Microsoft. |
| `MICROSOFT_APP_PASSWORD` | Si | Secret del bot. |
| `MICROSOFT_APP_TYPE` | No | Tipo de aplicacion del bot. Default: `SingleTenant`. |
| `MICROSOFT_APP_TENANT_ID` | Si | Tenant ID del bot. |
| `GEMINI_API_KEY` | Si | API key de Gemini. |
| `GEMINI_MODEL_ID` | No | Modelo a utilizar. |
| `API_BASE_URL` | Si | Base URL de la API externa demostrativa. |
| `AUTH_TOKEN_URL` | Si | Endpoint OAuth demostrativo. |
| `CLIENT_ID` | Si | Client ID de la integracion externa. |
| `CLIENT_SECRET` | Si | Client secret de la integracion externa. |
| `FILES_BASE_URL` | No | Base URL demostrativa para enlaces de archivos. |
| `API_TIMEOUT_MS` | No | Timeout HTTP en milisegundos. |
| `API_CERTIFICATES_SCOPE_READ` | No | Scope de lectura demostrativo. |
| `API_CERTIFICATES_SCOPE_WRITE` | No | Scope de escritura demostrativo. |

Compatibilidad legacy:

- `MicrosoftAppId`
- `MicrosoftAppPassword`
- `MicrosoftAppTenantId`
- `API_TOKEN_URL`
- `API_CLIENT_ID`
- `API_CLIENT_SECRET`
- `API_CERTIFICADOS_SCOPE_READ`
- `API_CERTIFICADOS_SCOPE_WRITE`

## Run

Desarrollo:

```bash
npm run dev
```

Produccion local:

```bash
npm start
```

## Project Structure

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

Archivos clave:

- `src/server/server.js`
- `src/config/env.js`
- `src/integrations/httpClient.js`
- `src/services/tokenService.js`
- `src/domains/certificados/certificadosService.js`

## Security & Sanitization Notes

Se aplicaron estas medidas para dejar el repositorio apto para portfolio:

- Se eliminaron credenciales reales, secretos, dominios internos y referencias corporativas reales.
- Las rutas de integracion se reemplazaron por endpoints genericos bajo `/api/certificates`.
- El logging evita imprimir URLs de autenticacion, tokens, headers sensibles, payloads completos y respuestas crudas de APIs externas.
- Los errores visibles para usuario y capas superiores usan mensajes amigables y seguros.
- `.env`, `.env.*`, certificados, service accounts, secretos y artefactos sensibles se excluyen desde `.gitignore` y `.dockerignore`.
- Los dominios y scopes incluidos son demostrativos y usan placeholders o nombres anonimizados.

## Security Disclaimer

Este repositorio no contiene:

- credenciales activas
- tenants reales
- endpoints corporativos reales
- datos reales de clientes
- configuraciones productivas exportables

Si alguna credencial real hubiese sido expuesta en alguna etapa previa del proyecto, debe considerarse comprometida y rotarse inmediatamente.
