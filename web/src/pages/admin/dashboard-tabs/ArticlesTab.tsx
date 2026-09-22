// web/src/pages/admin/dashboard-tabs/ArticlesTab.tsx
import { useState, useEffect, useCallback } from 'react';
import api from '../../../api/client';
import type { Article } from '../../../api/types';
import { useToast } from '../../../contexts/ToastContext';

interface ArticlesTabProps {
  groupId: number;
  onSuccess?: () => void;
  onError?: (msg: string) => void;
  onViewPermissions?: (articleId: number) => void;
}

export default function ArticlesTab({ groupId, onSuccess, onError, onViewPermissions }: ArticlesTabProps) {
  const { success, error: showError } = useToast();
  const [articles, setArticles] = useState<Article[]>([]);
  const [filter, setFilter] = useState<'all' | 'draft' | 'published'>('all');

  const fetchArticles = useCallback(async () => {
    try {
      const res = await api.get(`/articles/by-group/${groupId}`);
      setArticles(res.data);
    } catch (err: any) {
      onError?.(`Failed to load articles: ${err.response?.data?.message || err.message}`);
    }
  }, [groupId, onError]);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  const handleApprove = async (articleId: number) => {
    try {
      await api.patch(`/articles/${articleId}/publish`);
      success('Article approved and published');
      fetchArticles();
      onSuccess?.();
    } catch (err: any) {
      onError?.(`Failed to approve article: ${err.response?.data?.message || err.message}`);
    }
  };

  const filteredArticles = articles.filter(a =>
    filter === 'all' ? true : a.status === filter
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Group Articles</h2>
        <div className="flex gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as 'all' | 'draft' | 'published')}
            className="border border-gray-300 rounded px-3 py-2"
          >
            <option value="all">All Articles</option>
            <option value="draft">Drafts</option>
            <option value="published">Published</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow border">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Title</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Status</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Author</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Updated</th>
              <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredArticles.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                  No articles found for this group.
                </td>
              </tr>
            ) : (
              filteredArticles.map((article) => (
                <tr key={article.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="font-medium">{article.title}</div>
                    <div className="text-sm text-gray-500">{article.slug}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 text-xs rounded-full ${
                        article.status === 'published'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {article.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    Author #{article.authorId}
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {new Date(article.updatedAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      {article.status === 'draft' && (
                        <button
                          onClick={() => handleApprove(article.id)}
                          className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700"
                        >
                          Approve
                        </button>
                      )}
                      <a
                        href={`/articles/${article.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100"
                      >
                        View
                      </a>
                      <button
                        onClick={() => onViewPermissions?.(article.id)}
                        className="px-3 py-1 text-sm border border-purple-300 text-purple-600 rounded hover:bg-purple-50"
                      >
                        Permissions
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}