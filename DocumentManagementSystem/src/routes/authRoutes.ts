/**
 * Authentication routes
 * Handles user registration, login, and profile management
 */

import { Router, Request, Response } from 'express';
import {
  registerUser,
  authenticateUser,
  getUserById,
  updateUserProfile,
} from '../services/authService.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = Router();

/**
 * POST /api/auth/register
 * Create new user account
 */
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, fullName } = req.body;

    // Validation
    if (!email || !password || !fullName) {
      res.status(400).json({
        error: 'Missing required fields: email, password, fullName',
      });
      return;
    }

    const user = await registerUser(email, password, fullName);

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
      },
    });
  } catch (error) {
    const message = (error as Error).message;
    res
      .status(400)
      .json({ error: message || 'Registration failed' });
  }
});

/**
 * POST /api/auth/login
 * Authenticate user and return JWT token
 */
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      res
        .status(400)
        .json({ error: 'Missing required fields: email, password' });
      return;
    }

    const { user, token } = await authenticateUser(email, password);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
      },
    });
  } catch (error) {
    const message = (error as Error).message;
    res.status(401).json({ error: message || 'Authentication failed' });
  }
});

/**
 * GET /api/auth/profile
 * Get current user profile
 */
router.get('/profile', authMiddleware, async (req: Request, res: Response) => {
  try {
    const user = await getUserById(req.userId!);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
        isActive: user.is_active,
        createdAt: user.created_at,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

/**
 * PUT /api/auth/profile
 * Update user profile
 */
router.put('/profile', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { fullName, avatarUrl } = req.body;

    const updates: any = {};
    if (fullName) updates.full_name = fullName;
    if (avatarUrl) updates.avatar_url = avatarUrl;

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ error: 'No fields to update' });
      return;
    }

    const user = await updateUserProfile(req.userId!, updates);

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
      },
    });
  } catch (error) {
    const message = (error as Error).message;
    res.status(400).json({ error: message || 'Update failed' });
  }
});

export default router;
