// web/src/pages/articles/CreateArticle.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { useAuthStore } from '../../stores/authStore';

export default function CreateArticle() {
  const navigate = useNavigate();
  const { success, error: showError } = useToast();
  const { user } = useAuthStore();  // ✅ Get user with groups from store

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [summary, setSummary] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [docxFile, setDocxFile] = useState<File | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  // Auto-generate slug from title
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setTitle(value);
    if (!slug || slug === generateSlug(title)) {
      setSlug(generateSlug(value));
    }
  };

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .slice(0, 100);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        showError('Please select a .docx file');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        showError('File size must be less than 10MB');
        return;
      }
      setDocxFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!docxFile) {
      showError('Please upload a DOCX document');
      return;
    }
    
    if (!selectedGroupId) {
      showError('Please select a group for this article');
      return;
    }

    setIsCreating(true);
    try {
      // Step 1: Create article metadata FIRST
      const createRes = await api.post('/articles', {
        title: title.trim(),
        slug: slug.trim(),
        summary: summary.trim(),
        groupId: selectedGroupId,
        status: 'draft'
      });

      const articleId = createRes.data.id;

      // Step 2: Upload DOCX to THAT article
      setIsUploading(true);
      const formData = new FormData();
      
      formData.append('documentFile', docxFile);

      await api.post(
        `/articles/${articleId}/upload`,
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

      success('Article created successfully!');
      setTimeout(() => {
        navigate(`/articles/${articleId}`);
      }, 1000);
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.response?.data?.errors;
      if (err.response?.status === 409) {
        showError(errorMsg || 'An article with this slug already exists');
      } else {
        showError(Array.isArray(errorMsg) ? errorMsg.join('\n') : errorMsg || 'Failed to create article');
      }
    } finally {
      setIsCreating(false);
    }
  };

  const userGroups = user?.groups ?? [];

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Create New Article</h1>
        <p className="text-gray-600 mt-2">
          Upload a DOCX document to create a new article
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
              Slug (URL) *
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              required
              maxLength={500}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono text-sm"
              placeholder="auto-generated-from-title"
            />
            <p className="text-xs text-gray-500 mt-1">
              Automatically generated from title, but you can customize it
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
              placeholder="Brief description for search results"
            />
          </div>

          {/* ✅ Group selection - uses user.groups from authStore */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Target Group *
            </label>
            <select
              value={selectedGroupId || ''}
              onChange={(e) => setSelectedGroupId(parseInt(e.target.value))}
              required
              disabled={userGroups.length === 0}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">Select your group...</option>
              {userGroups.map(group => (
                <option key={group.id} value={group.id}>
                  {group.name} {group.isPrimary && '(Primary)'}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Only members of this group will see the article
            </p>
            {userGroups.length === 0 && (
              <p className="text-xs text-red-600 mt-1">
                You are not a member of any groups. Contact an admin to be added.
              </p>
            )}
          </div>
        </div>

        {/* DOCX Upload - REQUIRED */}
        <div className="bg-white rounded-lg shadow p-6 space-y-4">
          <h2 className="text-xl font-semibold mb-4">Document Upload *</h2>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Upload DOCX File *
            </label>
            <input
              type="file"
              accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleFileSelect}
              disabled={isUploading}
              required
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
              The original file is preserved for version control.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4">
          <button
            type="submit"
            disabled={isCreating || !user || userGroups.length === 0}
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