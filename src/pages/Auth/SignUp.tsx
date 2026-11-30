
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../services/supabase/client';

import './SignUp.css';

function SignUp() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSignUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError('');
    setSuccess('');

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      setError('Please enter your full name.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setError('Password must contain at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: cleanName,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setError(error.message);
        return;
      }

      if (data.session) {
        setSuccess('Account created successfully! Redirecting...');
        window.location.assign('/dashboard');
        return;
      }

      setSuccess(
        'Account created! Please check your email and click the verification link to activate your account.'
      );
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleOAuth(provider: 'google' | 'github') {
    setError('');
    setSuccess('');
    setOauthLoading(provider);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setError(error.message);
        setOauthLoading('');
      }
    } catch {
      setError('Unable to connect. Please try again.');
      setOauthLoading('');
    }
  }

  return (
    <main className="signup-page">
      <div className="signup-card">

        {/* Brand */}
        <Link to="/dashboard" className="signup-brand">
          <span className="brand-icon">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M7 18H17C19.2 18 21 16.2 21 14C21 11.9 19.4 10.2 17.3 10C16.6 7.7 14.5 6 12 6C8.9 6 6.4 8.4 6.1 11.5C4.3 11.9 3 13.4 3 15.2C3 16.8 4.8 18 7 18Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span>Cloudora</span>
        </Link>

        {/* Heading */}
        <div className="signup-heading">
          <h1>Create your account</h1>
          <p>Set up your personal cloud storage in seconds.</p>
        </div>

        {/* Social Login */}
        <div className="social-buttons">
          <button
            type="button"
            className="social-button"
            onClick={() => handleOAuth('google')}
            disabled={loading || !!oauthLoading}
          >
            <svg viewBox="0 0 24 24">
              <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.52h3.23c1.89-1.74 2.99-4.3 2.99-7.37Z" />
              <path fill="#34A853" d="M12 22c2.7 0 4.97-.9 6.63-2.4l-3.23-2.52c-.9.6-2.04.96-3.4.96-2.6 0-4.8-1.76-5.59-4.13H3.07v2.6A10 10 0 0 0 12 22Z" />
              <path fill="#FBBC05" d="M6.41 13.91a6 6 0 0 1 0-3.82V7.49H3.07a10 10 0 0 0 0 9.02l3.34-2.6Z" />
              <path fill="#EA4335" d="M12 5.96c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.97 2.97 14.7 2 12 2a10 10 0 0 0-8.93 5.49l3.34 2.6C7.2 7.72 9.4 5.96 12 5.96Z" />
            </svg>
            {oauthLoading === 'google' ? 'Connecting...' : 'Google'}
          </button>

          <button
            type="button"
            className="social-button"
            onClick={() => handleOAuth('github')}
            disabled={loading || !!oauthLoading}
          >
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.53v-2.07c-3.1.67-3.76-1.32-3.76-1.32-.5-1.29-1.24-1.63-1.24-1.63-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15.99 1.7 2.6 1.21 3.23.92.1-.72.39-1.21.71-1.49-2.48-.28-5.09-1.24-5.09-5.51 0-1.22.44-2.21 1.15-2.99-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.11-1.44 3.05-1.14 3.05-1.14.61 1.54.23 2.68.11 2.96.72.78 1.15 1.77 1.15 2.99 0 4.28-2.61 5.22-5.1 5.5.4.35.75 1.02.75 2.06V22c0 .29.2.63.76.52A11.1 11.1 0 0 0 12 .9Z" />
            </svg>
            {oauthLoading === 'github' ? 'Connecting...' : 'GitHub'}
          </button>
        </div>

        {/* Divider */}
        <div className="signup-divider">
          <span>OR SIGN UP WITH EMAIL</span>
        </div>

        {/* Form */}
        <form className="signup-form" onSubmit={handleSignUp}>
          <div className="signup-field">
            <label htmlFor="fullName">Full name</label>
            <input
              id="fullName"
              type="text"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              autoComplete="name"
              required
            />
          </div>

          <div className="signup-field">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="signup-field">
            <label htmlFor="password">Password</label>
            <div className="password-wrapper">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Create a password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <div className="signup-field">
            <label htmlFor="confirmPassword">Confirm password</label>
            <input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password again"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              required
            />
          </div>

          {error && (
            <div className="signup-message signup-error" role="alert">
              {error}
            </div>
          )}

          {success && (
            <div className="signup-message signup-success" role="status">
              {success}
            </div>
          )}

          <button
            type="submit"
            className="signup-submit"
            disabled={loading || !!oauthLoading}
          >
            {loading ? 'Creating account...' : 'Create account'}
            {!loading && <span>→</span>}
          </button>
        </form>

        <div className="signup-login">
          Already have an account?
          <Link to="/login">Sign in</Link>
        </div>

        <div className="signup-security">
          <span>◇</span>
          Your files. Your privacy. Your Cloudora.
        </div>
      </div>

      <div className="signup-copyright">
        © 2026 Cloudora
      </div>
    </main>
  );
}

export default SignUp;
