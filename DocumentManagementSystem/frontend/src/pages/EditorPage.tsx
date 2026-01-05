/**
 * Document Editor Component
 * Real-time collaborative document editing
 */

import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { documentAPI, CollaborationService } from '../services/api';
import { v4 as uuidv4 } from 'uuid';

interface DocumentData {
  id: string;
  title: string;
  content: string;
  currentVersion: number;
}

export default function EditorPage() {
  const { id } = useParams<{ id: string }>();
  const [document, setDocument] = useState<DocumentData | null>(null);
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeUsers, setActiveUsers] = useState<string[]>([]);
  const { token } = useAuth();
  const [collaboration, setCollaboration] = useState<CollaborationService | null>(null);

  /**
   * Load document on mount
   */
  useEffect(() => {
    const loadDocument = async () => {
      if (!token || !id) return;

      try {
        setIsLoading(true);
        const response = await documentAPI.get(token, id);

        if (response.error) {
          throw new Error(response.error);
        }

        const { document: doc } = response;
        setDocument(doc);
        setTitle(doc.title);
        setContent(doc.content);

        // Connect to collaboration server
        const collab = new CollaborationService(token);
        await collab.connect(id, handleRemoteMessage);
        setCollaboration(collab);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load document';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    loadDocument();

    return () => {
      collaboration?.disconnect();
    };
  }, [token, id]);

  /**
   * Handle messages from collaboration server
   */
  const handleRemoteMessage = (message: any) => {
    switch (message.type) {
      case 'remote-edit':
        handleRemoteEdit(message);
        break;
      case 'cursor-position':
        // Update cursor display
        break;
      case 'user-joined':
        setActiveUsers((users) => [...new Set([...users, message.userId])]);
        break;
      case 'user-left':
        setActiveUsers((users) => users.filter((u) => u !== message.userId));
        break;
    }
  };

  /**
   * Apply remote edit to local content
   */
  const handleRemoteEdit = (message: any) => {
    const { operation } = message;

    switch (operation.type) {
      case 'insert':
        setContent((prev) =>
          prev.slice(0, operation.index) + operation.content + prev.slice(operation.index)
        );
        break;
      case 'delete':
        setContent((prev) =>
          prev.slice(0, operation.index) + prev.slice(operation.index + operation.content.length)
        );
        break;
    }
  };

  /**
   * Handle local content change
   */
  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    const oldContent = content;

    // Detect change type
    if (newContent.length > oldContent.length) {
      // Insert operation
      const inserted = newContent.substring(0, e.currentTarget.selectionStart);
      const insertIndex = oldContent.indexOf(inserted) + inserted.length;
      const insertedText = newContent.substring(insertIndex, e.currentTarget.selectionStart);

      collaboration?.sendEdit('insert', insertIndex, insertedText, uuidv4());
    } else if (newContent.length < oldContent.length) {
      // Delete operation
      const deleteIndex = newContent.length;
      const deletedText = oldContent.substring(deleteIndex);

      collaboration?.sendEdit('delete', deleteIndex, deletedText, uuidv4());
    }

    setContent(newContent);
  };

  /**
   * Save document
   */
  const handleSave = async () => {
    if (!token || !id) return;

    try {
      setIsSaving(true);
      const response = await documentAPI.update(token, id, {
        content,
        changeSummary: `Updated by user`,
      });

      if (response.error) {
        throw new Error(response.error);
      }

      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save document';
      setError(message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <div className="loading">Loading document...</div>;
  if (!document) return <div className="error">Document not found</div>;

  return (
    <div className="editor-container">
      <div className="editor-header">
        <div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="editor-title"
            placeholder="Document title"
          />
          <small className="version-info">Version {document.currentVersion}</small>
        </div>
        <div className="header-actions">
          {activeUsers.length > 0 && (
            <span className="active-users">{activeUsers.length} online</span>
          )}
          <button onClick={handleSave} disabled={isSaving} className="btn btn-primary">
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <textarea
        value={content}
        onChange={handleContentChange}
        className="editor-textarea"
        placeholder="Start typing..."
      />

      <div className="editor-footer">
        <small>{content.length} characters</small>
      </div>
    </div>
  );
}
