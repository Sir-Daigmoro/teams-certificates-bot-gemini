'use strict';

const logger = require('../utils/logger');

async function resolveUserArea(userContext = {}) {
    logger.logService('AREA_RESOLVER', 'Resolving portfolio access area.', {
        userId: logger.maskIdentifier(userContext.userId),
    });

    return 'shared-services';
}

module.exports = {
    resolveUserArea,
};
