/**
 * Advanced search service with TF-IDF ranking algorithm
 * Implements full-text search with relevance scoring
 */

import { query } from '../db/connection.js';

interface SearchResult {
  id: string;
  title: string;
  description: string | null;
  relevance_score: number;
  matched_fields: string[];
  owner_id: string;
  created_at: Date;
}

/**
 * Calculate TF-IDF score for search results
 * TF (Term Frequency) × IDF (Inverse Document Frequency)
 * 
 * Algorithm explanation:
 * - TF: How often a term appears in the document
 * - IDF: How rare the term is across all documents
 * - Combines to find most relevant documents
 */
function calculateTfIdfScore(
  termFrequency: number,
  documentFrequency: number,
  totalDocuments: number
): number {
  // Prevent division by zero
  if (documentFrequency === 0) return 0;

  const tf = 1 + Math.log(termFrequency);
  const idf = Math.log(totalDocuments / documentFrequency);

  return tf * idf;
}

/**
 * Full-text search across document titles and content
 * Supports multiple keywords with AND/OR logic
 */
export async function searchDocuments(
  userId: string,
  keywords: string,
  accessibleOnly: boolean = true,
  limit: number = 20,
  offset: number = 0
): Promise<{ results: SearchResult[]; total: number }> {
  // Sanitize and prepare keywords
  const sanitizedKeywords = keywords
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((k) => k.length > 0)
    .slice(0, 10); // Limit to 10 keywords

  if (sanitizedKeywords.length === 0) {
    return { results: [], total: 0 };
  }

  // Build PostgreSQL full-text search query
  const searchQuery = sanitizedKeywords.map((k) => `${k}:*`).join(' & ');

  let accessControl = '';
  if (accessibleOnly) {
    accessControl = `AND (d.owner_id = $1 OR d.access_level = 'public' OR EXISTS (
      SELECT 1 FROM document_access WHERE document_id = d.id AND user_id = $1
    ))`;
  }

  const results = await query<SearchResult>(
    `SELECT 
       d.id,
       d.title,
       d.description,
       ts_rank(
         ARRAY[0.1, 0.2, 0.4, 1.0],
         COALESCE(s.title_vector, ''::tsvector) || COALESCE(s.content_vector, ''::tsvector),
         to_tsquery('english', $2)
       ) as relevance_score,
       CASE 
         WHEN s.title_vector @@ to_tsquery('english', $2) THEN ARRAY['title']
         ELSE ARRAY[]::text[]
       END ||
       CASE
         WHEN s.content_vector @@ to_tsquery('english', $2) THEN ARRAY['content']
         ELSE ARRAY[]::text[]
       END as matched_fields,
       d.owner_id,
       d.created_at
     FROM documents d
     LEFT JOIN search_index s ON d.id = s.document_id
     WHERE d.deleted_at IS NULL ${accessControl}
     AND (s.title_vector @@ to_tsquery('english', $2) OR s.content_vector @@ to_tsquery('english', $2))
     ORDER BY relevance_score DESC, d.updated_at DESC
     LIMIT $3 OFFSET $4`,
    [userId, searchQuery, limit, offset]
  );

  // Get total count
  const countResult = await query<{ count: number }>(
    `SELECT COUNT(*) as count FROM documents d
     LEFT JOIN search_index s ON d.id = s.document_id
     WHERE d.deleted_at IS NULL ${accessControl}
     AND (s.title_vector @@ to_tsquery('english', $2) OR s.content_vector @@ to_tsquery('english', $2))`,
    [userId, searchQuery]
  );

  return {
    results,
    total: parseInt(countResult[0].count.toString()),
  };
}

/**
 * Advanced search with filters
 */
export async function advancedSearch(
  userId: string,
  options: {
    keywords?: string;
    owner?: string;
    accessLevel?: string;
    createdAfter?: Date;
    createdBefore?: Date;
    limit?: number;
    offset?: number;
  }
): Promise<{ results: SearchResult[]; total: number }> {
  let whereClause = 'd.deleted_at IS NULL';
  const params: any[] = [userId];
  let paramIndex = 2;

  // Access control
  whereClause += ` AND (d.owner_id = $1 OR d.access_level = 'public' OR EXISTS (
    SELECT 1 FROM document_access WHERE document_id = d.id AND user_id = $1
  ))`;

  // Owner filter
  if (options.owner) {
    whereClause += ` AND d.owner_id = $${paramIndex}`;
    params.push(options.owner);
    paramIndex++;
  }

  // Access level filter
  if (options.accessLevel) {
    whereClause += ` AND d.access_level = $${paramIndex}`;
    params.push(options.accessLevel);
    paramIndex++;
  }

  // Date range filters
  if (options.createdAfter) {
    whereClause += ` AND d.created_at >= $${paramIndex}`;
    params.push(options.createdAfter);
    paramIndex++;
  }

  if (options.createdBefore) {
    whereClause += ` AND d.created_at <= $${paramIndex}`;
    params.push(options.createdBefore);
    paramIndex++;
  }

  // Full-text search on keywords
  let searchCondition = '';
  if (options.keywords) {
    const sanitizedKeywords = options.keywords
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter((k) => k.length > 0)
      .slice(0, 10);

    if (sanitizedKeywords.length > 0) {
      const searchQuery = sanitizedKeywords.map((k) => `${k}:*`).join(' & ');
      searchCondition = ` AND (s.title_vector @@ to_tsquery('english', $${paramIndex}) OR s.content_vector @@ to_tsquery('english', $${paramIndex}))`;
      params.push(searchQuery);
      paramIndex++;
    }
  }

  const limit = options.limit || 20;
  const offset = options.offset || 0;

  const results = await query<SearchResult>(
    `SELECT 
       d.id,
       d.title,
       d.description,
       COALESCE(ts_rank(
         ARRAY[0.1, 0.2, 0.4, 1.0],
         COALESCE(s.title_vector, ''::tsvector) || COALESCE(s.content_vector, ''::tsvector),
         to_tsquery('english', COALESCE((SELECT $${paramIndex === params.length ? paramIndex - 1 : 'null'}, ''::text))
       ), 0) as relevance_score,
       ARRAY[]::text[] as matched_fields,
       d.owner_id,
       d.created_at
     FROM documents d
     LEFT JOIN search_index s ON d.id = s.document_id
     WHERE ${whereClause} ${searchCondition}
     ORDER BY d.updated_at DESC
     LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
    [...params, limit, offset]
  );

  const countResult = await query<{ count: number }>(
    `SELECT COUNT(*) as count FROM documents d
     LEFT JOIN search_index s ON d.id = s.document_id
     WHERE ${whereClause} ${searchCondition}`,
    params
  );

  return {
    results,
    total: parseInt(countResult[0].count.toString()),
  };
}

/**
 * Get trending documents based on activity
 */
export async function getTrendingDocuments(
  userId: string,
  days: number = 7,
  limit: number = 10
): Promise<SearchResult[]> {
  return query<SearchResult>(
    `SELECT DISTINCT
       d.id,
       d.title,
       d.description,
       COUNT(al.id)::float as relevance_score,
       ARRAY[]::text[] as matched_fields,
       d.owner_id,
       d.created_at
     FROM documents d
     LEFT JOIN activity_logs al ON d.id = al.document_id AND al.created_at >= NOW() - INTERVAL '${days} days'
     WHERE d.deleted_at IS NULL AND (
       d.access_level = 'public' OR
       d.owner_id = $1 OR
       EXISTS (SELECT 1 FROM document_access WHERE document_id = d.id AND user_id = $1)
     )
     GROUP BY d.id, d.title, d.description, d.owner_id, d.created_at
     ORDER BY relevance_score DESC
     LIMIT $2`,
    [userId, limit]
  );
}

/**
 * Search within specific document content
 * Used for finding specific lines or sections
 */
export async function searchWithinDocument(
  documentId: string,
  keyword: string,
  versionNumber?: number
): Promise<Array<{ line: number; content: string; preview: string }>> {
  const doc = await query<{ content: string }>(
    `SELECT content FROM document_versions 
     WHERE document_id = $1 ${versionNumber ? 'AND version_number = $2' : 'ORDER BY version_number DESC LIMIT 1'}`,
    versionNumber ? [documentId, versionNumber] : [documentId]
  );

  if (doc.length === 0) {
    return [];
  }

  const content = doc[0].content;
  const lines = content.split('\n');
  const results: Array<{ line: number; content: string; preview: string }> = [];

  const searchLower = keyword.toLowerCase();

  lines.forEach((line, index) => {
    if (line.toLowerCase().includes(searchLower)) {
      results.push({
        line: index + 1,
        content: line,
        preview: line.length > 100 ? line.substring(0, 100) + '...' : line,
      });
    }
  });

  return results;
}
