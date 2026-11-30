
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Cloud,
  Mail,
  CheckCircle2,
} from 'lucide-react';

import { supabase } from '../../services/supabase/client';

import './ForgotPassword.css';

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError('');

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError('Please enter your email address.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        cleanEmail,
        {
          redirectTo: `${window.location.origin}/reset-password`,
        }
      );

      if (error) {
        setError(error.message);
        return;
      }

      setEmail(cleanEmail);
      setSuccess(true);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="forgot-page">
      <div className="forgot-card">

        <Link to="/" className="forgot-brand">
          <span className="forgot-brand-icon">
            <Cloud size={22} />
          </span>
          <span>Cloudora</span>
        </Link>

        {!success ? (
          <>
            <div className="forgot-icon">
              <Mail size={23} />
            </div>

            <div className="forgot-heading">
              <h1>Forgot password?</h1>
              <p>Enter your email to receive a reset link.</p>
            </div>

            <form className="forgot-form" onSubmit={handleSubmit}>
              <div className="forgot-input-group">
                <label htmlFor="forgot-email">Email address</label>

                <div className="forgot-input-wrapper">
                  <Mail size={17} />

                  <input
                    id="forgot-email"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              {error && (
                <div className="forgot-error" role="alert">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="forgot-submit"
                disabled={loading}
              >
                <span>
                  {loading ? 'Sending...' : 'Send reset link'}
                </span>

                {!loading && <ArrowRight size={18} />}
              </button>
            </form>
          </>
        ) : (
          <div className="forgot-success">
            <div className="forgot-success-icon">
              <CheckCircle2 size={28} />
            </div>

            <h1>Check your email</h1>

            <p>
              If an account exists for <strong>{email}</strong>,
              you will receive a password reset link.
            </p>
          </div>
        )}

        <Link to="/login" className="forgot-back">
          <ArrowLeft size={16} />
          Back to sign in
        </Link>

      </div>

      <div className="forgot-footer">
        © 2026 Cloudora
      </div>
    </main>
  );
}

export default ForgotPassword;
