/**
 * Database schema initialization
 * Creates all necessary tables and indexes for the system
 */

import { pool } from './connection.js';

/**
 * Initialize database schema
 * Idempotent - safe to run multiple times
 */
export async function initializeSchema(): Promise<void> {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        avatar_url VARCHAR(500),
        role VARCHAR(50) NOT NULL DEFAULT 'user',
        is_active BOOLEAN DEFAULT true,
        last_login TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);
    `);

    // Documents table
    await client.query(`
      CREATE TABLE IF NOT EXISTS documents (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(500) NOT NULL,
        description TEXT,
        content_hash VARCHAR(64),
        file_type VARCHAR(50),
        file_size BIGINT,
        access_level VARCHAR(50) NOT NULL DEFAULT 'private',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_documents_owner_id ON documents(owner_id);
      CREATE INDEX IF NOT EXISTS idx_documents_created_at ON documents(created_at);
      CREATE INDEX IF NOT EXISTS idx_documents_deleted_at ON documents(deleted_at);
      CREATE INDEX IF NOT EXISTS idx_documents_access_level ON documents(access_level);
    `);

    // Document content with versioning
    await client.query(`
      CREATE TABLE IF NOT EXISTS document_versions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        version_number INTEGER NOT NULL,
        content TEXT NOT NULL,
        content_hash VARCHAR(64) NOT NULL,
        author_id UUID NOT NULL REFERENCES users(id),
        change_summary VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(document_id, version_number)
      );
      CREATE INDEX IF NOT EXISTS idx_doc_versions_document_id ON document_versions(document_id);
      CREATE INDEX IF NOT EXISTS idx_doc_versions_author_id ON document_versions(author_id);
    `);

    // Access control - fine-grained permissions
    await client.query(`
      CREATE TABLE IF NOT EXISTS document_access (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        permission VARCHAR(50) NOT NULL DEFAULT 'view',
        granted_by UUID REFERENCES users(id),
        granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(document_id, user_id)
      );
      CREATE INDEX IF NOT EXISTS idx_doc_access_document_id ON document_access(document_id);
      CREATE INDEX IF NOT EXISTS idx_doc_access_user_id ON document_access(user_id);
    `);

    // Comments and collaboration
    await client.query(`
      CREATE TABLE IF NOT EXISTS comments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        author_id UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
        content TEXT NOT NULL,
        line_number INTEGER,
        resolved BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_comments_document_id ON comments(document_id);
      CREATE INDEX IF NOT EXISTS idx_comments_author_id ON comments(author_id);
    `);

    // Search index table for full-text search optimization
    await client.query(`
      CREATE TABLE IF NOT EXISTS search_index (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        title_vector TSVECTOR,
        content_vector TSVECTOR,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(document_id)
      );
      CREATE INDEX IF NOT EXISTS idx_search_title ON search_index USING GIN(title_vector);
      CREATE INDEX IF NOT EXISTS idx_search_content ON search_index USING GIN(content_vector);
    `);

    // Activity logs for audit trail
    await client.query(`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
        action VARCHAR(50) NOT NULL,
        details JSONB,
        ip_address VARCHAR(45),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_activity_user_id ON activity_logs(user_id);
      CREATE INDEX IF NOT EXISTS idx_activity_document_id ON activity_logs(document_id);
      CREATE INDEX IF NOT EXISTS idx_activity_created_at ON activity_logs(created_at);
    `);

    // Notifications for real-time updates
    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
        document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
        type VARCHAR(50) NOT NULL,
        content TEXT,
        is_read BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
      CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
    `);

    await client.query('COMMIT');
    console.log('✓ Database schema initialized successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('✗ Failed to initialize schema:', error);
    throw error;
  } finally {
    client.release();
  }
}
