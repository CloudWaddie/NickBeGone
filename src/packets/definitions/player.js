module.exports = {
    client: {},
    server: {
        player_info: {
            safe: true,
            updatesState: true,
            eventMapping: {
                name: 'player_info',
                extractor: (data, session) => {
                    const updates = [];
                    
                    for (const player of data.data) {
                        let update = {
                            uuid: player.UUID,
                            action: data.action
                        };
                        
                        switch(data.action) {
                            case 0:
                                update = {
                                    ...update,
                                    name: player.name,
                                    properties: player.properties,
                                    gamemode: player.gamemode,
                                    ping: player.ping
                                };
                                break;
                            case 1:
                                update.gamemode = player.gamemode;
                                break;
                            case 2:
                                update.ping = player.ping;
                                break;
                            case 3:
                                update.displayName = player.displayName;
                                break;
                            case 4:
                                break;
                        }
                        
                        updates.push(update);
                    }
                    
                    return { action: data.action, players: updates };
                }
            }
        },
        respawn: {
            safe: false,
            updatesState: true,
            eventMapping: {
                name: 'respawn',
                extractor: (data, session) => ({
                    player: session._createCurrentPlayerObject(),
                    dimension: data.dimension,
                    difficulty: data.difficulty,
                    gamemode: data.gamemode,
                    levelType: data.levelType
                })
            }
        }
    }
};
