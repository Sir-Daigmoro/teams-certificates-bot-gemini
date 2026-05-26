'use strict';

const logger = require('../utils/logger');

function getUserContextFromActivity(activity = {}) {
    const from = activity.from || {};
    const conversation = activity.conversation || {};
    const channelData = activity.channelData || {};

    const userContext = {
        userId: from.id || '',
        userName: from.name || '',
        conversationId: conversation.id || '',
        channelId: activity.channelId || '',
        tenantId: channelData?.tenant?.id || '',
    };

    logger.logService('AUTH', 'User context extracted.', {
        channelId: userContext.channelId || 'unknown',
        userId: logger.maskIdentifier(userContext.userId),
    });

    return userContext;
}

async function hasBotAccess(userContext = {}) {
    logger.logService('AUTH', 'Evaluating general bot access.', {
        userId: logger.maskIdentifier(userContext.userId),
    });

    return true;
}

module.exports = {
    getUserContextFromActivity,
    hasBotAccess,
};
