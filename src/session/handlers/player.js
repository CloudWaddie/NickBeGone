function stripColorCodes(str) {
    if (typeof str !== 'string') return str;
    return str.replace(/§./g, '');
}

class PlayerHandler {
    constructor(gameState) {
        this.gameState = gameState;
    }

    handlePlayerInfo(data) {
        if (!data.data || !Array.isArray(data.data)) return;
        
        // Map string action names to numeric codes (Hypixel sends strings)
        const actionMap = {
            'add_player': 0,
            'update_gamemode': 1,
            'update_latency': 2,
            'update_display_name': 3,
            'remove_player': 4
        };
        
        const action = typeof data.action === 'number' ? data.action : (actionMap[data.action] ?? data.action);
        
        for (const player of data.data) {
            const uuid = player.UUID || player.uuid;
            switch (action) {
                case 0:
                    this.gameState.playerInfo.set(uuid, {
                        name: stripColorCodes(player.name),
                        properties: player.properties || [],
                        gamemode: player.gamemode,
                        ping: player.ping,
                        displayName: player.displayName
                    });
                    break;
                case 1:
                    const existing = this.gameState.playerInfo.get(uuid);
                    if (existing) existing.gamemode = player.gamemode;
                    break;
                case 2:
                    const info = this.gameState.playerInfo.get(uuid);
                    if (info) info.ping = player.ping;
                    break;
                case 3:
                    const p = this.gameState.playerInfo.get(uuid);
                    if (p) p.displayName = player.displayName;
                    break;
                case 4:
                    this.gameState.playerInfo.delete(uuid);
                    break;
            }
        }
    }

    handleLogin(data) {
        this.gameState.loginPacket = data;
        this.gameState.gameMode = data.gameMode;
    }

    handleRespawn(data) {
        const loginData = this.gameState.loginPacket;
        this.gameState.reset();
        this.gameState.loginPacket = loginData;
        this.gameState.gameMode = data.gameMode;
    }

    handleUpdateHealth(data) {
        this.gameState.health = data.health;
        this.gameState.food = data.food;
        this.gameState.saturation = data.foodSaturation;
    }

    handleExperience(data) {
        this.gameState.experience = {
            progress: data.experienceBar,
            level: data.level,
            total: data.totalExperience
        };
    }

    handleGameStateChange(data) {
        if (data.reason === 3) {
            this.gameState.gameMode = data.gameMode;
        }
    }
}

module.exports = PlayerHandler;
