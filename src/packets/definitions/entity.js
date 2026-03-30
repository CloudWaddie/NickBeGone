module.exports = {
    client: {},
    server: {
        named_entity_spawn: {
            safe: true,
            updatesState: true,
            eventMapping: {
                name: 'named_entity_spawn',
                extractor: (data) => ({
                    entityId: data.entityId,
                    playerUUID: data.playerUUID,
                    name: data.name,
                    x: data.x,
                    y: data.y,
                    z: data.z,
                    yaw: data.yaw,
                    pitch: data.pitch
                })
            }
        },
        entity_destroy: {
            safe: true,
            updatesState: true,
            eventMapping: {
                name: 'entity_destroy',
                extractor: (data) => ({
                    entityIds: data.entityIds
                })
            }
        }
    }
};
