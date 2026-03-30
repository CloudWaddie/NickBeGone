const mc = require('minecraft-protocol');

const playerDefinitions = require('./definitions/player');
const miscDefinitions = require('./definitions/misc');
const chatDefinitions = require('./definitions/chat');
const entityDefinitions = require('./definitions/entity');

class PacketHandler {
    constructor() {
        this.definitions = new Map();
        this.definitions.set('client', new Map());
        this.definitions.set('server', new Map());
        
        this.loaded = false;
    }

    initialize() {
        if (this.loaded) return;
        
        const definitionModules = [
            playerDefinitions,
            miscDefinitions,
            chatDefinitions,
            entityDefinitions
        ];
        
        for (const definitions of definitionModules) {
            this.loadDefinitions(definitions);
        }
        
        this.loaded = true;
    }

    loadDefinitions(definitions) {
        for (const direction of ['client', 'server']) {
            if (!definitions[direction]) continue;
            
            for (const [packetName, definition] of Object.entries(definitions[direction])) {
                const packet = {
                    name: packetName,
                    updatesState: definition.updatesState || false,
                    eventMapping: definition.eventMapping || null
                };
                
                this.definitions.get(direction).set(packetName, packet);
            }
        }
    }

    processPacket(session, direction, data, meta) {
        if (!this.loaded) this.initialize();
        
        const definition = this.definitions.get(direction)?.get(meta.name);
        
        if (definition?.updatesState) {
            try {
                session.gameState.updateFromPacket(meta, data, direction === 'server');
            } catch (error) {
                console.error(`Error updating game state for ${direction} packet ${meta.name}:`, error.message);
            }
        }

        if (definition?.eventMapping && session.connected && session.proxy.currentPlayer === session) {
            // Handle chat commands synchronously to allow blocking
            if (definition.eventMapping.name === 'chat') {
                try {
                    return this.emitPacketEvent(session, definition.eventMapping, data);
                } catch (error) {
                    console.error(`Error emitting event ${definition.eventMapping.name} for packet ${meta.name}:`, error.message);
                }
            } else {
                setImmediate(() => {
                    try {
                        this.emitPacketEvent(session, definition.eventMapping, data);
                    } catch (error) {
                        console.error(`Error emitting event ${definition.eventMapping.name} for packet ${meta.name}:`, error.message);
                    }
                });
            }
        }
        
        return false;
    }

    forwardPacket(session, direction, packetName, data) {
        const target = direction === 'client' ? session.targetClient : session.client;
        
        if (target?.state === mc.states.PLAY) {
            try {
                target.write(packetName, data);
            } catch (error) {
                console.error(`Error forwarding ${direction} packet ${packetName}:`, error.message);
            }
        }
    }

    emitPacketEvent(session, eventMapping, data) {
        try {
            let eventData = null;
            
            if (eventMapping.extractor) {
                eventData = eventMapping.extractor(data, session);
                if (eventData === null) return false;
            } else {
                eventData = data;
            }

            if (eventMapping.name === 'chat' && session.proxy.currentPlayer) {
                const message = eventData.message;
                if (typeof message === 'string' && message.startsWith('/denicker')) {
                    return this.handleCommand(session, message);
                }
            }

            session.proxy.pluginAPI.emit(eventMapping.name, eventData);
            return false;
        } catch (error) {
            console.error(`Error emitting event ${eventMapping.name}:`, error.message);
            return false;
        }
    }

    handleCommand(session, message) {
        const parts = message.slice(1).trim().split(/\s+/);
        
        let commandName, args, handled = false;
        
        if (parts[0] === 'denicker' && parts.length > 1) {
            commandName = parts[1];
            args = parts.slice(2).join(' ');
            handled = session.proxy.pluginAPI.handleCommand(commandName, args);
            if (!handled) {
                session.proxy.sendMessage(session.client, `§cUnknown command: /denicker ${commandName}`);
            }
            return true;
        } else if (parts[0].startsWith('/')) {
            return false;
        } else {
            commandName = parts[0];
            args = parts.slice(1).join(' ');
            handled = session.proxy.pluginAPI.handleCommand(commandName, args);
            if (!handled) {
                return false;
            }
        }
        
        return handled;
    }
}

module.exports = PacketHandler;
