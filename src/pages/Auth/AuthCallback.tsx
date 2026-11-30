
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../services/supabase/client';

function AuthCallback() {
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const completeAuthentication = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) {
          throw error;
        }

        if (data.session) {
          navigate('/dashboard', { replace: true });
          return;
        }

        if (isMounted) {
          setError(
            'Email verification could not be completed. Please try again.'
          );
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Something went wrong during email verification.'
          );
        }
      }
    };

    completeAuthentication();

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  return (
    <div className="auth-callback">
      {error ? (
        <>
          <h2>Verification Failed</h2>
          <p>{error}</p>
          <button onClick={() => navigate('/login')}>
            Go to Login
          </button>
        </>
      ) : (
        <>
          <h2>Verifying your email...</h2>
          <p>Please wait while we complete your authentication.</p>
        </>
      )}
    </div>
  );
}

export default AuthCallback;
