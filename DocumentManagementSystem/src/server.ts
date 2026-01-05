/**
 * Main Express server application
 * Sets up all routes, middleware, and services
 */

import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createServer } from 'http';
import dotenv from 'dotenv';

// Initialize environment variables
dotenv.config();

// Import middleware
import {
  authMiddleware,
  optionalAuthMiddleware,
  errorHandler,
  rateLimitMiddleware,
  corsOptions,
} from './middleware/authMiddleware.js';

// Import routes
import authRoutes from './routes/authRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import searchRoutes from './routes/searchRoutes.js';

// Import services
import { initializeSchema } from './db/schema.js';
import { healthCheck } from './db/connection.js';
import { CollaborationEngine } from './services/collaborationEngine.js';

const app: Express = express();
const httpServer = createServer(app);
const port = process.env.PORT || 3000;

/**
 * Initialize middleware
 */
// Security headers
app.use(helmet());

// CORS
app.use(cors(corsOptions));

// Rate limiting
app.use(rateLimitMiddleware(100, 60000)); // 100 requests per minute

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

/**
 * Initialize WebSocket collaboration
 */
const collaborationEngine = new CollaborationEngine(httpServer);

/**
 * Health check endpoint
 */
app.get('/health', async (req: Request, res: Response) => {
  try {
    const dbHealthy = await healthCheck();

    res.json({
      status: dbHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date(),
      uptime: process.uptime(),
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      error: 'Database connection failed',
    });
  }
});

/**
 * API routes
 */
app.use('/api/auth', authRoutes);
app.use('/api/documents', authMiddleware, documentRoutes);
app.use('/api/search', authMiddleware, searchRoutes);

/**
 * API documentation endpoint
 */
app.get('/api/docs', (req: Request, res: Response) => {
  res.json({
    name: 'Intelligent Document Management System',
    version: '1.0.0',
    endpoints: {
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        profile: 'GET /api/auth/profile',
        updateProfile: 'PUT /api/auth/profile',
      },
      documents: {
        create: 'POST /api/documents',
        list: 'GET /api/documents',
        get: 'GET /api/documents/:documentId',
        update: 'PUT /api/documents/:documentId',
        delete: 'DELETE /api/documents/:documentId',
        versions: 'GET /api/documents/:documentId/versions',
        share: 'POST /api/documents/:documentId/share',
      },
      search: {
        basic: 'GET /api/search?q=keyword',
        advanced: 'POST /api/search/advanced',
        trending: 'GET /api/search/trending',
        within: 'GET /api/search/within/:documentId',
      },
      websocket: {
        connect: 'ws://localhost:3000?token=JWT_TOKEN',
        events: [
          'join',
          'edit',
          'cursor',
          'presence',
          'acknowledge',
        ],
      },
    },
  });
});

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
  });
});

/**
 * Error handling
 */
app.use(errorHandler);

/**
 * Initialize and start server
 */
async function start(): Promise<void> {
  try {
    console.log('🚀 Initializing Intelligent Document Management System...\n');

    // Initialize database schema
    console.log('📦 Setting up database schema...');
    await initializeSchema();

    // Check database health
    const dbHealthy = await healthCheck();
    if (!dbHealthy) {
      throw new Error('Database health check failed');
    }
    console.log('✓ Database connected and ready\n');

    // Start HTTP server
    await new Promise<void>((resolve) => {
      httpServer.listen(port, () => {
        console.log(`✓ Server listening on port ${port}`);
        console.log(`✓ WebSocket server ready at ws://localhost:${port}`);
        console.log(`✓ API documentation at http://localhost:${port}/api/docs\n`);
        resolve();
      });
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('\n📌 SIGTERM received, shutting down gracefully...');
      httpServer.close(() => {
        console.log('✓ Server closed');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      console.log('\n📌 SIGINT received, shutting down gracefully...');
      httpServer.close(() => {
        console.log('✓ Server closed');
        process.exit(0);
      });
    });

    console.log('✨ System ready for requests!\n');
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

start();

export default app;
