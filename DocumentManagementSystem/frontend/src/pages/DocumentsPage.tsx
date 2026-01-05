/**
 * Documents List Component
 * Displays all documents accessible to the user
 */

import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { documentAPI } from '../services/api';
import { Link } from 'react-router-dom';

interface Document {
  id: string;
  title: string;
  description?: string;
  accessLevel: string;
  createdAt: string;
  updatedAt: string;
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { token } = useAuth();

  /**
   * Load documents on mount
   */
  useEffect(() => {
    const loadDocuments = async () => {
      if (!token) return;

      try {
        setIsLoading(true);
        const response = await documentAPI.list(token, 20, 0);

        if (response.error) {
          throw new Error(response.error);
        }

        setDocuments(response.documents || []);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load documents';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    loadDocuments();
  }, [token]);

  /**
   * Delete document
   */
  const handleDelete = async (docId: string) => {
    if (!token || !window.confirm('Delete this document?')) return;

    try {
      await documentAPI.delete(token, docId);
      setDocuments((docs) => docs.filter((d) => d.id !== docId));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete document';
      setError(message);
    }
  };

  if (isLoading) return <div className="loading">Loading documents...</div>;

  return (
    <div className="documents-container">
      <div className="header">
        <h1>My Documents</h1>
        <Link to="/documents/new" className="btn btn-primary">
          + New Document
        </Link>
      </div>

      {error && <div className="error-message">{error}</div>}

      {documents.length === 0 ? (
        <div className="empty-state">
          <p>No documents yet. Create your first document!</p>
          <Link to="/documents/new" className="btn btn-primary">
            Create Document
          </Link>
        </div>
      ) : (
        <div className="documents-grid">
          {documents.map((doc) => (
            <div key={doc.id} className="document-card">
              <div className="doc-header">
                <h3>{doc.title}</h3>
                <span className={`badge ${doc.accessLevel}`}>{doc.accessLevel}</span>
              </div>
              {doc.description && <p className="doc-description">{doc.description}</p>}
              <div className="doc-meta">
                <small>Updated: {new Date(doc.updatedAt).toLocaleDateString()}</small>
              </div>
              <div className="doc-actions">
                <Link to={`/documents/${doc.id}`} className="btn btn-sm btn-primary">
                  Edit
                </Link>
                <button
                  onClick={() => handleDelete(doc.id)}
                  className="btn btn-sm btn-danger"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
