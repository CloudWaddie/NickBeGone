const TEAM_MODE = Object.freeze({
    CREATE: 0,
    REMOVE: 1,
    UPDATE: 2,
    ADD_PLAYERS: 3,
    REMOVE_PLAYERS: 4
});

class MiscHandler {
    constructor(gameState) {
        this.gameState = gameState;
    }

    handleTeam(data) {
        const teamName = data.team || data.name;
        
        switch (data.mode) {
            case TEAM_MODE.CREATE:
                this.gameState.teams.set(teamName, {
                    name: teamName,
                    prefix: data.prefix || '',
                    suffix: data.suffix || '',
                    players: new Set(data.players || [])
                });
                break;
                
            case TEAM_MODE.REMOVE:
                this.gameState.teams.delete(teamName);
                break;
                
            case TEAM_MODE.UPDATE:
                const team = this.gameState.teams.get(teamName);
                if (team) {
                    if (data.prefix) team.prefix = data.prefix;
                    if (data.suffix) team.suffix = data.suffix;
                }
                break;
                
            case TEAM_MODE.ADD_PLAYERS:
                const teamAdd = this.gameState.teams.get(teamName);
                if (teamAdd && data.players) {
                    for (const player of data.players) {
                        teamAdd.players.add(player);
                    }
                }
                break;
                
            case TEAM_MODE.REMOVE_PLAYERS:
                const teamRemove = this.gameState.teams.get(teamName);
                if (teamRemove && data.players) {
                    for (const player of data.players) {
                        teamRemove.players.delete(player);
                    }
                }
                break;
        }
    }

    handleScore(data) {}

    handleScoreboard(data) {}
}

module.exports = MiscHandler;
