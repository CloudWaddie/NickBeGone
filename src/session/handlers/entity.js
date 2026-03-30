class EntityHandler {
    constructor(gameState) {
        this.gameState = gameState;
    }

    handleNamedEntitySpawn(data) {
        this.gameState.entities.set(data.entityId, {
            entityId: data.entityId,
            type: 'player',
            name: data.name,
            uuid: data.playerUUID
        });
        this.gameState.entityIdToUuid.set(data.entityId, data.playerUUID);
        this.gameState.uuidToEntityId.set(data.playerUUID, data.entityId);
    }

    handleEntityDestroy(data) {
        if (data.entityIds) {
            for (const entityId of data.entityIds) {
                const uuid = this.gameState.entityIdToUuid.get(entityId);
                this.gameState.entities.delete(entityId);
                if (uuid) {
                    this.gameState.entityIdToUuid.delete(entityId);
                    this.gameState.uuidToEntityId.delete(uuid);
                }
            }
        }
    }
}

module.exports = EntityHandler;
