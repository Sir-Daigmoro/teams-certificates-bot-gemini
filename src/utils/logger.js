// src/utils/logger.js
function log(...args) {
    console.log('[BOT]', ...args);
}

function error(...args) {
    console.error('[BOT][ERROR]', ...args);
}

module.exports = { log, error };
