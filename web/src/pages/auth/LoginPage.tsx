// web/src/pages/auth/login.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { useAuthStore } from '../../stores/authStore';
import PasswordInput from '../../components/ui/PasswordInput';
import { useRef } from 'react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  
  const navigate = useNavigate();
  const { setAuth, setUser } = useAuthStore();

  const handleSubmit = async (e: React.BaseSyntheticEvent<Event>) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await api.post('/auth/login', { email, password });
      const { token } = res.data;
      
      localStorage.setItem('token', token);
      
      // Fetch current user
      const userRes = await api.get('/auth/me');
      const userData = userRes.data;
      
      setAuth(token);
      setUser(userData);
      
      navigate('/articles');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed');
      setPassword('');
      passwordRef.current?.focus();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow-md">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-purple-600">Knowledge Base</h1>
          <p className="mt-2 text-gray-600">Sign in to access your articles</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}
          
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
            />
          </div>
          
          {/* Use PasswordInput component */}
          <PasswordInput
            label="Password"
            value={password}
            onChange={setPassword}
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
          >
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>
      </div>
    </div>
  );
}