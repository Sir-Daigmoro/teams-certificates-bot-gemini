'use strict';

require('dotenv').config();

const env = process.env.NODE_ENV || 'desarrollo';
const readEnv = (...names) => {
  for (const name of names) {
    const value = process.env[name];
    if (value !== undefined && value !== '') {
      return value;
    }
  }

  return '';
};

module.exports = {
  env,
  port: Number(readEnv('PORT') || 8080),

  microsoft: {
    appId: readEnv('MICROSOFT_APP_ID', 'MicrosoftAppId'),
    appPassword: readEnv('MICROSOFT_APP_PASSWORD', 'MicrosoftAppPassword'),
    appType: readEnv('MICROSOFT_APP_TYPE', 'MicrosoftAppType') || 'SingleTenant',
    tenantId: readEnv('MICROSOFT_APP_TENANT_ID', 'MicrosoftAppTenantId'),
  },

  gemini: {
    apiKey: readEnv('GEMINI_API_KEY'),
    modelId: readEnv('GEMINI_MODEL_ID') || 'gemini-2.5-flash',
  },

  api: {
    baseUrl: readEnv('API_BASE_URL'),
    filesBaseUrl: readEnv('FILES_BASE_URL') || 'https://files.example.com',
    timeoutMs: Number(readEnv('API_TIMEOUT_MS') || 45000),
    tokenUrl: readEnv('AUTH_TOKEN_URL', 'API_TOKEN_URL'),
    clientId: readEnv('CLIENT_ID', 'API_CLIENT_ID'),
    clientSecret: readEnv('CLIENT_SECRET', 'API_CLIENT_SECRET'),
    certificatesScopeRead: readEnv('API_CERTIFICATES_SCOPE_READ', 'API_CERTIFICADOS_SCOPE_READ'),
    certificatesScopeWrite: readEnv('API_CERTIFICATES_SCOPE_WRITE', 'API_CERTIFICADOS_SCOPE_WRITE'),
    resultsLimit: 5,
  },
};
