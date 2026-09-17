// web/src/components/layout/Header.tsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/client';
import type { Article } from '../../api/types';

export default function Header() {
  const { user, logout } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  // Debug log to check user data
  console.log('Header user:', user);

  const { data: searchResults } = useQuery({
    queryKey: ['search', searchQuery],
    queryFn: async () => {
      if (!searchQuery.trim()) return [];
      const res = await api.get(`/search/autocomplete?q=${encodeURIComponent(searchQuery)}`);
      return res.data as Article[];
    },
    enabled: searchQuery.trim().length >= 2,
    staleTime: 30000,
  });

  const isAdmin = user?.role === 'admin';
  const isGlobalAdmin = user?.role === 'global_admin';

  console.log('Admin check - isAdmin:', isAdmin, 'isGlobalAdmin:', isGlobalAdmin);

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo & Nav */}
          <div className="flex items-center">
            <Link to="/articles" className="text-xl font-bold text-purple-600">
              Knowledge Base
            </Link>
            
            {(isAdmin || isGlobalAdmin) && (
              <nav className="ml-8 flex space-x-4">
                {isGlobalAdmin && (
                  <Link
                    to="/admin/global"
                    className="text-gray-600 hover:text-purple-600 px-3 py-2 rounded-md text-sm font-medium"
                  >
                    Global Admin
                  </Link>
                )}
                {isAdmin && (
                  <Link
                    to="/admin/group"
                    className="text-gray-600 hover:text-purple-600 px-3 py-2 rounded-md text-sm font-medium"
                  >
                    Group Admin
                  </Link>
                )}
              </nav>
            )}
          </div>

          {/* Right: Search + User Menu */}
          <div className="flex items-center space-x-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search articles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64 pl-4 pr-10 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              
              {searchQuery && (searchResults || []).length > 0 && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border z-50 max-h-96 overflow-y-auto">
                  <ul>
                    {searchResults.map((article) => (
                      <li key={article.id}>
                        <Link
                          to={`/articles/${article.id}`}
                          onClick={() => setSearchQuery('')}
                          className="block px-4 py-3 hover:bg-purple-50"
                        >
                          <div className="font-medium">{article.title}</div>
                          {article.summary && (
                            <div className="text-sm text-gray-500 truncate">
                              {article.summary}
                            </div>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="relative group">
              <button className="flex items-center space-x-2 text-gray-700 hover:text-purple-600">
                <span className="text-sm font-medium">{user?.name}</span>
                <span className="px-2 py-0.5 text-xs rounded-full bg-purple-100 text-purple-800">
                  {user?.role}
                </span>
              </button>
              
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border hidden group-hover:block">
                <button
                  onClick={logout}
                  className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}