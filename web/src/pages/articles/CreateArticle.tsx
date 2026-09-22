// web/src/pages/articles/CreateArticle.tsx
import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { useQuery } from '@tanstack/react-query';

export default function CreateArticle() {
  const navigate = useNavigate();
  const { success, error: showError } = useToast();
  
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [summary, setSummary] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [docxFile, setDocxFile] = useState<File | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  // Fetch user's groups for dropdown
  const { data: userGroups, isLoading: loadingGroups } = useQuery({
    queryKey: ['user-groups'],
    queryFn: async () => {
      const res = await api.get('/users/me');
      return res.data.groups || [];
    }
  });

  // Auto-generate slug from title
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setTitle(value);
    // Generate simple slug from title
    if (!slug || slug === title.toLowerCase().replace(/\s+/g, '-')) {
      setSlug(value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        showError('Please select a .docx file');
        return;
      }
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        showError('File size must be less than 10MB');
        return;
      }
      setDocxFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedGroupId) {
      showError('Please select a group for this article');
      return;
    }

    setIsCreating(true);
    try {
      // Step 1: Create article metadata (no content yet)
      const createRes = await api.post('/articles', {
        title: title.trim(),
        slug: slug.trim(),
        summary: summary.trim(),
        groupId: selectedGroupId,
        status: 'draft'
      });

      const articleId = createRes.data.id;

      // Step 2: Upload DOCX if provided
      if (docxFile) {
        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', docxFile);

        const uploadRes = await api.post(
          `/articles/${articleId}/upload-docx`,
          formData,
          {
            headers: { 'Content-Type': 'multipart/form-data' },
            onUploadProgress: (progressEvent) => {
              const progress = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
              setUploadProgress(progress);
            }
          }
        );

        setIsUploading(false);
        setUploadProgress(100);
      }

      success(docxFile ? 'Article created and document uploaded!' : 'Article created successfully');
      setTimeout(() => {
        navigate(`/articles/${articleId}`);
      }, 1000);
    } catch (err: any) {
      showError(err.response?.data?.message || 'Failed to create article');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Create New Article</h1>
        <p className="text-gray-600 mt-2">
          Create a new article and optionally upload a DOCX document
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Article Metadata */}
        <div className="bg-white rounded-lg shadow p-6 space-y-4">
          <h2 className="text-xl font-semibold mb-4">Article Details</h2>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={handleTitleChange}
              required
              maxLength={500}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="Enter article title"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Slug (URL-friendly) *
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              required
              maxLength={500}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono text-sm"
              placeholder="article-title-here"
            />
            <p className="text-xs text-gray-500 mt-1">
              URL: /articles/{slug || '...'}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Summary (Optional)
            </label>
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={3}
              maxLength={1000}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="Brief description of this article"
            />
            <p className="text-xs text-gray-500 mt-1">
              Appears in search results and article listings
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Target Group *
            </label>
            <select
              value={selectedGroupId || ''}
              onChange={(e) => setSelectedGroupId(parseInt(e.target.value))}
              required
              disabled={loadingGroups}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">Select a group...</option>
              {userGroups && userGroups.map(group => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Only members of this group will see the article (unless explicit permissions are granted)
            </p>
          </div>
        </div>

        {/* DOCX Upload */}
        <div className="bg-white rounded-lg shadow p-6 space-y-4">
          <h2 className="text-xl font-semibold mb-4">Document Upload</h2>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Upload DOCX File (Optional)
            </label>
            <input
              type="file"
              accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleFileSelect}
              disabled={isUploading}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            {docxFile && (
              <p className="text-sm text-gray-600 mt-2">
                Selected: <strong>{docxFile.name}</strong> ({(docxFile.size / 1024).toFixed(1)} KB)
              </p>
            )}
            <p className="text-xs text-gray-500 mt-2">
              Max file size: 10MB • Supported format: .docx only
            </p>
          </div>

          {isUploading && (
            <div className="mt-4">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-purple-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-600 mt-2">
                Uploading... {uploadProgress}%
              </p>
            </div>
          )}

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
            <p className="text-sm text-blue-800">
              <strong>Note:</strong> Your DOCX file will be converted to HTML automatically.
              The original file is preserved for future edits and version control.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4">
          <button
            type="submit"
            disabled={isCreating}
            className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isCreating ? 'Creating...' : 'Create Article'}
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={isCreating}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}