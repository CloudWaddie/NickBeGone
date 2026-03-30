const mc = require('minecraft-protocol');
const { PlayerSession } = require('./session');
const PluginAPI = require('./plugin-api');
const { Storage } = require('./storage');
const { getBaseDir } = require('./utils/paths');

const MINECRAFT_VERSION = '1.8.9';
const PROXY_PORT = 25565;
const PROXY_PREFIX = '§6Nick§bBe§cGone§r';

class MinecraftProxy {
    constructor() {
        this.PROXY_PREFIX = PROXY_PREFIX;
        this.storage = new Storage();
        this.config = this.storage.loadConfig();
        this.pluginAPI = new PluginAPI(this);

        this.server = null;
        this.currentPlayer = null;
        this.packetHandler = null;
        
        this.initializeProxy();
    }

    getBaseDir() {
        return getBaseDir();
    }

    initializeProxy() {
        this.createServer();
        console.log(`NickBeGone proxy ready!`);
        console.log(`Connect with Minecraft 1.8.9 to localhost:${this.config.proxyPort || PROXY_PORT}`);
        console.log(`Target server: ${this.getTargetDisplay()}`);
    }
    
    createServer() {
        this.server = mc.createServer({
            'online-mode': true,
            version: MINECRAFT_VERSION,
            port: this.config.proxyPort || PROXY_PORT,
            keepAlive: false,
            motd: this.generateMOTD(),
            maxPlayers: 1,
            beforeLogin: (client) => {
                if (client.protocolVersion !== 47) {
                    client.end(`§cPlease connect using ${MINECRAFT_VERSION}`);
                }
            }
        });
        
        this.server.on('login', (client) => this.handleLogin(client));
    }
    
    handleLogin(client) {
        if (this.currentPlayer) {
            client.end('§cProxy is already in use.');
            return;
        }
        
        client.on('end', () => {
            console.log(`${client.username} disconnected`);
            if (this.currentPlayer) {
                this.currentPlayer.disconnect('Client disconnected from proxy.');
                this.currentPlayer = null;
            }
        });
        
        client.on('error', (err) => {
            console.log(`Client ${client.username} error: ${err.message}`);
            if (this.currentPlayer) {
                this.currentPlayer.disconnect(`Client error: ${err.message}`);
                this.currentPlayer = null;
            }
        });
        
        this.currentPlayer = new PlayerSession(this, client);
    }

    generateMOTD() {
        const pluginCount = this.pluginAPI.getLoadedPlugins().length;
        const pluginText = pluginCount > 0 ? `${pluginCount} Plugin${pluginCount > 1 ? 's' : ''}` : 'No Plugins';
        return `${PROXY_PREFIX} §5Denicker Proxy§r §8| ${pluginText}\n§7Target: §e${this.getTargetDisplay()}`;
    }

    getTargetDisplay() {
        const port = this.config.targetPort || 25565;
        return port === 25565 ? this.config.targetHost : `${this.config.targetHost}:${port}`;
    }
    
    sendMessage(client, message) {
        if (!client || client.state !== mc.states.PLAY) return;

        try {
            const trimmed = typeof message === 'string' ? message.trim() : '';
            const isJsonComponent = trimmed.startsWith('{') && trimmed.endsWith('}');
            const finalMessage = isJsonComponent ? trimmed : JSON.stringify({ text: message });

            client.write('chat', {
                message: finalMessage,
                position: 0,
                sender: '0'
            });
        } catch (error) {
            console.error('Failed to send message:', error.message);
        }
    }

    clearSession() {
        this.currentPlayer = null;
    }
}

const proxy = new MinecraftProxy();
