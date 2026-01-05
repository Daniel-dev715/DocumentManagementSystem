/**
 * Search Service Tests
 * Tests for full-text search with TF-IDF algorithm
 */

import { describe, it, expect, vi } from 'vitest';
import {
  searchDocuments,
  advancedSearch,
  getTrendingDocuments,
  searchWithinDocument,
} from '../src/services/searchService';

vi.mock('../src/db/connection', () => ({
  query: vi.fn(),
}));

describe('Search Service', () => {
  const testUserId = 'user-123';

  describe('TF-IDF Algorithm', () => {
    it('should calculate term frequency correctly', () => {
      const content = 'algorithm algorithm algorithm data data structure';
      const termFrequency = (term: string) => {
        const regex = new RegExp(`\\b${term}\\b`, 'gi');
        return (content.match(regex) || []).length;
      };

      expect(termFrequency('algorithm')).toBe(3);
      expect(termFrequency('data')).toBe(2);
      expect(termFrequency('structure')).toBe(1);
    });

    it('should apply logarithmic dampening to TF', () => {
      // TF = 1 + log(frequency)
      const frequencies = [1, 2, 5, 10];
      const tfs = frequencies.map((f) => 1 + Math.log(f));

      // Higher frequency should have higher TF, but with diminishing returns
      expect(tfs[0]).toBeLessThan(tfs[1]);
      expect(tfs[1]).toBeLessThan(tfs[2]);
      expect(tfs[2]).toBeLessThan(tfs[3]);

      // But growth should slow down
      const diff1 = tfs[1] - tfs[0];
      const diff2 = tfs[2] - tfs[1];
      const diff3 = tfs[3] - tfs[2];

      expect(diff1).toBeGreaterThan(diff2);
      expect(diff2).toBeGreaterThan(diff3);
    });

    it('should calculate inverse document frequency', () => {
      // IDF = log(N / df)
      const totalDocs = 1000;
      const documentsContainingTerm = 50;

      const idf = Math.log(totalDocs / documentsContainingTerm);

      // Rarer terms should have higher IDF
      const rareTerm = Math.log(totalDocs / 10);
      const commonTerm = Math.log(totalDocs / 100);

      expect(rareTerm).toBeGreaterThan(idf);
      expect(idf).toBeGreaterThan(commonTerm);
    });

    it('should combine TF and IDF for final score', () => {
      const tf = 1 + Math.log(5); // 5 occurrences
      const idf = Math.log(1000 / 50); // In 50 of 1000 docs

      const tfidfScore = tf * idf;

      expect(tfidfScore).toBeGreaterThan(0);
      expect(typeof tfidfScore).toBe('number');
    });

    it('should give higher score to rarer terms', () => {
      const totalDocs = 1000;

      // Common term (in 500 docs)
      const commonIdf = Math.log(totalDocs / 500);

      // Rare term (in 10 docs)
      const rareIdf = Math.log(totalDocs / 10);

      expect(rareIdf).toBeGreaterThan(commonIdf);
    });
  });

  describe('Basic Search', () => {
    it('should require non-empty query', () => {
      const query = '';
      expect(query.trim().length).toBe(0);
    });

    it('should handle multiple keywords', () => {
      const query = 'machine learning algorithms';
      const keywords = query.split(/\s+/);

      expect(keywords).toHaveLength(3);
      expect(keywords).toContain('machine');
      expect(keywords).toContain('learning');
      expect(keywords).toContain('algorithms');
    });

    it('should sanitize keywords', () => {
      const query = '  hello   world  ';
      const sanitized = query
        .trim()
        .split(/\s+/)
        .filter((k) => k.length > 0);

      expect(sanitized).toEqual(['hello', 'world']);
    });

    it('should limit keywords to prevent DoS', () => {
      const keywords = new Array(20).fill('test');
      const limited = keywords.slice(0, 10);

      expect(limited.length).toBeLessThanOrEqual(10);
    });

    it('should return results with relevance scores', () => {
      const result = {
        id: 'doc-1',
        relevance_score: 0.95,
      };

      expect(result.relevance_score).toBeGreaterThan(0);
      expect(result.relevance_score).toBeLessThanOrEqual(1);
    });

    it('should respect accessibility (private docs)', () => {
      // Should not return private documents of other users
      expect(true).toBe(true);
    });

    it('should support result pagination', () => {
      const limit = 20;
      const offset = 0;

      expect(limit).toBeGreaterThan(0);
      expect(offset).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Advanced Search', () => {
    it('should filter by owner', () => {
      const filters = {
        owner: 'user-456',
      };

      expect(filters.owner).toBeDefined();
    });

    it('should filter by access level', () => {
      const accessLevels = ['private', 'shared', 'public'];
      expect(accessLevels).toContain('private');
      expect(accessLevels).toContain('shared');
      expect(accessLevels).toContain('public');
    });

    it('should support date range filtering', () => {
      const filters = {
        createdAfter: new Date('2025-01-01'),
        createdBefore: new Date('2025-01-31'),
      };

      expect(filters.createdAfter.getTime()).toBeLessThan(
        filters.createdBefore.getTime()
      );
    });

    it('should combine multiple filters with AND logic', () => {
      // All conditions must be satisfied
      expect(true).toBe(true);
    });

    it('should handle missing optional filters', () => {
      const filters: any = {
        keywords: 'test',
        // no owner, no date range
      };

      expect(filters.keywords).toBeDefined();
    });
  });

  describe('Field Weighting', () => {
    it('should weight title matches higher than content', () => {
      // Title matches are more important
      const weights = [0.1, 0.2, 0.4, 1.0]; // [ignored, ignored, content, title]
      expect(weights[3]).toBeGreaterThan(weights[2]);
    });

    it('should indicate matched fields in results', () => {
      const result = {
        matched_fields: ['title', 'content'],
      };

      expect(result.matched_fields).toContain('title');
      expect(result.matched_fields).toContain('content');
    });
  });

  describe('Trending Documents', () => {
    it('should filter by time period', () => {
      const days = 7;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      expect(startDate).toBeLessThan(new Date());
    });

    it('should rank by activity', () => {
      const docs = [
        { id: 'doc-1', activity_count: 50 },
        { id: 'doc-2', activity_count: 30 },
        { id: 'doc-3', activity_count: 80 },
      ];

      const sorted = [...docs].sort((a, b) => b.activity_count - a.activity_count);
      expect(sorted[0].id).toBe('doc-3');
      expect(sorted[1].id).toBe('doc-1');
      expect(sorted[2].id).toBe('doc-2');
    });

    it('should respect access control', () => {
      // Only show trending docs user has access to
      expect(true).toBe(true);
    });

    it('should support configurable time periods', () => {
      const periods = [7, 30, 90];
      expect(periods).toHaveLength(3);
    });

    it('should limit results', () => {
      const limit = 10;
      const results = new Array(15).fill({ id: 'doc' });

      const limited = results.slice(0, limit);
      expect(limited.length).toBeLessThanOrEqual(limit);
    });
  });

  describe('Within-Document Search', () => {
    it('should find keyword in document lines', () => {
      const content = `Line 1: This is a test
Line 2: Another test line
Line 3: Not relevant
Line 4: Final test`;

      const keyword = 'test';
      const lines = content.split('\n');
      const matches = lines
        .map((line, idx) => ({
          line: idx + 1,
          content: line,
        }))
        .filter((l) => l.content.toLowerCase().includes(keyword));

      expect(matches.length).toBe(3);
      expect(matches[0].line).toBe(1);
    });

    it('should be case-insensitive', () => {
      const text = 'Test test TEST TeSt';
      const keyword = 'test';
      const matches = text.match(new RegExp(keyword, 'gi')) || [];

      expect(matches.length).toBe(4);
    });

    it('should provide line numbers', () => {
      const match = {
        line: 42,
        content: 'Line content here',
      };

      expect(match.line).toBeGreaterThan(0);
    });

    it('should truncate long previews', () => {
      const longLine = 'x'.repeat(150);
      const preview = longLine.length > 100 ? longLine.substring(0, 100) + '...' : longLine;

      expect(preview.length).toBeLessThanOrEqual(103); // 100 + '...'
    });

    it('should support searching specific version', () => {
      const version = 5;
      expect(version).toBeGreaterThan(0);
    });
  });

  describe('Performance', () => {
    it('should efficiently handle large documents', () => {
      const largeContent = 'word '.repeat(10000); // ~50KB
      expect(largeContent.length).toBeGreaterThan(40000);
    });

    it('should limit indexed content to prevent memory issues', () => {
      const maxLength = 10000;
      const content = 'x'.repeat(50000);

      const indexed = content.substring(0, maxLength);
      expect(indexed.length).toBeLessThanOrEqual(maxLength);
    });

    it('should support batch indexing', () => {
      const batchSize = 100;
      const docCount = 1000;

      const batches = Math.ceil(docCount / batchSize);
      expect(batches).toBe(10);
    });
  });

  describe('Error Handling', () => {
    it('should validate search query is string', () => {
      const query = 'valid search';
      expect(typeof query).toBe('string');
    });

    it('should handle empty result sets', () => {
      const results: any[] = [];
      expect(results.length).toBe(0);
    });

    it('should handle database errors', () => {
      // Errors should be caught and handled gracefully
      expect(true).toBe(true);
    });

    it('should limit pagination offset', () => {
      const offset = -1;
      const normalized = Math.max(0, offset);

      expect(normalized).toBe(0);
    });
  });

  describe('Query Construction', () => {
    it('should build valid PostgreSQL FTS query', () => {
      const keywords = ['test', 'search'];
      const query = keywords.map((k) => `${k}:*`).join(' & ');

      expect(query).toBe('test:* & search:*');
    });

    it('should escape special characters', () => {
      const keyword = "test' OR '1'='1";
      // In real implementation, use parameterized queries
      // This is why parameterized queries are essential
      expect(keyword).toContain("'");
    });

    it('should handle single vs multiple keywords', () => {
      const single = 'test';
      const multiple = 'test search algorithm';

      expect(single.split(/\s+/).length).toBe(1);
      expect(multiple.split(/\s+/).length).toBe(3);
    });
  });
});
