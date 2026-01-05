/**
 * Search routes
 * Implements full-text search with advanced filtering
 */

import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware.js';
import {
  searchDocuments,
  advancedSearch,
  getTrendingDocuments,
  searchWithinDocument,
} from '../services/searchService.js';

const router = Router();

/**
 * GET /api/search
 * Basic full-text search with keyword support
 */
router.get('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { q, limit, offset } = req.query;

    if (!q || typeof q !== 'string') {
      res.status(400).json({ error: 'Search query (q) is required' });
      return;
    }

    const searchLimit = Math.min(parseInt(limit as string) || 20, 100);
    const searchOffset = parseInt(offset as string) || 0;

    const { results, total } = await searchDocuments(
      req.userId!,
      q,
      true,
      searchLimit,
      searchOffset
    );

    res.json({
      query: q,
      results: results.map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description,
        relevanceScore: r.relevance_score,
        matchedFields: r.matched_fields,
        createdAt: r.created_at,
      })),
      pagination: {
        total,
        limit: searchLimit,
        offset: searchOffset,
        hasMore: searchOffset + searchLimit < total,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Search failed' });
  }
});

/**
 * POST /api/search/advanced
 * Advanced search with multiple filters
 */
router.post('/advanced', authMiddleware, async (req: Request, res: Response) => {
  try {
    const {
      keywords,
      owner,
      accessLevel,
      createdAfter,
      createdBefore,
      limit,
      offset,
    } = req.body;

    const { results, total } = await advancedSearch(req.userId!, {
      keywords,
      owner,
      accessLevel,
      createdAfter: createdAfter ? new Date(createdAfter) : undefined,
      createdBefore: createdBefore ? new Date(createdBefore) : undefined,
      limit: Math.min(limit || 20, 100),
      offset: offset || 0,
    });

    res.json({
      results: results.map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description,
        accessLevel: r.access_level || r.matched_fields,
        createdAt: r.created_at,
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Advanced search failed' });
  }
});

/**
 * GET /api/search/trending
 * Get trending documents based on recent activity
 */
router.get('/trending', authMiddleware, async (req: Request, res: Response) => {
  try {
    const days = Math.min(parseInt(req.query.days as string) || 7, 90);
    const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);

    const results = await getTrendingDocuments(req.userId!, days, limit);

    res.json({
      period: `${days} days`,
      results: results.map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description,
        score: r.relevance_score,
        createdAt: r.created_at,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch trending documents' });
  }
});

/**
 * GET /api/search/within/:documentId
 * Search within a specific document
 */
router.get(
  '/within/:documentId',
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const { documentId } = req.params;
      const { keyword, version } = req.query;

      if (!keyword || typeof keyword !== 'string') {
        res.status(400).json({ error: 'Keyword is required' });
        return;
      }

      const results = await searchWithinDocument(
        documentId,
        keyword,
        version ? parseInt(version as string) : undefined
      );

      res.json({
        documentId,
        keyword,
        matches: results,
        totalMatches: results.length,
      });
    } catch (error) {
      res.status(500).json({ error: 'Within-document search failed' });
    }
  }
);

export default router;
