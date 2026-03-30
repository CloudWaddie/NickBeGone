const fs = require('fs');
const path = require('path');
const Core = require('./core');
const Events = require('./events');
const { getBaseDir, getPluginConfigDir } = require('../utils/paths');

class PluginRegistry {
    constructor(pluginApi) {
        this.pluginApi = pluginApi;
        this.commands = new Map();
    }

    command(name) {
        return new CommandBuilder(name, this);
    }

    getCommand(name) {
        return this.commands.get(name);
    }

    allCommands() {
        return Array.from(this.commands.values());
    }
}

class CommandBuilder {
    constructor(name, registry) {
        this.name = name;
        this.registry = registry;
        this._description = '';
        this._argumentName = null;
        this._argumentOptional = false;
        this._handler = null;
    }

    description(text) {
        this._description = text;
        return this;
    }

    getDescription() {
        return this._description;
    }

    argument(name, options = {}) {
        this._argumentName = name;
        this._argumentOptional = options.optional || false;
        return this;
    }

    handler(fn) {
        this._handler = fn;
        this.registry.commands.set(this.name, this);
        return this;
    }
}

class PluginAPI {
    constructor(proxy) {
        this.proxy = proxy;
        this.events = new Events(proxy);
        this.plugins = new Map();
        this.commandHandlers = new Map();
        
        this.loadPlugins();
    }

    getPrefix() {
        return '§6Nick§bBe§cGone§r';
    }

    emit(event, data) {
        this.events.emit(event, data);
    }

    getPlayerTeam(playerName) {
        if (!this.proxy.currentPlayer) return null;
        return this.proxy.currentPlayer.gameState.getPlayerTeam(playerName);
    }

    getPlayerInfo(uuid) {
        if (!this.proxy.currentPlayer) return null;
        return this.proxy.currentPlayer.gameState.getPlayerInfo(uuid);
    }

    getCurrentPlayer() {
        if (!this.proxy.currentPlayer) return null;
        return {
            uuid: this.proxy.currentPlayer.uuid,
            name: this.proxy.currentPlayer.username,
            displayName: this.proxy.currentPlayer.username
        };
    }

    getPlayerByName(name) {
        if (!this.proxy.currentPlayer) return null;
        const gameState = this.proxy.currentPlayer.gameState;
        
        for (const [uuid, info] of gameState.playerInfo) {
            if (info.name === name) {
                return { uuid, name: info.name, displayName: info.displayName };
            }
        }
        for (const [entityId, entity] of gameState.entities) {
            if (entity.type === 'player' && entity.name === name) {
                return { uuid: entity.uuid, name: entity.name, displayName: entity.name };
            }
        }
        return null;
    }

    clearAllDisplayNames() {}

    prependDisplayNameSuffix(uuid, suffix) {}

    clearDisplayNameSuffix(uuid) {}

    chat(message) {
        if (!this.proxy.currentPlayer) return;
        this.proxy.sendMessage(this.proxy.currentPlayer.client, message);
    }

    sendChatToServer(message) {
        if (!this.proxy.currentPlayer || !this.proxy.currentPlayer.targetClient) return;
        if (this.proxy.currentPlayer.targetClient.state === mc.states.PLAY) {
            this.proxy.currentPlayer.targetClient.write('chat', { message });
        }
    }

    sound(soundName) {}

    commands(callback) {
        const registry = new PluginRegistry(this);
        callback(registry);
        
        const cmds = registry.allCommands();
        for (const cmd of cmds) {
            this.commandHandlers.set(cmd.name, cmd);
        }
    }

    handleCommand(commandName, args, ctx) {
        const cmd = this.commandHandlers.get(commandName);
        if (!cmd || !cmd._handler) return false;
        
        const parsedArgs = this._parseCommandArgs(args, cmd);
        
        const context = {
            args: parsedArgs,
            createChat: () => new ChatBuilder(this),
            send: (msg) => this.chat(msg),
            sendSuccess: (msg) => this.chat(`§a${msg}`),
            sendError: (msg) => this.chat(`§c${msg}`),
            THEME: {
                primary: '§6',
                secondary: '§e',
                success: '§a',
                error: '§c',
                muted: '§7',
                accent: '§b',
                text: '§f',
                info: '§9'
            }
        };
        
        cmd._handler(context);
        return true;
    }

    _parseCommandArgs(argsString, cmd) {
        const args = {};
        
        const trimmed = argsString ? argsString.trim() : '';
        
        if (cmd._argumentName) {
            const argKey = cmd._argumentName.replace(/<|>/g, '').trim();
            args[argKey] = trimmed || (cmd._argumentOptional ? undefined : '');
        }
        
        return args;
    }

    loadPlugins() {
        const baseDir = getBaseDir();
        const pluginsDir = path.join(baseDir, 'plugins');
        
        if (!fs.existsSync(pluginsDir)) {
            fs.mkdirSync(pluginsDir, { recursive: true });
            return;
        }

        const files = fs.readdirSync(pluginsDir).filter(f => f.endsWith('.js'));
        
        for (const file of files) {
            try {
                const pluginPath = path.join(pluginsDir, file);
                const pluginModule = require(pluginPath);
                
                const tempCore = { 
                    metadata: {},
                    config: { get: () => ({}), set: () => true },
                    log: () => {},
                    debugLog: () => {},
                    initializeConfig: () => {}
                };
                const tempApi = this._createWrappedApi(tempCore);
                tempApi.metadata = (meta) => {
                    tempCore.metadata = meta;
                    return tempApi;
                };
                
                const metadata = pluginModule(tempApi) || tempCore.metadata;
                
                const api = new Core(this.proxy, metadata);
                api.configSchema = tempCore.configSchema || metadata.configSchema || [];
                
                const wrappedApi = this._createWrappedApi(api);
                wrappedApi.metadata = (meta) => {
                    api.metadata = meta;
                    return wrappedApi;
                };
                Object.defineProperty(wrappedApi, 'metadata', {
                    get: () => api.metadata
                });
                
                this.plugins.set(metadata.name || file, {
                    metadata,
                    api: wrappedApi,
                    core: api,
                    enabled: true
                });
                
                console.log(`Loaded plugin: ${metadata.displayName || metadata.name || file}`);
            } catch (error) {
                console.error(`Failed to load plugin ${file}:`, error.message);
                console.error(error.stack);
            }
        }
    }

    _createWrappedApi(core) {
        const wrapped = {
            config: core.config,
            log: core.log.bind(core),
            debugLog: core.debugLog.bind(core),
            initializeConfig: core.initializeConfig.bind(core),
            configSchema: core.initializeConfig.bind(core),
            on: this.events.on.bind(this.events),
            off: this.events.off.bind(this.events),
            emit: this.events.emit.bind(this.events),
            getPrefix: () => this.getPrefix(),
            getPlayerTeam: (name) => this.getPlayerTeam(name),
            getPlayerInfo: (uuid) => this.getPlayerInfo(uuid),
            getCurrentPlayer: () => this.getCurrentPlayer(),
            getPlayerByName: (name) => this.getPlayerByName(name),
            clearAllDisplayNames: () => this.clearAllDisplayNames(),
            prependDisplayNameSuffix: (uuid, suffix) => this.prependDisplayNameSuffix(uuid, suffix),
            clearDisplayNameSuffix: (uuid) => this.clearDisplayNameSuffix(uuid),
            chat: (msg) => this.chat(msg),
            sendChatToServer: (msg) => this.sendChatToServer(msg),
            sound: (name) => this.sound(name),
            commands: (cb) => this.commands(cb)
        };
        
        return wrapped;
    }

    getLoadedPlugins() {
        return Array.from(this.plugins.values()).map(p => ({
            name: p.metadata.name,
            displayName: p.metadata.displayName,
            version: p.metadata.version,
            enabled: p.enabled
        }));
    }
}

class ChatBuilder {
    constructor(pluginApi) {
        this.pluginApi = pluginApi;
        this.parts = [];
    }

    text(text) {
        this.parts.push({ text });
        return this;
    }

    newline() {
        this.parts.push({ text: '\n' });
        return this;
    }

    send() {
        const message = this.parts.map(p => p.text).join('');
        this.pluginApi.chat(message);
    }
}

const mc = require('minecraft-protocol');

module.exports = PluginAPI;
