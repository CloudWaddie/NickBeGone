module.exports = {
    client: {
        chat: {
            safe: true,
            eventMapping: {
                name: 'chat',
                extractor: (data, session) => ({
                    message: data.message,
                    position: data.position,
                    sender: data.sender
                })
            }
        }
    },
    server: {
        chat: {
            safe: true,
            eventMapping: {
                name: 'chat',
                extractor: (data, session) => ({
                    message: data.message,
                    position: data.position,
                    sender: data.sender
                })
            }
        }
    }
};
