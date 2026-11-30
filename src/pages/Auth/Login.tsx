import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Cloud,
  Code,
} from 'lucide-react';

import { supabase } from '../../services/supabase/client';
import './Login.css';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    window.location.href = '/dashboard';
  };

  const handleSocialLogin = async (provider: 'google' | 'github') => {
    setError('');

    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (error) {
      setError(error.message);
    }
  };

  return (
    <main className="login-page">
      <div className="login-card">

        <div className="login-top">
          <Link to="/" className="login-brand">
            <span className="login-brand-icon">
              <Cloud size={22} />
            </span>
            <span>Cloudora</span>
          </Link>
        </div>

        <div className="login-heading">
          <h1>Sign in</h1>
        </div>

        <form className="login-form" onSubmit={handleLogin}>

          <div className="login-input-group">
            <label htmlFor="login-email">Email</label>

            <div className="login-input-wrapper">
              <Mail size={17} />
              <input
                id="login-email"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
          </div>

          <div className="login-input-group">
            <div className="login-password-heading">
              <label htmlFor="login-password">Password</label>
              <Link to="/forgot-password">Forgot password?</Link>
            </div>

            <div className="login-input-wrapper">
              <LockKeyhole size={17} />

              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />

              <button
                type="button"
                className="login-eye-button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <label className="login-remember">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
            />
            <span>Remember me</span>
          </label>

          {error && (
            <div className="login-error">{error}</div>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={loading}
          >
            <span>{loading ? 'Signing in...' : 'Sign in'}</span>
            {!loading && <ArrowRight size={18} />}
          </button>

        </form>

        <div className="login-divider">
          <span>OR</span>
        </div>

        <div className="login-social">
          <button
            type="button"
            className="login-social-button"
            onClick={() => handleSocialLogin('google')}
          >
            <svg viewBox="0 0 48 48" width="19" height="19">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 38.04 46.98 31.84 46.98 24.55Z" />
              <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19Z" />
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.9 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
            </svg>
            Google
          </button>

          <button
            type="button"
            className="login-social-button"
            onClick={() => handleSocialLogin('github')}
          >
            <Code size={19} />
            GitHub
          </button>
        </div>

        <div className="login-bottom">
          <span>New to Cloudora?</span>
          <Link to="/signup">
            Create account <ArrowRight size={14} />
          </Link>
        </div>

      </div>

      <div className="login-footer">
        <span>© 2026 Cloudora</span>
      </div>
    </main>
  );
}

export default Login;