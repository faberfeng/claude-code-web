export type EventType =
  | 'agent.created'
  | 'agent.updated'
  | 'agent.deleted'
  | 'agent.state_changed'
  | 'session.created'
  | 'session.started'
  | 'session.ended'
  | 'tool.executed'
  | 'tool.error'
  | 'message.received'
  | 'message.sent'
  | 'error.occurred';

export interface EventHandler<T = any> {
  (event: T): void | Promise<void>;
}

export interface EventData<T = any> {
  type: EventType;
  timestamp: Date;
  data: T;
}

export class EventEmitter {
  private handlers: Map<EventType, EventHandler[]> = new Map();

  on<T = any>(event: EventType, handler: EventHandler<T>) {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, []);
    }
    this.handlers.get(event)!.push(handler);
    return () => this.off(event, handler);
  }

  off<T = any>(event: EventType, handler: EventHandler<T>) {
    const handlers = this.handlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(handler as any);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  async emit<T = any>(event: EventType, data: T) {
    const eventHandlers = this.handlers.get(event) || [];
    const eventData: EventData<T> = {
      type: event,
      timestamp: new Date(),
      data,
    };

    for (const handler of eventHandlers) {
      try {
        await handler(eventData);
      } catch (error) {
        console.error(`Error in event handler for ${event}:`, error);
        // 触发错误事件
        this.emit('error.occurred', {
          source: event,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }

  once<T = any>(event: EventType, handler: EventHandler<T>) {
    const onceHandler: EventHandler<T> = async (data) => {
      await handler(data);
      this.off(event, onceHandler as any);
    };
    this.on(event, onceHandler);
  }

  removeAllListeners(event?: EventType) {
    if (event) {
      this.handlers.delete(event);
    } else {
      this.handlers.clear();
    }
  }

  listenerCount(event: EventType): number {
    return this.handlers.get(event)?.length || 0;
  }
}

// 单例实例
let eventEmitterInstance: EventEmitter | null = null;

export function getEventEmitter(): EventEmitter {
  if (!eventEmitterInstance) {
    eventEmitterInstance = new EventEmitter();
  }
  return eventEmitterInstance;
}
