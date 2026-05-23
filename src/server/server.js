// src/server/server.js
'use strict';

require('dotenv').config();
const restify = require('restify');
const {
  CloudAdapter,
  ConfigurationServiceClientCredentialFactory,
  createBotFrameworkAuthenticationFromConfiguration,
} = require('botbuilder');

const config = require('../config/env');
const { handleBotMessage } = require('../bot/botLogic');

// ================== LOG CONFIG ==================
console.log('================= [BOT][CONFIG] =================');
console.log('[BOT][CONFIG] NODE_ENV:', config.env);
console.log('[BOT][CONFIG] PORT:', config.port);
console.log('[BOT][CONFIG] MicrosoftAppId:', config.microsoft.appId || '(no definido)');
console.log('[BOT][CONFIG] MicrosoftAppPassword length:',
  config.microsoft.appPassword ? 
  config.microsoft.appPassword.length : 0);
console.log('[BOT][CONFIG] MicrosoftAppTenantId:',
  config.microsoft.tenantId && config.microsoft.tenantId.trim() !== ''
    ? config.microsoft.tenantId
    : '(VACÍO)'
);
console.log('[BOT][CONFIG] MICROSOFT_APP_TYPE:', config.microsoft.appType);
console.log('[BOT][CONFIG] GEMINI_MODEL_ID:', config.gemini.modelId);
console.log('=================================================');

// ================== BOT FRAMEWORK AUTH ==================
const credentialsFactory = new ConfigurationServiceClientCredentialFactory({
  MicrosoftAppId: config.microsoft.appId,
  MicrosoftAppPassword: config.microsoft.appPassword,
  MicrosoftAppType: config.microsoft.appType,
  MicrosoftAppTenantId: config.microsoft.tenantId,
});

const botFrameworkAuthentication = createBotFrameworkAuthenticationFromConfiguration(
  null,
  credentialsFactory
);

const adapter = new CloudAdapter(botFrameworkAuthentication);

// Manejo de errores globales del adapter
adapter.onTurnError = async (context, error) => {
  console.error('[BOT][ERROR] Error no manejado en el adapter:', error);
  try {
    await context.sendActivity('Lo siento, ocurrió un error en el bot.');
  
  } catch (err) {
    console.error('[BOT][ERROR] No se pudo enviar mensaje de error al usuario:', err);
  }
};

// ================== RESTIFY SERVER ==================
const server = restify.createServer();
server.use(restify.plugins.bodyParser());

const PORT = config.port;

server.listen(PORT, () => {
  console.log(`[BOT] Servidor escuchando en el puerto ${PORT}`);
});

// Endpoint para mensajes del bot
server.post('/api/messages', async (req, res) => {
  await adapter.process(req, res, async (context) => {
    
    if (context.activity.type === 'message') {
      const replyText = await handleBotMessage(context.activity);
      await context.sendActivity(replyText);
    
    } else if (context.activity.type === 'conversationUpdate') {
      const membersAdded = context.activity.membersAdded || [];
      
      for (const member of membersAdded) {
        
        if (member.id !== context.activity.recipient.id) {
          await context.sendActivity(
            'Hola, soy el bot corporativo conectado a Gemini 🤖. ' +
              'Escríbeme tus consultas y trataré de ayudarte.'
          );
        }
      }
    }
  });
});
