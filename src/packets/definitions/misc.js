module.exports = {
    client: {},
    server: {
        scoreboard_team: {
            safe: true,
            updatesState: true,
            eventMapping: {
                name: 'scoreboard_team',
                extractor: (data) => {
                    if ((data.mode === 3 || data.mode === 4) && data.team && !data.name) {
                        data.name = data.team;
                    }
                    
                    if (data.mode === 1 && data.team && !data.name) {
                        data.name = data.team;
                    }
                    
                    return data;
                }
            }
        }
    }
};
