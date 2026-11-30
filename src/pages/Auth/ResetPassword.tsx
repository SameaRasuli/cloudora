
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Cloud,
  LockKeyhole,
  Eye,
  EyeOff,
  CheckCircle2,
} from 'lucide-react';

import { supabase } from '../../services/supabase/client';
import './ResetPassword.css';

function ResetPassword() {
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [validSession, setValidSession] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let mounted = true;

    const checkRecoverySession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error || !data.session) {
        setValidSession(false);
        setError('Your password reset link is invalid or has expired.');
      } else {
        setValidSession(true);
      }

      setCheckingSession(false);
    };

    checkRecoverySession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === 'PASSWORD_RECOVERY' && session) {
        setValidSession(true);
        setError('');
        setCheckingSession(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!validSession) {
      setError('Your password reset link is invalid or has expired.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        setError(error.message);
        return;
      }

      setSuccess(true);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="reset-page">
      <div className="reset-card">
        <Link to="/login" className="reset-brand">
          <span className="reset-brand-icon">
            <Cloud size={22} />
          </span>
          <span>Cloudora</span>
        </Link>

        {checkingSession ? (
          <div className="reset-heading">
            <h1>Verifying reset link...</h1>
            <p>Please wait while we verify your request.</p>
          </div>
        ) : success ? (
          <div className="reset-success">
            <div className="reset-success-icon">
              <CheckCircle2 size={28} />
            </div>

            <h1>Password updated!</h1>
            <p>Your password has been changed successfully.</p>

            <button
              type="button"
              className="reset-submit"
              onClick={() => navigate('/login')}
            >
              <span>Go to sign in</span>
              <ArrowRight size={18} />
            </button>
          </div>
        ) : !validSession ? (
          <div className="reset-heading">
            <h1>Invalid reset link</h1>
            <p>{error}</p>

            <Link to="/forgot-password" className="reset-submit">
              Request a new link
              <ArrowRight size={18} />
            </Link>
          </div>
        ) : (
          <>
            <div className="reset-icon">
              <LockKeyhole size={23} />
            </div>

            <div className="reset-heading">
              <h1>Create new password</h1>
              <p>Choose a strong password for your account.</p>
            </div>

            <form className="reset-form" onSubmit={handleSubmit}>
              <div className="reset-input-group">
                <label htmlFor="new-password">New password</label>

                <div className="reset-input-wrapper">
                  <LockKeyhole size={17} />

                  <input
                    id="new-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={8}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="reset-eye-button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div className="reset-input-group">
                <label htmlFor="confirm-password">Confirm password</label>

                <div className="reset-input-wrapper">
                  <LockKeyhole size={17} />

                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Enter password again"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="reset-eye-button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="reset-error" role="alert">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="reset-submit"
                disabled={loading}
              >
                <span>{loading ? 'Updating...' : 'Reset password'}</span>
                {!loading && <ArrowRight size={18} />}
              </button>
            </form>
          </>
        )}
      </div>

      <div className="reset-footer">© 2026 Cloudora</div>
    </main>
  );
}

export default ResetPassword;
