// web/src/pages/articles/ArticleList.tsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/client';
import type { Article } from '../../api/types';
import { useAuthStore } from '../../stores/authStore';

export default function ArticleList() {
  const { user } = useAuthStore();
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');

  const { data: articles, isLoading, error } = useQuery({
    queryKey: ['articles', statusFilter, categoryFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (categoryFilter) params.append('category', categoryFilter);
      
      const res = await api.get(`/articles?${params.toString()}`);
      return res.data as Article[];
    },
  });

  const isAdmin = user?.role === 'admin';
  const isGlobalAdmin = user?.role === 'global_admin';

  if (isLoading) return <div className="p-8 text-center">Loading articles...</div>;
  if (error) return <div className="p-8 text-center text-red-600">Error loading articles</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Filters */}
      <div className="mb-6 flex gap-4">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border rounded-lg"
        >
          <option value="">All Status</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </select>
        
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-2 border rounded-lg"
        >
          <option value="">All Categories</option>
          <option value="Technical">Technical</option>
          <option value="Policy">Policy</option>
          <option value="How-to">How-to</option>
        </select>
        
        {(isGlobalAdmin || isAdmin) && (
          <Link
            to="/articles/new"
            className="ml-auto px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            New Article
          </Link>
        )}
      </div>

      {/* Article Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {articles?.map((article) => (
          <Link
            key={article.id}
            to={`/articles/${article.id}`}
            className="bg-white rounded-lg shadow border hover:shadow-lg transition-shadow p-6"
          >
            <div className="flex items-start justify-between mb-2">
              <h2 className="text-lg font-semibold text-gray-900 line-clamp-2">
                {article.title}
              </h2>
              <span
                className={`px-2 py-1 text-xs rounded-full ${
                  article.status === 'published'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-yellow-100 text-yellow-800'
                }`}
              >
                {article.status}
              </span>
            </div>
            
            {article.summary && (
              <p className="text-gray-600 text-sm mb-3 line-clamp-2">{article.summary}</p>
            )}
            
            <div className="flex items-center justify-between text-sm text-gray-500">
              <span>{article.category}</span>
              <span>{article.viewCount} views</span>
            </div>
          </Link>
        ))}
      </div>

      {(!articles || articles.length === 0) && (
        <div className="text-center py-12 text-gray-500">
          No articles found
        </div>
      )}
    </div>
  );
}