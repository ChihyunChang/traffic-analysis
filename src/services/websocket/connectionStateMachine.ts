/**
 * WebSocket connection states
 */
export enum ConnectionState {
  IDLE = 'idle',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  RECONNECTING = 'reconnecting',
  DISCONNECTING = 'disconnecting',
  DISCONNECTED = 'disconnected',
  ERROR = 'error',
}

/**
 * WebSocket connection events
 */
export enum ConnectionEvent {
  CONNECT = 'connect',
  CONNECTION_SUCCESS = 'connection_success',
  CONNECTION_ERROR = 'connection_error',
  DISCONNECT = 'disconnect',
  RECONNECT = 'reconnect',
  MAX_RETRIES_REACHED = 'max_retries_reached',
  CLOSE = 'close',
}

/**
 * State machine context
 */
export interface ConnectionContext {
  url: string | null;
  error: Error | null;
  retryCount: number;
  maxRetries: number;
  retryDelay: number;
  isIntentionalClose: boolean;
}

/**
 * State transition
 */
interface StateTransition {
  from: ConnectionState[];
  event: ConnectionEvent;
  to: ConnectionState;
  action?: (context: ConnectionContext) => void;
}

/**
 * Connection state machine
 */
export class ConnectionStateMachine {
  private currentState: ConnectionState = ConnectionState.IDLE;
  private context: ConnectionContext;
  private listeners: Map<string, Set<(state: ConnectionState, context: ConnectionContext) => void>> = new Map();

  // Define valid state transitions
  private transitions: StateTransition[] = [
    // Initial connection
    {
      from: [ConnectionState.IDLE, ConnectionState.DISCONNECTED, ConnectionState.ERROR],
      event: ConnectionEvent.CONNECT,
      to: ConnectionState.CONNECTING,
      action: (ctx) => {
        ctx.error = null;
        ctx.isIntentionalClose = false;
      },
    },
    
    // Connection success
    {
      from: [ConnectionState.CONNECTING, ConnectionState.RECONNECTING],
      event: ConnectionEvent.CONNECTION_SUCCESS,
      to: ConnectionState.CONNECTED,
      action: (ctx) => {
        ctx.error = null;
        ctx.retryCount = 0;
      },
    },
    
    // Connection error
    {
      from: [ConnectionState.CONNECTING],
      event: ConnectionEvent.CONNECTION_ERROR,
      to: ConnectionState.ERROR,
      // No action needed - error is set via updateContext
    },
    
    // Reconnection error - try again
    {
      from: [ConnectionState.RECONNECTING],
      event: ConnectionEvent.CONNECTION_ERROR,
      to: ConnectionState.RECONNECTING,
      action: (ctx) => {
        ctx.retryCount++;
      },
    },
    
    // Intentional disconnect
    {
      from: [ConnectionState.CONNECTED, ConnectionState.CONNECTING, ConnectionState.RECONNECTING],
      event: ConnectionEvent.DISCONNECT,
      to: ConnectionState.DISCONNECTING,
      action: (ctx) => {
        ctx.isIntentionalClose = true;
      },
    },
    
    // Disconnection complete
    {
      from: [ConnectionState.DISCONNECTING],
      event: ConnectionEvent.CLOSE,
      to: ConnectionState.DISCONNECTED,
    },
    
    // Unexpected close - attempt reconnection
    {
      from: [ConnectionState.CONNECTED],
      event: ConnectionEvent.CLOSE,
      to: ConnectionState.RECONNECTING,
      action: (ctx) => {
        if (!ctx.isIntentionalClose) {
          ctx.retryCount++;
        }
      },
    },
    
    // Max retries reached
    {
      from: [ConnectionState.RECONNECTING],
      event: ConnectionEvent.MAX_RETRIES_REACHED,
      to: ConnectionState.ERROR,
      action: (ctx) => {
        ctx.error = new Error(`Maximum reconnection attempts (${ctx.maxRetries}) reached`);
      },
    },
    
    // Manual reconnect
    {
      from: [ConnectionState.ERROR, ConnectionState.DISCONNECTED],
      event: ConnectionEvent.RECONNECT,
      to: ConnectionState.RECONNECTING,
      action: (ctx) => {
        ctx.error = null;
        ctx.retryCount = 0;
        ctx.isIntentionalClose = false;
      },
    },
  ];

  constructor(initialContext: Partial<ConnectionContext> = {}) {
    this.context = {
      url: null,
      error: null,
      retryCount: 0,
      maxRetries: 5,
      retryDelay: 1000,
      isIntentionalClose: false,
      ...initialContext,
    };
  }

  /**
   * Get current state
   */
  getState(): ConnectionState {
    return this.currentState;
  }

  /**
   * Get context
   */
  getContext(): Readonly<ConnectionContext> {
    return { ...this.context };
  }

  /**
   * Check if can transition
   */
  canTransition(event: ConnectionEvent): boolean {
    return this.findTransition(event) !== undefined;
  }

  /**
   * Transition to new state
   */
  transition(event: ConnectionEvent, updates?: Partial<ConnectionContext>): boolean {
    const transition = this.findTransition(event);
    
    if (!transition) {
      console.warn(`Invalid transition: ${this.currentState} + ${event}`);
      return false;
    }

    // Update context with any provided updates
    if (updates) {
      Object.assign(this.context, updates);
    }

    // Execute transition action
    transition.action?.(this.context);

    // Update state
    const previousState = this.currentState;
    this.currentState = transition.to;

    // Notify listeners
    this.notifyListeners();

    console.log(`State transition: ${previousState} -> ${this.currentState} (${event})`);
    return true;
  }

  /**
   * Update context
   */
  updateContext(updates: Partial<ConnectionContext>): void {
    Object.assign(this.context, updates);
    this.notifyListeners();
  }

  /**
   * Subscribe to state changes
   */
  subscribe(listener: (state: ConnectionState, context: ConnectionContext) => void): () => void {
    const id = Math.random().toString(36);
    
    if (!this.listeners.has(id)) {
      this.listeners.set(id, new Set());
    }
    
    this.listeners.get(id)!.add(listener);

    // Return unsubscribe function
    return () => {
      this.listeners.delete(id);
    };
  }

  /**
   * Check if should retry
   */
  shouldRetry(): boolean {
    return this.context.retryCount < this.context.maxRetries && !this.context.isIntentionalClose;
  }

  /**
   * Get retry delay with exponential backoff
   */
  getRetryDelay(): number {
    const baseDelay = this.context.retryDelay;
    const backoffFactor = Math.pow(2, this.context.retryCount - 1);
    const delay = Math.min(baseDelay * backoffFactor, 30000); // Max 30 seconds
    const jitter = Math.random() * 1000; // Add jitter
    return delay + jitter;
  }

  /**
   * Reset state machine
   */
  reset(): void {
    this.currentState = ConnectionState.IDLE;
    this.context = {
      url: this.context.url,
      error: null,
      retryCount: 0,
      maxRetries: this.context.maxRetries,
      retryDelay: this.context.retryDelay,
      isIntentionalClose: false,
    };
    this.notifyListeners();
  }

  /**
   * Find valid transition
   */
  private findTransition(event: ConnectionEvent): StateTransition | undefined {
    return this.transitions.find(
      (t) => t.event === event && t.from.includes(this.currentState)
    );
  }

  /**
   * Notify all listeners
   */
  private notifyListeners(): void {
    for (const listeners of this.listeners.values()) {
      for (const listener of listeners) {
        listener(this.currentState, { ...this.context });
      }
    }
  }
}