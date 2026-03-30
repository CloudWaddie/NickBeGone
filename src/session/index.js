const mc = require('minecraft-protocol');
const path = require('path');
const GameState = require('./game-state');
const PacketHandler = require('../packets/packet-handler');

class PlayerSession {
    constructor(proxy, client) {
        this.proxy = proxy;
        this.client = client;
        this.targetClient = null;
        
        if (!proxy.packetHandler) {
            proxy.packetHandler = new PacketHandler();
            proxy.packetHandler.initialize();
        }
        
        this.packetHandler = proxy.packetHandler;
        this.username = client.username;
        this.uuid = client.uuid;
        this.gameState = new GameState();
        this.connected = false;
        this.forceReauth = proxy.currentPlayer?.forceReauth || false;

        this.connect();
    }

    connect() {
        console.log(`Connecting ${this.username} to ${this.proxy.config.targetHost}...`);

        const authOptions = {
            host: this.proxy.config.targetHost,
            port: this.proxy.config.targetPort || 25565,
            username: this.username,
            version: '1.8.9',
            auth: 'microsoft',
            hideErrors: false,
            profilesFolder: path.join(this.proxy.getBaseDir(), 'auth_cache', this.username),
            forceRefresh: this.forceReauth || false
        };

        this.targetClient = mc.createClient(authOptions);

        this.targetClient.on('login', (packet) => this.handleLogin(packet));
        this.targetClient.on('error', (err) => this.handleError(err));
        this.targetClient.on('end', () => this.handleDisconnect());
    }

    handleLogin(packet) {
        if (this.forceReauth) {
            this.disconnect('§aRe-authentication successful! Please reconnect to the server.');
            this.forceReauth = false;
            this.proxy.currentPlayer.forceReauth = false;
            return;
        }
        
        if (!this.connected) {
            console.log(`${this.username} successfully connected to ${this.proxy.config.targetHost}`);
        }
        
        this.connected = true;
        this.gameState.reset();
        this.gameState.loginPacket = packet;
        
        this.client.write('login', packet);
        this.proxy.pluginAPI.emit('player_join', { 
            player: this._createCurrentPlayerObject()
        });
        
        this.setupPacketForwarding();
    }

    handleError(err) {
        console.error(`Connection error for ${this.username}:`, err.message);
    }

    handleDisconnect() {
        if (!this.connected) {
            this.cleanup();
            return;
        }

        if (this.client.state === mc.states.PLAY) {
            this.client.end('Server disconnected');
        }
        this.cleanup();
    }

    setupPacketForwarding() {
        this.client.removeAllListeners('packet');
        this.targetClient.removeAllListeners('packet');

        this.client.on('packet', (data, meta) => {
            const shouldBlock = this.packetHandler.processPacket(this, 'client', data, meta);
            if (!shouldBlock) {
                this.packetHandler.forwardPacket(this, 'client', meta.name, data);
            }
        });

        this.targetClient.on('packet', (data, meta) => {
            const shouldBlock = this.packetHandler.processPacket(this, 'server', data, meta);
            if (!shouldBlock) {
                this.packetHandler.forwardPacket(this, 'server', meta.name, data);
            }
        });
    }
    
    _createCurrentPlayerObject() {
        return {
            uuid: this.uuid,
            name: this.username,
            displayName: this.username,
            isCurrentPlayer: true
        };
    }

    disconnect(reason = 'Disconnected') {
        this.cleanup();
        
        if (this.client && this.client.state === mc.states.PLAY) {
            this.client.end(reason);
        }
        if (this.targetClient && this.targetClient.state !== mc.states.DISCONNECTED) {
            this.targetClient.end();
        }
    }

    cleanup() {
        if (this.connected) {
            this.proxy.pluginAPI.emit('player_leave', { 
                player: this._createCurrentPlayerObject()
            });
        }
        
        this.connected = false;
        this.proxy.clearSession();
    }
}

module.exports = { PlayerSession };
