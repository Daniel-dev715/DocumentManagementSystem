/**
 * Real-time collaboration engine using WebSockets
 * Handles live document updates, presence, and collaborative features
 */

import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { verifyToken } from '../services/authService.js';

interface ClientConnection {
  ws: WebSocket;
  userId: string;
  documentId: string;
  cursorPosition: number;
  lastUpdate: Date;
}

interface DocumentPresence {
  userId: string;
  cursorPosition: number;
  selection: { start: number; end: number } | null;
  timestamp: Date;
}

export class CollaborationEngine {
  private wss: WebSocketServer;
  private clients: Map<string, ClientConnection[]> = new Map();
  private presence: Map<string, DocumentPresence[]> = new Map();
  private operationBuffer: Map<string, any[]> = new Map();

  constructor(server: Server) {
    this.wss = new WebSocketServer({ server });
    this.setupConnectionHandling();
  }

  /**
   * Setup WebSocket connection handling
   */
  private setupConnectionHandling(): void {
    this.wss.on('connection', (ws: WebSocket, req) => {
      const token = this.extractToken(req.url || '');

      if (!token) {
        ws.close(1008, 'Unauthorized');
        return;
      }

      const payload = verifyToken(token);
      if (!payload) {
        ws.close(1008, 'Invalid token');
        return;
      }

      ws.on('message', (data: string) => {
        this.handleMessage(payload.userId, ws, data);
      });

      ws.on('close', () => {
        this.handleDisconnect(payload.userId, ws);
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
      });
    });
  }

  /**
   * Extract JWT token from WebSocket URL
   */
  private extractToken(url: string): string | null {
    const match = url.match(/token=([^&]*)/);
    return match ? match[1] : null;
  }

  /**
   * Handle incoming WebSocket messages
   */
  private handleMessage(userId: string, ws: WebSocket, data: string): void {
    try {
      const message = JSON.parse(data);

      switch (message.type) {
        case 'join':
          this.handleJoin(userId, ws, message);
          break;
        case 'edit':
          this.handleEdit(userId, message);
          break;
        case 'cursor':
          this.handleCursorMove(userId, message);
          break;
        case 'presence':
          this.handlePresenceUpdate(userId, message);
          break;
        case 'acknowledge':
          this.handleAcknowledge(userId, message);
          break;
        default:
          console.warn('Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('Message handling error:', error);
      ws.send(
        JSON.stringify({
          type: 'error',
          message: 'Invalid message format',
        })
      );
    }
  }

  /**
   * Handle client joining a document
   */
  private handleJoin(
    userId: string,
    ws: WebSocket,
    message: any
  ): void {
    const { documentId } = message;

    // Create client connection record
    const connection: ClientConnection = {
      ws,
      userId,
      documentId,
      cursorPosition: 0,
      lastUpdate: new Date(),
    };

    // Add to clients map
    if (!this.clients.has(documentId)) {
      this.clients.set(documentId, []);
    }
    this.clients.get(documentId)!.push(connection);

    // Notify others of user joining
    this.broadcast(documentId, {
      type: 'user-joined',
      userId,
      timestamp: new Date(),
    });

    // Send current presence to new user
    ws.send(
      JSON.stringify({
        type: 'presence-update',
        presence: this.presence.get(documentId) || [],
      })
    );

    console.log(`User ${userId} joined document ${documentId}`);
  }

  /**
   * Handle document edit with Operational Transformation
   * Simple version - in production use full OT algorithm
   */
  private handleEdit(userId: string, message: any): void {
    const {
      documentId,
      operation,
      index,
      content,
      operationId,
    } = message;

    // Buffer operation for conflict resolution
    if (!this.operationBuffer.has(documentId)) {
      this.operationBuffer.set(documentId, []);
    }

    const operation_record = {
      userId,
      operationId,
      timestamp: Date.now(),
      operation: {
        type: operation, // 'insert' or 'delete'
        index,
        content,
      },
    };

    this.operationBuffer.get(documentId)!.push(operation_record);

    // Broadcast to other clients
    this.broadcast(
      documentId,
      {
        type: 'remote-edit',
        userId,
        operation: operation_record.operation,
        operationId,
      },
      userId // Exclude sender
    );
  }

  /**
   * Handle cursor position updates
   */
  private handleCursorMove(userId: string, message: any): void {
    const { documentId, position } = message;

    // Find and update client connection
    const connections = this.clients.get(documentId);
    if (connections) {
      for (const client of connections) {
        if (client.userId === userId) {
          client.cursorPosition = position;
          break;
        }
      }
    }

    // Update presence
    const presence_list = this.presence.get(documentId) || [];
    const index = presence_list.findIndex((p) => p.userId === userId);

    if (index >= 0) {
      presence_list[index].cursorPosition = position;
      presence_list[index].timestamp = new Date();
    } else {
      presence_list.push({
        userId,
        cursorPosition: position,
        selection: null,
        timestamp: new Date(),
      });
    }

    this.presence.set(documentId, presence_list);

    // Broadcast cursor position
    this.broadcast(documentId, {
      type: 'cursor-position',
      userId,
      position,
    });
  }

  /**
   * Handle presence updates (user info, status)
   */
  private handlePresenceUpdate(userId: string, message: any): void {
    const { documentId, selection } = message;

    const presence_list = this.presence.get(documentId) || [];
    const index = presence_list.findIndex((p) => p.userId === userId);

    if (index >= 0) {
      presence_list[index].selection = selection;
      presence_list[index].timestamp = new Date();
    }

    this.presence.set(documentId, presence_list);

    // Broadcast presence
    this.broadcast(documentId, {
      type: 'presence-update',
      userId,
      presence: presence_list,
    });
  }

  /**
   * Handle operation acknowledgement
   */
  private handleAcknowledge(userId: string, message: any): void {
    const { documentId, operationId } = message;

    // Remove acknowledged operation from buffer
    const buffer = this.operationBuffer.get(documentId);
    if (buffer) {
      const index = buffer.findIndex((op) => op.operationId === operationId);
      if (index >= 0) {
        buffer.splice(index, 1);
      }
    }
  }

  /**
   * Handle client disconnect
   */
  private handleDisconnect(userId: string, ws: WebSocket): void {
    // Remove from all documents
    for (const [documentId, connections] of this.clients) {
      const index = connections.findIndex(
        (c) => c.userId === userId && c.ws === ws
      );

      if (index >= 0) {
        connections.splice(index, 1);

        // Notify others of user leaving
        this.broadcast(documentId, {
          type: 'user-left',
          userId,
        });

        // Remove from presence
        const presence = this.presence.get(documentId);
        if (presence) {
          const presenceIndex = presence.findIndex((p) => p.userId === userId);
          if (presenceIndex >= 0) {
            presence.splice(presenceIndex, 1);
          }
        }

        console.log(`User ${userId} left document ${documentId}`);
      }
    }
  }

  /**
   * Broadcast message to all clients in a document
   */
  private broadcast(
    documentId: string,
    message: any,
    excludeUserId?: string
  ): void {
    const connections = this.clients.get(documentId);
    if (!connections) return;

    const payload = JSON.stringify(message);

    for (const client of connections) {
      if (excludeUserId && client.userId === excludeUserId) {
        continue;
      }

      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(payload);
      }
    }
  }

  /**
   * Get active users in a document
   */
  public getActiveUsers(documentId: string): string[] {
    const connections = this.clients.get(documentId);
    if (!connections) return [];

    return [...new Set(connections.map((c) => c.userId))];
  }

  /**
   * Get presence information for a document
   */
  public getPresence(documentId: string): DocumentPresence[] {
    return this.presence.get(documentId) || [];
  }
}
