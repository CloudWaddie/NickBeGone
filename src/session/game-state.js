const PlayerHandler = require('./handlers/player');
const MiscHandler = require('./handlers/misc');
const EntityHandler = require('./handlers/entity');

class GameState {
    constructor() {
        this.reset();

        this.playerHandler = new PlayerHandler(this);
        this.miscHandler = new MiscHandler(this);
        this.entityHandler = new EntityHandler(this);
    }

    reset() {
        this.loginPacket = null;
        this.playerInfo = new Map();
        this.teams = new Map();
        this.entities = new Map();
        this.entityIdToUuid = new Map();
        this.uuidToEntityId = new Map();
        this.scoreboards = new Map();
        this.position = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
        this.lastPosition = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
        this.health = 20;
        this.inventory = { slots: new Array(45).fill({"blockId":-1}), cursorItem: {"blockId":-1}, heldItemSlot: 0 };
    }

    updateFromPacket(meta, data, fromServer) {
        if (!fromServer) {
            this._handleClientPacket(meta, data);
            return;
        }
        
        this._handleServerPacket(meta, data);
    }

    _handleClientPacket(meta, data) {}

    _handleServerPacket(meta, data) {
        switch (meta.name) {
            case 'login':
                this.playerHandler.handleLogin(data);
                break;
            case 'respawn':
                this.playerHandler.handleRespawn(data);
                break;
            case 'player_info':
                this.playerHandler.handlePlayerInfo(data);
                break;
            case 'scoreboard_team':
                this.miscHandler.handleTeam(data);
                break;
            case 'named_entity_spawn':
                this.entityHandler.handleNamedEntitySpawn(data);
                break;
            case 'entity_destroy':
                this.entityHandler.handleEntityDestroy(data);
                break;
        }
    }

    getPlayerTeam(playerName) {
        for (const [teamName, team] of this.teams) {
            if (team.players.has(playerName)) {
                return { name: teamName, ...team };
            }
        }
        return null;
    }

    getPlayerInfo(uuid) {
        return this.playerInfo.get(uuid);
    }

    getPlayerByName(name) {
        for (const [uuid, info] of this.playerInfo) {
            if (info.name === name) {
                return { uuid, name: info.name, displayName: info.displayName };
            }
        }
        for (const [entityId, entity] of this.entities) {
            if (entity.type === 'player' && entity.name === name) {
                return { uuid: entity.uuid, name: entity.name, displayName: entity.name };
            }
        }
        return null;
    }
}

module.exports = GameState;
