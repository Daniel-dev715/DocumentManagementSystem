/**
 * User authentication and authorization service
 * Handles JWT tokens, password hashing, and permission verification
 */

import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { query, transaction } from '../db/connection.js';
import { v4 as uuidv4 } from 'uuid';

interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: Date;
}

interface TokenPayload {
  userId: string;
  email: string;
  role: string;
  iat: number;
  exp: number;
}

/**
 * Hash password using bcrypt
 * Cost factor: 12 iterations for security
 */
export async function hashPassword(password: string): Promise<string> {
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters');
  }
  return bcrypt.hash(password, 12);
}

/**
 * Verify password against hash
 */
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Create JWT token with expiry
 */
export function generateToken(userId: string, email: string, role: string): string {
  const secret = process.env.JWT_SECRET || 'dev-secret';
  const expiresIn = process.env.JWT_EXPIRY || '7d';
  
  return jwt.sign(
    { userId, email, role },
    secret,
    { expiresIn }
  );
}

/**
 * Verify and decode JWT token
 */
export function verifyToken(token: string): TokenPayload | null {
  try {
    const secret = process.env.JWT_SECRET || 'dev-secret';
    return jwt.verify(token, secret) as TokenPayload;
  } catch {
    return null;
  }
}

/**
 * Register new user with email and password
 * Prevents duplicate emails
 */
export async function registerUser(
  email: string,
  password: string,
  fullName: string
): Promise<User> {
  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw new Error('Invalid email format');
  }

  // Check if user exists
  const existingUsers = await query<any>(
    'SELECT id FROM users WHERE email = $1',
    [email.toLowerCase()]
  );

  if (existingUsers.length > 0) {
    throw new Error('Email already registered');
  }

  // Hash password and create user
  const passwordHash = await hashPassword(password);
  const userId = uuidv4();

  return transaction(async (client) => {
    const result = await client.query(
      `INSERT INTO users (id, email, password_hash, full_name, role)
       VALUES ($1, $2, $3, $4, 'user')
       RETURNING id, email, full_name, role, is_active, created_at`,
      [userId, email.toLowerCase(), passwordHash, fullName]
    );

    return result.rows[0];
  });
}

/**
 * Authenticate user with email and password
 */
export async function authenticateUser(
  email: string,
  password: string
): Promise<{ user: User; token: string }> {
  const users = await query<any>(
    'SELECT * FROM users WHERE email = $1 AND is_active = true',
    [email.toLowerCase()]
  );

  if (users.length === 0) {
    throw new Error('Invalid credentials');
  }

  const user = users[0];
  const passwordValid = await verifyPassword(password, user.password_hash);

  if (!passwordValid) {
    throw new Error('Invalid credentials');
  }

  // Update last login
  await query(
    'UPDATE users SET last_login = NOW() WHERE id = $1',
    [user.id]
  );

  const token = generateToken(user.id, user.email, user.role);

  return {
    user: {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      is_active: user.is_active,
      created_at: user.created_at,
    },
    token,
  };
}

/**
 * Get user by ID
 */
export async function getUserById(userId: string): Promise<User | null> {
  const users = await query<User>(
    'SELECT id, email, full_name, role, is_active, created_at FROM users WHERE id = $1',
    [userId]
  );

  return users.length > 0 ? users[0] : null;
}

/**
 * Check if user has permission to access document
 */
export async function checkDocumentAccess(
  userId: string,
  documentId: string,
  requiredPermission: 'view' | 'edit' | 'manage' = 'view'
): Promise<boolean> {
  // Owner has all permissions
  const ownerCheck = await query<any>(
    'SELECT id FROM documents WHERE id = $1 AND owner_id = $2',
    [documentId, userId]
  );

  if (ownerCheck.length > 0) {
    return true;
  }

  // Check explicit access grant
  const accessCheck = await query<any>(
    `SELECT permission FROM document_access 
     WHERE document_id = $1 AND user_id = $2`,
    [documentId, userId]
  );

  if (accessCheck.length === 0) {
    return false;
  }

  const userPermission = accessCheck[0].permission;
  const permissionHierarchy: Record<string, number> = {
    view: 1,
    edit: 2,
    manage: 3,
  };

  return (
    permissionHierarchy[userPermission] >= permissionHierarchy[requiredPermission]
  );
}

/**
 * Update user profile
 */
export async function updateUserProfile(
  userId: string,
  updates: Partial<{ full_name: string; avatar_url: string }>
): Promise<User> {
  const allowedFields = ['full_name', 'avatar_url'];
  const entries = Object.entries(updates).filter(([key]) =>
    allowedFields.includes(key)
  );

  if (entries.length === 0) {
    throw new Error('No valid fields to update');
  }

  let query_text = 'UPDATE users SET ';
  const values: any[] = [];
  
  entries.forEach(([key, value], index) => {
    if (index > 0) query_text += ', ';
    query_text += `${key} = $${index + 1}`;
    values.push(value);
  });

  query_text += ` WHERE id = $${entries.length + 1} RETURNING id, email, full_name, role, is_active, created_at`;
  values.push(userId);

  const users = await query<User>(query_text, values);

  if (users.length === 0) {
    throw new Error('User not found');
  }

  return users[0];
}
