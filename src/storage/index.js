const fs = require('fs');
const path = require('path');
const { getConfigDir, getDataDir, getAuthCacheDir } = require('../utils/paths');

class Storage {
    constructor() {
        this.configDir = getConfigDir();
        this.dataDir = getDataDir();
    }

    loadConfig() {
        const configPath = path.join(this.configDir, 'nickbegone-config.json');
        
        const defaultConfig = {
            targetHost: 'mc.hypixel.net',
            targetPort: 25565,
            proxyPort: 25565,
            proxyHost: '127.0.0.1',
            servers: {}
        };

        let config = defaultConfig;
        
        if (fs.existsSync(configPath)) {
            try {
                const saved = JSON.parse(fs.readFileSync(configPath, 'utf8'));
                config = { ...defaultConfig, ...saved };
            } catch (e) {
                console.error('Failed to load config:', e.message);
            }
        }

        try {
            fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
        } catch (e) {
            console.error('Failed to save config:', e.message);
        }

        return config;
    }

    saveConfig(config) {
        const configPath = path.join(this.configDir, 'nickbegone-config.json');
        try {
            fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
            return true;
        } catch (e) {
            console.error('Failed to save config:', e.message);
            return false;
        }
    }

    getAuthCacheDir() {
        return getAuthCacheDir();
    }
}

module.exports = { Storage };
