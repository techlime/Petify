import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Shield,
  User,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  PawPrint,
} from 'lucide-react';
import { loginAdmin } from '@/lib/db';
import { adminLoginSchema } from '@/lib/validation';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const result = adminLoginSchema.safeParse({ username, password });
    if (!result.success) {
      setError(result.error.issues[0]?.message || 'Please fill in all fields');
      return;
    }

    setIsSubmitting(true);

    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 600));

    const success = loginAdmin(username, password);
    if (success) {
      navigate('/admin/dashboard');
    } else {
      setError('Invalid credentials');
    }

    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-[var(--teal-50)] flex items-center justify-center px-4">
      {/* Back to home link */}
      <button
        onClick={() => navigate('/')}
        className="fixed top-4 left-4 flex items-center gap-2 text-sm font-medium text-[var(--sage-500)] hover:text-[var(--teal-600)] transition-colors duration-150"
      >
        <PawPrint className="w-4 h-4" />
        Back to Booking
      </button>

      <div className="bg-white rounded-[20px] shadow-[0_8px_24px_rgba(45,51,40,0.12)] w-full max-w-[400px] p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-[var(--teal-50)] flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-[var(--teal-500)]" />
          </div>
          <h1 className="text-[28px] font-bold text-[var(--sage-900)]">
            Admin Portal
          </h1>
          <p className="text-sm text-[var(--sage-500)] mt-1">
            Pawfect Care Clinic
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Username */}
          <div>
            <label className="block text-sm font-medium text-[var(--sage-700)] mb-1.5">
              Username
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--sage-500)]" />
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setError('');
                }}
                placeholder="admin"
                className="w-full bg-[var(--sage-50)] border border-[var(--sage-200)] rounded-[10px] pl-10 pr-4 py-3 text-sm text-[var(--sage-900)] placeholder:text-[var(--sage-500)]/50 focus:outline-none focus:border-[var(--teal-500)] focus:ring-2 focus:ring-[var(--teal-100)] transition-all duration-150"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-[var(--sage-700)] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--sage-500)]" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="••••••••"
                className="w-full bg-[var(--sage-50)] border border-[var(--sage-200)] rounded-[10px] pl-10 pr-10 py-3 text-sm text-[var(--sage-900)] placeholder:text-[var(--sage-500)]/50 focus:outline-none focus:border-[var(--teal-500)] focus:ring-2 focus:ring-[var(--teal-100)] transition-all duration-150"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--sage-500)] hover:text-[var(--sage-700)] transition-colors duration-150"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-[var(--red-50)] border border-[var(--red-400)] rounded-[10px] px-4 py-3 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[var(--red-500)] flex-shrink-0" />
              <span className="text-sm font-medium text-[var(--red-500)]">{error}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[var(--teal-500)] hover:bg-[var(--teal-600)] disabled:opacity-70 disabled:cursor-not-allowed text-white text-sm font-semibold py-3 rounded-[10px] transition-all duration-150 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        {/* Demo Credentials Hint */}
        <p className="text-xs text-[var(--sage-500)] text-center mt-6 italic">
          Demo: admin / password123
        </p>
      </div>
    </div>
  );
}
