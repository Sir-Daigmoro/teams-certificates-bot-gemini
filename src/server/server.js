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
const logger = require('../utils/logger');
const { handleBotMessage } = require('../bot/botLogic');

logger.logService('SERVER', 'Runtime configuration loaded.', {
  environment: config.env,
  port: config.port,
  microsoftAppConfigured: Boolean(config.microsoft.appId && config.microsoft.appPassword),
  tenantConfigured: Boolean(config.microsoft.tenantId),
  aiModelConfigured: Boolean(config.gemini.modelId),
});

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

adapter.onTurnError = async (context, error) => {
  logger.logServiceError({
    service: 'SERVER',
    message: 'Unhandled adapter error.',
    error,
  });

  try {
    await context.sendActivity('Lo siento, ocurrio un error procesando tu solicitud.');
  } catch (sendError) {
    logger.logServiceError({
      service: 'SERVER',
      message: 'Failed to send safe error message to the user.',
      error: sendError,
    });
  }
};

const server = restify.createServer();
server.use(restify.plugins.bodyParser());

const PORT = config.port;

server.listen(PORT, () => {
  logger.logService('SERVER', 'Bot server listening for requests.', { port: PORT });
});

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
            'Hola, soy un bot de demostracion conectado a Gemini. Escribeme una consulta y tratare de ayudarte.'
          );
        }
      }
    }
  });
});
