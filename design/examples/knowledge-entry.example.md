# TEC-024: WebSocket Connection Stability

## Metadata

```json
{
  "id": "TEC-024",
  "type": "technical",
  "title": "WebSocket Connection Stability",
  "severity": "high",
  "sourceAgent": "builder",
  "relatedDomains": ["DOMAIN-002"],
  "tags": ["websocket", "realtime", "connection", "reconnect", "heartbeat"],
  "createdAt": "2024-01-16T11:00:00Z",
  "triggerReason": "high_retry",
  "retryCount": 3
}
```

## Problem

WebSocket connections were dropping after 30 seconds of idle time, causing real-time chat updates to fail silently. Users would not receive new messages until page refresh.

## Failed Attempts

| # | Approach | Reason for Failure |
|---|----------|-------------------|
| 1 | Direct WebSocket connection | Connection dropped after 30s idle |
| 2 | Client-only heartbeat ping | Server not configured to respond to pings |
| 3 | SSE (Server-Sent Events) fallback | Unidirectional, cannot send messages from client |

## Solution

Implemented robust WebSocket with three key components:

1. **Bidirectional heartbeat**: Client sends ping, server responds pong
2. **Exponential backoff reconnection**: Prevents thundering herd
3. **Connection state management**: UI feedback on connection status

## Code Example

```typescript
// src/lib/websocket.ts

interface WebSocketConfig {
  url: string;
  heartbeatInterval?: number;
  maxReconnectDelay?: number;
  onMessage: (data: any) => void;
  onStateChange: (state: ConnectionState) => void;
}

type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'reconnecting';

export class ChatWebSocket {
  private ws: WebSocket | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private reconnectAttempts = 0;

  private config: Required<WebSocketConfig>;

  constructor(config: WebSocketConfig) {
    this.config = {
      heartbeatInterval: 30000,
      maxReconnectDelay: 30000,
      ...config
    };
  }

  connect(): void {
    this.config.onStateChange('connecting');

    this.ws = new WebSocket(this.config.url);

    this.ws.onopen = () => {
      this.config.onStateChange('connected');
      this.reconnectAttempts = 0;
      this.startHeartbeat();
    };

    this.ws.onclose = () => {
      this.stopHeartbeat();
      this.config.onStateChange('reconnecting');
      this.scheduleReconnect();
    };

    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      // Handle pong response
      if (data.type === 'pong') return;

      this.config.onMessage(data);
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  }

  send(data: any): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  disconnect(): void {
    this.stopHeartbeat();
    this.clearReconnect();
    this.ws?.close();
    this.config.onStateChange('disconnected');
  }

  private startHeartbeat(): void {
    this.heartbeatTimer = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, this.config.heartbeatInterval);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private scheduleReconnect(): void {
    // Exponential backoff: 1s, 2s, 4s, 8s, 16s, 30s (max)
    const delay = Math.min(
      1000 * Math.pow(2, this.reconnectAttempts),
      this.config.maxReconnectDelay
    );

    this.reconnectTimer = setTimeout(() => {
      this.reconnectAttempts++;
      this.connect();
    }, delay);
  }

  private clearReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }
}
```

## Server-Side Implementation (Node.js)

```typescript
// Server must respond to pings
wss.on('connection', (ws) => {
  ws.on('message', (message) => {
    const data = JSON.parse(message.toString());

    if (data.type === 'ping') {
      ws.send(JSON.stringify({ type: 'pong' }));
      return;
    }

    // Handle other message types
  });
});
```

## Lessons Learned

1. **Always implement heartbeat** for long-lived WebSocket connections
2. **Server must actively respond** to heartbeat messages
3. **Use exponential backoff** to prevent thundering herd on reconnection
4. **Track connection state** to provide UI feedback
5. **Clear timers properly** on disconnect to prevent memory leaks

## Testing Considerations

```typescript
// Test heartbeat functionality
test('should send heartbeat and receive pong', async () => {
  const ws = new ChatWebSocket({ ... });

  // Mock server responding to ping
  ws.connect();

  await waitFor(() => {
    expect(messagesSent).toContainEqual({ type: 'ping' });
  });
});

// Test reconnection with backoff
test('should reconnect with exponential backoff', async () => {
  const ws = new ChatWebSocket({ ... });

  ws.connect();
  // Simulate disconnect

  // Should not reconnect immediately
  await sleep(500);
  expect(connectCalls).toBe(1);

  // Should reconnect after ~1s
  await sleep(1000);
  expect(connectCalls).toBe(2);
});
```

## References

- [WebSocket RFC 6455](https://datatracker.ietf.org/doc/html/rfc6455)
- [Exponential Backoff Algorithm](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/)
- [Playwright WebSocket Testing](https://playwright.dev/docs/api/class-websocket)

## Metrics

```json
{
  "usageCount": 2,
  "helpfulnessScore": 4.0,
  "feedback": [
    {
      "agent": "builder",
      "domain": "DOMAIN-002",
      "helpful": true,
      "comment": "Saved me from implementing heartbeat incorrectly"
    }
  ]
}
```