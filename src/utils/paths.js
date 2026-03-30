const path = require('path');
const fs = require('fs');

function getBaseDir() {
    return process.cwd();
}

function getConfigDir() {
    const baseDir = getBaseDir();
    const configDir = path.join(baseDir, 'config');
    if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
    }
    return configDir;
}

function getDataDir() {
    const baseDir = getBaseDir();
    const dataDir = path.join(baseDir, 'data');
    if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
    }
    return dataDir;
}

function getPluginConfigDir() {
    return getConfigDir();
}

function getPluginDataDir() {
    return getDataDir();
}

function getAuthCacheDir() {
    const baseDir = getBaseDir();
    const authDir = path.join(baseDir, 'auth_cache');
    if (!fs.existsSync(authDir)) {
        fs.mkdirSync(authDir, { recursive: true });
    }
    return authDir;
}

module.exports = {
    getBaseDir,
    getConfigDir,
    getDataDir,
    getPluginConfigDir,
    getPluginDataDir,
    getAuthCacheDir
};
