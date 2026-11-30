
import { useRef, useState, type ChangeEvent } from 'react';
import {
  UploadCloud,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

import Logo from '../common/Logo';
import { useAuth } from '../../context/AuthContext';
import { uploadFile } from '../../services/files/fileService';

import './Header.css';

function Header() {
  const { user } = useAuth();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const displayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'User';

  const email = user?.email || '';

  const avatarUrl = user?.user_metadata?.avatar_url || '';

  const showAvatar = avatarUrl && failedAvatarUrl !== avatarUrl;

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0].toUpperCase())
    .join('');

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  function getUploadErrorMessage(err: unknown) {
    if (!(err instanceof Error)) {
      return 'Unable to upload files. Please try again.';
    }

    if (err.message.includes('STORAGE_LIMIT_EXCEEDED')) {
      return 'Your storage is full.';
    }

    if (
      err.message.toLowerCase().includes('maximum allowed size') ||
      err.message.toLowerCase().includes('file size') ||
      err.message.toLowerCase().includes('payload too large')
    ) {
      return 'File size exceeds the 50 MB limit.';
    }

    return err.message || 'Unable to upload files.';
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files || []);

    if (selectedFiles.length === 0) return;

    setUploading(true);
    setFeedback(null);

    let uploadedCount = 0;
    const failedFiles: string[] = [];

    for (const file of selectedFiles) {
      try {
        await uploadFile(file, null);
        uploadedCount++;
      } catch (err) {
        console.error(`Failed to upload ${file.name}:`, err);
        failedFiles.push(file.name);
      }
    }

    if (failedFiles.length === 0) {
      setFeedback({
        type: 'success',
        message:
          uploadedCount === 1
            ? 'File uploaded successfully!'
            : `${uploadedCount} files uploaded successfully!`,
      });
    } else if (uploadedCount > 0) {
      setFeedback({
        type: 'error',
        message: `${uploadedCount} uploaded, ${failedFiles.length} failed.`,
      });
    } else {
      setFeedback({
        type: 'error',
        message: getUploadErrorMessage(
          new Error(`Unable to upload ${failedFiles[0]}`)
        ),
      });
    }

    setUploading(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  return (
    <header className="header">
      <div className="header-brand">
        <Logo />
      </div>

      <div className="header-actions">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          hidden
          onChange={handleUpload}
        />

        <button
          type="button"
          className={`header-upload ${uploading ? 'uploading' : ''}`}
          onClick={openFilePicker}
          disabled={uploading}
        >
          {uploading ? (
            <LoaderCircle size={17} className="header-upload-spinner" />
          ) : (
            <UploadCloud size={17} />
          )}

          <span>
            {uploading ? 'Uploading...' : 'Upload Files'}
          </span>
        </button>

        {feedback && (
          <div
            className={`header-upload-feedback ${feedback.type}`}
            role="status"
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 size={16} />
            ) : (
              <AlertCircle size={16} />
            )}

            <span>{feedback.message}</span>

            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}

        <div className="header-user">
          <div className="header-user-info">
            <span className="header-user-name">
              {displayName}
            </span>

            <span className="header-user-email">
              {email}
            </span>
          </div>

          <div
            className="header-profile"
            title={displayName}
            aria-label={`Account: ${displayName}`}
          >
            {showAvatar ? (
              <img
                key={avatarUrl}
                src={avatarUrl}
                alt={`${displayName}'s profile`}
                className="header-profile-image"
                onError={() => setFailedAvatarUrl(avatarUrl)}
              />
            ) : (
              initials || 'U'
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
