/**
 * Middleware for authentication and error handling
 */

import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../services/authService.js';

// Extend Express Request type to include user info
declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userRole?: string;
      userEmail?: string;
    }
  }
}

/**
 * Authentication middleware
 * Extracts and verifies JWT token from Authorization header
 */
export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid authorization header' });
    return;
  }

  const token = authHeader.substring(7);
  const payload = verifyToken(token);

  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired token' });
    return;
  }

  req.userId = payload.userId;
  req.userRole = payload.role;
  req.userEmail = payload.email;

  next();
}

/**
 * Optional authentication middleware
 * Does not fail if token is missing, but validates if present
 */
export function optionalAuthMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const payload = verifyToken(token);

    if (payload) {
      req.userId = payload.userId;
      req.userRole = payload.role;
      req.userEmail = payload.email;
    }
  }

  next();
}

/**
 * Error handling middleware
 * Formats all errors consistently
 */
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  console.error('Error:', err);

  const status = (err as any).status || 500;
  const message = err.message || 'Internal server error';

  res.status(status).json({
    error: message,
    timestamp: new Date().toISOString(),
    path: req.path,
  });
}

/**
 * Validation middleware for common parameters
 */
export function validateRequest(
  schema: Record<string, (val: any) => boolean>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    for (const [field, validator] of Object.entries(schema)) {
      const value = req.body[field] || req.query[field] || req.params[field];

      if (value === undefined && field === 'required') {
        res.status(400).json({ error: `Missing required field: ${field}` });
        return;
      }

      if (value !== undefined && !validator(value)) {
        res.status(400).json({ error: `Invalid ${field}` });
        return;
      }
    }

    next();
  };
}

/**
 * Rate limiting middleware
 * Simple in-memory rate limiter for basic protection
 */
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export function rateLimitMiddleware(
  maxRequests: number = 100,
  windowMs: number = 60000
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || 'unknown';
    const now = Date.now();

    let record = rateLimitStore.get(key);

    if (!record || now > record.resetTime) {
      record = { count: 0, resetTime: now + windowMs };
      rateLimitStore.set(key, record);
    }

    record.count++;

    if (record.count > maxRequests) {
      res.status(429).json({
        error: 'Too many requests, please try again later',
      });
      return;
    }

    res.setHeader('X-RateLimit-Limit', maxRequests.toString());
    res.setHeader('X-RateLimit-Remaining', (maxRequests - record.count).toString());
    res.setHeader('X-RateLimit-Reset', record.resetTime.toString());

    next();
  };
}

/**
 * CORS configuration for security
 */
export const corsOptions = {
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
