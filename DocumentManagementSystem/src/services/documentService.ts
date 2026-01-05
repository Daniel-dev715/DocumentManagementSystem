/**
 * Document management service
 * Handles CRUD operations, versioning, and document lifecycle
 */

import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { query, transaction } from '../db/connection.js';

interface Document {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  content_hash: string | null;
  file_type: string | null;
  file_size: number | null;
  access_level: string;
  created_at: Date;
  updated_at: Date;
}

interface DocumentVersion {
  id: string;
  document_id: string;
  version_number: number;
  content: string;
  content_hash: string;
  author_id: string;
  change_summary: string | null;
  created_at: Date;
}

/**
 * Calculate SHA-256 hash of content
 * Used for deduplication and integrity checking
 */
function calculateHash(content: string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Create new document
 */
export async function createDocument(
  userId: string,
  title: string,
  content: string,
  description?: string,
  accessLevel: string = 'private'
): Promise<Document> {
  const documentId = uuidv4();
  const contentHash = calculateHash(content);

  return transaction(async (client) => {
    // Create document
    const docResult = await client.query(
      `INSERT INTO documents (id, owner_id, title, description, content_hash, access_level)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, owner_id, title, description, content_hash, file_type, file_size, access_level, created_at, updated_at`,
      [documentId, userId, title, description || null, contentHash, accessLevel]
    );

    // Create initial version
    await client.query(
      `INSERT INTO document_versions (id, document_id, version_number, content, content_hash, author_id, change_summary)
       VALUES ($1, $2, 1, $3, $4, $5, 'Initial version')`,
      [uuidv4(), documentId, content, contentHash, userId]
    );

    // Index for search
    await indexDocumentForSearch(client, documentId, title, content);

    // Log activity
    await client.query(
      `INSERT INTO activity_logs (user_id, document_id, action, details)
       VALUES ($1, $2, 'create', $3)`,
      [userId, documentId, JSON.stringify({ title })]
    );

    return docResult.rows[0];
  });
}

/**
 * Get document by ID with permission checking
 */
export async function getDocument(
  documentId: string,
  userId?: string
): Promise<Document | null> {
  const documents = await query<Document>(
    `SELECT id, owner_id, title, description, content_hash, file_type, file_size, access_level, created_at, updated_at
     FROM documents WHERE id = $1 AND deleted_at IS NULL`,
    [documentId]
  );

  if (documents.length === 0) {
    return null;
  }

  const doc = documents[0];

  // Check access level
  if (doc.access_level === 'private' && doc.owner_id !== userId) {
    const access = await query(
      'SELECT id FROM document_access WHERE document_id = $1 AND user_id = $2',
      [documentId, userId]
    );
    if (access.length === 0) {
      return null;
    }
  }

  return doc;
}

/**
 * Update document content with versioning
 */
export async function updateDocumentContent(
  documentId: string,
  userId: string,
  newContent: string,
  changeSummary?: string
): Promise<DocumentVersion> {
  const newHash = calculateHash(newContent);

  return transaction(async (client) => {
    // Get current version number
    const versionResults = await client.query(
      'SELECT MAX(version_number) as max_version FROM document_versions WHERE document_id = $1',
      [documentId]
    );

    const nextVersion = (versionResults.rows[0].max_version || 0) + 1;

    // Create new version
    const versionId = uuidv4();
    await client.query(
      `INSERT INTO document_versions (id, document_id, version_number, content, content_hash, author_id, change_summary)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [versionId, documentId, nextVersion, newContent, newHash, userId, changeSummary || null]
    );

    // Update document metadata
    await client.query(
      'UPDATE documents SET content_hash = $1, updated_at = NOW() WHERE id = $2',
      [newHash, documentId]
    );

    // Re-index for search
    await indexDocumentForSearch(client, documentId, null, newContent);

    // Log activity
    await client.query(
      `INSERT INTO activity_logs (user_id, document_id, action, details)
       VALUES ($1, $2, 'update', $3)`,
      [userId, documentId, JSON.stringify({ version: nextVersion, summary: changeSummary })]
    );

    // Get the created version
    const versionResult = await client.query(
      'SELECT id, document_id, version_number, content, content_hash, author_id, change_summary, created_at FROM document_versions WHERE id = $1',
      [versionId]
    );

    return versionResult.rows[0];
  });
}

/**
 * Get document content at specific version
 */
export async function getDocumentVersion(
  documentId: string,
  versionNumber?: number
): Promise<DocumentVersion | null> {
  let queryText = `SELECT id, document_id, version_number, content, content_hash, author_id, change_summary, created_at
                   FROM document_versions WHERE document_id = $1`;
  const params: any[] = [documentId];

  if (versionNumber) {
    queryText += ' AND version_number = $2';
    params.push(versionNumber);
  } else {
    queryText += ' ORDER BY version_number DESC LIMIT 1';
  }

  const versions = await query<DocumentVersion>(queryText, params);
  return versions.length > 0 ? versions[0] : null;
}

/**
 * Get all versions of a document
 */
export async function getDocumentHistory(
  documentId: string,
  limit: number = 50,
  offset: number = 0
): Promise<DocumentVersion[]> {
  return query<DocumentVersion>(
    `SELECT id, document_id, version_number, content_hash, author_id, change_summary, created_at
     FROM document_versions WHERE document_id = $1
     ORDER BY version_number DESC
     LIMIT $2 OFFSET $3`,
    [documentId, limit, offset]
  );
}

/**
 * Delete document (soft delete)
 */
export async function deleteDocument(
  documentId: string,
  userId: string
): Promise<void> {
  return transaction(async (client) => {
    // Verify ownership
    const owner = await client.query(
      'SELECT owner_id FROM documents WHERE id = $1',
      [documentId]
    );

    if (owner.rows.length === 0 || owner.rows[0].owner_id !== userId) {
      throw new Error('Not authorized to delete this document');
    }

    // Soft delete
    await client.query(
      'UPDATE documents SET deleted_at = NOW() WHERE id = $1',
      [documentId]
    );

    // Log activity
    await client.query(
      `INSERT INTO activity_logs (user_id, document_id, action)
       VALUES ($1, $2, 'delete')`,
      [userId, documentId]
    );
  });
}

/**
 * Share document with another user
 */
export async function shareDocument(
  documentId: string,
  userId: string,
  targetUserId: string,
  permission: 'view' | 'edit' | 'manage' = 'view'
): Promise<void> {
  return transaction(async (client) => {
    // Verify ownership or manage permission
    const access = await client.query(
      `SELECT permission FROM documents d
       LEFT JOIN document_access da ON d.id = da.document_id AND da.user_id = $1
       WHERE d.id = $2 AND (d.owner_id = $1 OR da.permission = 'manage')`,
      [userId, documentId]
    );

    if (access.rows.length === 0) {
      throw new Error('Not authorized to share this document');
    }

    // Add access
    await client.query(
      `INSERT INTO document_access (id, document_id, user_id, permission, granted_by)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (document_id, user_id) DO UPDATE SET permission = $4`,
      [uuidv4(), documentId, targetUserId, permission, userId]
    );

    // Log activity
    await client.query(
      `INSERT INTO activity_logs (user_id, document_id, action, details)
       VALUES ($1, $2, 'share', $3)`,
      [userId, documentId, JSON.stringify({ targetUserId, permission })]
    );
  });
}

/**
 * Index document for full-text search
 * Internal helper function
 */
async function indexDocumentForSearch(
  client: any,
  documentId: string,
  title?: string | null,
  content?: string
): Promise<void> {
  let titleVector = null;
  let contentVector = null;

  if (title) {
    titleVector = title;
  }

  if (content) {
    contentVector = content.substring(0, 10000); // Limit to prevent huge indexes
  }

  await client.query(
    `INSERT INTO search_index (id, document_id, title_vector, content_vector)
     VALUES ($1, $2, to_tsvector('english', $3), to_tsvector('english', $4))
     ON CONFLICT (document_id) DO UPDATE 
     SET title_vector = to_tsvector('english', $3),
         content_vector = to_tsvector('english', $4),
         updated_at = NOW()`,
    [uuidv4(), documentId, title || '', content || '']
  );
}

/**
 * List user's documents with pagination
 */
export async function listUserDocuments(
  userId: string,
  limit: number = 20,
  offset: number = 0
): Promise<{ documents: Document[]; total: number }> {
  const documents = await query<Document>(
    `SELECT id, owner_id, title, description, content_hash, file_type, file_size, access_level, created_at, updated_at
     FROM documents 
     WHERE (owner_id = $1 OR id IN (
       SELECT document_id FROM document_access WHERE user_id = $1
     )) AND deleted_at IS NULL
     ORDER BY updated_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );

  const countResult = await query<{ count: number }>(
    `SELECT COUNT(*) as count FROM documents 
     WHERE (owner_id = $1 OR id IN (
       SELECT document_id FROM document_access WHERE user_id = $1
     )) AND deleted_at IS NULL`,
    [userId]
  );

  return {
    documents,
    total: parseInt(countResult[0].count.toString()),
  };
}
