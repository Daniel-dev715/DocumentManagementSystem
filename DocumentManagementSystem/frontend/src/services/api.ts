/**
 * API Service - Handles all communication with backend
 * Singleton pattern for consistent state management
 */

export const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';
export const WS_BASE_URL = process.env.REACT_APP_WS_URL || 'ws://localhost:3000';

/**
 * API Response wrapper type
 */
export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  message?: string;
}

/**
 * Auth API Methods
 */
export const authAPI = {
  register: async (email: string, password: string, fullName: string) => {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, fullName }),
    });
    return response.json();
  },

  login: async (email: string, password: string) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return response.json();
  },

  getProfile: async (token: string) => {
    const response = await fetch(`${API_BASE_URL}/auth/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  updateProfile: async (token: string, updates: { fullName?: string; avatarUrl?: string }) => {
    const response = await fetch(`${API_BASE_URL}/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(updates),
    });
    return response.json();
  },
};

/**
 * Document API Methods
 */
export const documentAPI = {
  create: async (
    token: string,
    data: {
      title: string;
      content: string;
      description?: string;
      accessLevel?: string;
    }
  ) => {
    const response = await fetch(`${API_BASE_URL}/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  },

  list: async (token: string, limit = 20, offset = 0) => {
    const response = await fetch(
      `${API_BASE_URL}/documents?limit=${limit}&offset=${offset}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.json();
  },

  get: async (token: string, documentId: string) => {
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  update: async (
    token: string,
    documentId: string,
    data: {
      content: string;
      changeSummary?: string;
    }
  ) => {
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  },

  delete: async (token: string, documentId: string) => {
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },

  getVersions: async (token: string, documentId: string, limit = 50, offset = 0) => {
    const response = await fetch(
      `${API_BASE_URL}/documents/${documentId}/versions?limit=${limit}&offset=${offset}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.json();
  },

  getVersion: async (token: string, documentId: string, versionNumber: number) => {
    const response = await fetch(
      `${API_BASE_URL}/documents/${documentId}/versions/${versionNumber}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.json();
  },

  share: async (
    token: string,
    documentId: string,
    data: {
      userId: string;
      permission: 'view' | 'edit' | 'manage';
    }
  ) => {
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}/share`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  },
};

/**
 * Search API Methods
 */
export const searchAPI = {
  basic: async (token: string, query: string, limit = 20, offset = 0) => {
    const response = await fetch(
      `${API_BASE_URL}/search?q=${encodeURIComponent(query)}&limit=${limit}&offset=${offset}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.json();
  },

  advanced: async (
    token: string,
    filters: {
      keywords?: string;
      owner?: string;
      accessLevel?: string;
      createdAfter?: string;
      createdBefore?: string;
      limit?: number;
      offset?: number;
    }
  ) => {
    const response = await fetch(`${API_BASE_URL}/search/advanced`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(filters),
    });
    return response.json();
  },

  trending: async (token: string, days = 7, limit = 10) => {
    const response = await fetch(
      `${API_BASE_URL}/search/trending?days=${days}&limit=${limit}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.json();
  },

  within: async (token: string, documentId: string, keyword: string, version?: number) => {
    let url = `${API_BASE_URL}/search/within/${documentId}?keyword=${encodeURIComponent(keyword)}`;
    if (version) url += `&version=${version}`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  },
};

/**
 * WebSocket Service for Real-time Collaboration
 */
export class CollaborationService {
  private ws: WebSocket | null = null;
  private token: string;
  private documentId: string | null = null;
  private messageHandlers: Map<string, Function[]> = new Map();

  constructor(token: string) {
    this.token = token;
  }

  /**
   * Connect to WebSocket for real-time sync
   */
  connect(documentId: string, onMessage: (message: any) => void): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.documentId = documentId;
        this.ws = new WebSocket(`${WS_BASE_URL}?token=${this.token}`);

        this.ws.onopen = () => {
          console.log('Connected to collaboration server');
          this.joinDocument(documentId);
          resolve();
        };

        this.ws.onmessage = (event) => {
          const message = JSON.parse(event.data);
          onMessage(message);

          // Call registered handlers
          const handlers = this.messageHandlers.get(message.type) || [];
          handlers.forEach((handler) => handler(message));
        };

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          reject(error);
        };

        this.ws.onclose = () => {
          console.log('Disconnected from collaboration server');
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Disconnect from WebSocket
   */
  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  /**
   * Join a document for real-time collaboration
   */
  private joinDocument(documentId: string): void {
    this.send({
      type: 'join',
      documentId,
    });
  }

  /**
   * Send edit operation
   */
  sendEdit(operation: 'insert' | 'delete', index: number, content: string, operationId: string) {
    this.send({
      type: 'edit',
      documentId: this.documentId,
      operation,
      index,
      content,
      operationId,
    });
  }

  /**
   * Update cursor position
   */
  sendCursorPosition(position: number): void {
    this.send({
      type: 'cursor',
      documentId: this.documentId,
      position,
    });
  }

  /**
   * Update presence (selection, status)
   */
  sendPresence(selection: { start: number; end: number } | null): void {
    this.send({
      type: 'presence',
      documentId: this.documentId,
      selection,
    });
  }

  /**
   * Acknowledge operation
   */
  acknowledgeOperation(operationId: string): void {
    this.send({
      type: 'acknowledge',
      documentId: this.documentId,
      operationId,
    });
  }

  /**
   * Register handler for message type
   */
  on(type: string, handler: (message: any) => void): void {
    if (!this.messageHandlers.has(type)) {
      this.messageHandlers.set(type, []);
    }
    this.messageHandlers.get(type)!.push(handler);
  }

  /**
   * Remove handler
   */
  off(type: string, handler: (message: any) => void): void {
    const handlers = this.messageHandlers.get(type);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /**
   * Send message to server
   */
  private send(message: any): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket not connected');
    }
  }
}

/**
 * Token Storage Service
 */
export const tokenService = {
  get: (): string | null => localStorage.getItem('token'),
  set: (token: string) => localStorage.setItem('token', token),
  remove: () => localStorage.removeItem('token'),
  isValid: (): boolean => !!localStorage.getItem('token'),
};
