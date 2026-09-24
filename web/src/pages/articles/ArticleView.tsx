// web/src/pages/articles/ArticleView.tsx
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/client';
import type { Article } from '../../api/types';

export default function ArticleView() {
  const { id } = useParams<{ id: string }>();
  const [htmlContent, setHtmlContent] = useState<string>('');

  const { data: article, isLoading, error, refetch } = useQuery({
    queryKey: ['article', id],
    queryFn: async () => {
      const res = await api.get(`/articles/${id}`);
      return res.data as Article;
    },
    enabled: !!id,
  });

  useEffect(() => {
    if (article?.htmlContentCache) {
      setHtmlContent(article.htmlContentCache);
    }
  }, [article]);

  if (isLoading) return <div className="p-8 text-center">Loading article...</div>;
  if (error) return <div className="p-8 text-center text-red-600">Error loading article</div>;
  if (!article) return <div className="p-8 text-center">Article not found</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Link
        to="/articles"
        className="inline-flex items-center text-purple-600 hover:text-purple-700 mb-6"
      >
        ← Back to Articles
      </Link>

      <article className="bg-white rounded-lg shadow border p-8">
        <header className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{article.title}</h1>
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full">
              {article.status}
            </span>
            <span>{article.category}</span>
            <span>v{article.version}</span>
            <span>{article.viewCount} views</span>
          </div>
        </header>

        {article.summary && (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <p className="text-gray-700 italic">{article.summary}</p>
          </div>
        )}

        <div
          className="article-content"
          style={{ 
            fontFamily: 'inherit',
            lineHeight: '1.6',
            color: '#333'
          }}
          dangerouslySetInnerHTML={{ __html: htmlContent || '<p>No content available</p>' }}
        />

        <footer className="mt-8 pt-6 border-t text-sm text-gray-500">
          <div>Created: {new Date(article.createdAt).toLocaleDateString()}</div>
          <div>Last updated: {new Date(article.updatedAt).toLocaleDateString()}</div>
          <div>Author ID: {article.authorId}</div>
        </footer>
      </article>
    </div>
  );
}