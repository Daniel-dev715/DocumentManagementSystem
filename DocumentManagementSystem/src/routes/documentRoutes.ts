/**
 * Document management routes
 * Handles CRUD operations and document collaboration features
 */

import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware.js';
import {
  createDocument,
  getDocument,
  updateDocumentContent,
  getDocumentVersion,
  getDocumentHistory,
  deleteDocument,
  shareDocument,
  listUserDocuments,
} from '../services/documentService.js';
import { checkDocumentAccess } from '../services/authService.js';

const router = Router();

/**
 * POST /api/documents
 * Create new document
 */
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { title, content, description, accessLevel } = req.body;

    if (!title || !content) {
      res.status(400).json({ error: 'Missing required fields: title, content' });
      return;
    }

    const document = await createDocument(
      req.userId!,
      title,
      content,
      description,
      accessLevel || 'private'
    );

    res.status(201).json({
      message: 'Document created successfully',
      document: {
        id: document.id,
        title: document.title,
        createdAt: document.created_at,
      },
    });
  } catch (error) {
    const message = (error as Error).message;
    res.status(400).json({ error: message });
  }
});

/**
 * GET /api/documents
 * List user's documents with pagination
 */
router.get('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = parseInt(req.query.offset as string) || 0;

    const { documents, total } = await listUserDocuments(
      req.userId!,
      limit,
      offset
    );

    res.json({
      documents: documents.map((doc) => ({
        id: doc.id,
        title: doc.title,
        description: doc.description,
        accessLevel: doc.access_level,
        createdAt: doc.created_at,
        updatedAt: doc.updated_at,
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

/**
 * GET /api/documents/:documentId
 * Get document details and current content
 */
router.get('/:documentId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;

    // Check access permission
    const hasAccess = await checkDocumentAccess(req.userId!, documentId, 'view');
    if (!hasAccess) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const document = await getDocument(documentId, req.userId!);
    if (!document) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    const currentVersion = await getDocumentVersion(documentId);

    res.json({
      document: {
        id: document.id,
        title: document.title,
        description: document.description,
        accessLevel: document.access_level,
        currentVersion: currentVersion?.version_number,
        createdAt: document.created_at,
        updatedAt: document.updated_at,
      },
      content: currentVersion?.content,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch document' });
  }
});

/**
 * PUT /api/documents/:documentId
 * Update document content with versioning
 */
router.put('/:documentId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;
    const { content, changeSummary } = req.body;

    if (!content) {
      res.status(400).json({ error: 'Content is required' });
      return;
    }

    // Check edit permission
    const hasAccess = await checkDocumentAccess(req.userId!, documentId, 'edit');
    if (!hasAccess) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const version = await updateDocumentContent(
      documentId,
      req.userId!,
      content,
      changeSummary
    );

    res.json({
      message: 'Document updated successfully',
      version: {
        number: version.version_number,
        contentHash: version.content_hash,
        createdAt: version.created_at,
      },
    });
  } catch (error) {
    const message = (error as Error).message;
    res.status(400).json({ error: message });
  }
});

/**
 * GET /api/documents/:documentId/versions
 * Get document version history
 */
router.get(
  '/:documentId/versions',
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const { documentId } = req.params;

      const hasAccess = await checkDocumentAccess(req.userId!, documentId);
      if (!hasAccess) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }

      const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
      const offset = parseInt(req.query.offset as string) || 0;

      const versions = await getDocumentHistory(documentId, limit, offset);

      res.json({
        versions: versions.map((v) => ({
          number: v.version_number,
          contentHash: v.content_hash,
          summary: v.change_summary,
          authorId: v.author_id,
          createdAt: v.created_at,
        })),
        pagination: {
          limit,
          offset,
        },
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch versions' });
    }
  }
);

/**
 * GET /api/documents/:documentId/versions/:versionNumber
 * Get specific version content
 */
router.get(
  '/:documentId/versions/:versionNumber',
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const { documentId, versionNumber } = req.params;

      const hasAccess = await checkDocumentAccess(req.userId!, documentId);
      if (!hasAccess) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }

      const version = await getDocumentVersion(
        documentId,
        parseInt(versionNumber)
      );

      if (!version) {
        res.status(404).json({ error: 'Version not found' });
        return;
      }

      res.json({
        version: {
          number: version.version_number,
          content: version.content,
          contentHash: version.content_hash,
          summary: version.change_summary,
          createdAt: version.created_at,
        },
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch version' });
    }
  }
);

/**
 * DELETE /api/documents/:documentId
 * Delete document (soft delete)
 */
router.delete('/:documentId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;

    await deleteDocument(documentId, req.userId!);

    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    const message = (error as Error).message;
    res.status(403).json({ error: message });
  }
});

/**
 * POST /api/documents/:documentId/share
 * Share document with another user
 */
router.post(
  '/:documentId/share',
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const { documentId } = req.params;
      const { userId: targetUserId, permission } = req.body;

      if (!targetUserId) {
        res.status(400).json({ error: 'Target user ID is required' });
        return;
      }

      await shareDocument(
        documentId,
        req.userId!,
        targetUserId,
        permission || 'view'
      );

      res.json({ message: 'Document shared successfully' });
    } catch (error) {
      const message = (error as Error).message;
      res.status(403).json({ error: message });
    }
  }
);

export default router;
