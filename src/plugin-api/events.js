class EventEmitter {
    constructor() {
        this.listeners = new Map();
    }

    on(event, handler) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(handler);
    }

    off(event, handler) {
        if (!this.listeners.has(event)) return;
        
        const handlers = this.listeners.get(event);
        const index = handlers.indexOf(handler);
        if (index > -1) {
            handlers.splice(index, 1);
        }
    }

    emit(event, data) {
        if (!this.listeners.has(event)) return;
        
        const handlers = this.listeners.get(event);
        for (const handler of handlers) {
            try {
                handler(data);
            } catch (error) {
                console.error(`Error in event handler for ${event}:`, error.message);
            }
        }
    }

    hasPacketInterceptors() {
        return false;
    }

    getPacketInterceptors() {
        return [];
    }
}

class Events extends EventEmitter {
    constructor(proxy) {
        super();
        this.proxy = proxy;
    }
}

module.exports = Events;
