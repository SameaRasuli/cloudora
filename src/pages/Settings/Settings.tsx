import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  UserRound,
  ShieldCheck,
  Bell,
  HardDrive,
  Camera,
  ChevronRight,
  LockKeyhole,
  Mail,
  Globe,
  Monitor,
  Smartphone,
  Moon,
  LogOut,
  Trash2,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../services/supabase/client';
import { getStorageUsage } from '../../services/files/fileService';

import './Settings.css';

interface StorageUsage {
  usedBytes: number;
  limitBytes: number;
  availableBytes: number;
  percentage: number;
}

function Settings() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    ''
  );

  const [avatarUrl, setAvatarUrl] = useState(
    user?.user_metadata?.avatar_url || ''
  );

  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoRemoving, setPhotoRemoving] = useState(false);
  const [photoError, setPhotoError] = useState('');

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  const [storageUsage, setStorageUsage] = useState<StorageUsage | null>(null);
  const [storageLoading, setStorageLoading] = useState(true);
  const [storageError, setStorageError] = useState('');

  // Password states
  const [passwordFormOpen, setPasswordFormOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Notification states
  const [emailNotifications, setEmailNotifications] = useState(
    user?.user_metadata?.email_notifications ?? true
  );

  const [storageAlerts, setStorageAlerts] = useState(
    user?.user_metadata?.storage_alerts ?? true
  );

  const [notificationsSaving, setNotificationsSaving] = useState(false);
  const [notificationsMessage, setNotificationsMessage] = useState('');
  const [notificationsError, setNotificationsError] = useState('');

  useEffect(() => {
    setFullName(
      user?.user_metadata?.full_name ||
      user?.user_metadata?.name ||
      ''
    );

    setAvatarUrl(user?.user_metadata?.avatar_url || '');

    setEmailNotifications(
      user?.user_metadata?.email_notifications ?? true
    );

    setStorageAlerts(
      user?.user_metadata?.storage_alerts ?? true
    );
  }, [user]);

  // Load storage usage
  useEffect(() => {
    let isMounted = true;

    async function loadStorage() {
      try {
        setStorageLoading(true);
        setStorageError('');

        const usage = await getStorageUsage();

        if (isMounted) {
          setStorageUsage(usage);
        }
      } catch (err) {
        console.error('Storage loading error:', err);

        if (isMounted) {
          setStorageError('Unable to load storage information.');
        }
      } finally {
        if (isMounted) {
          setStorageLoading(false);
        }
      }
    }

    loadStorage();

    return () => {
      isMounted = false;
    };
  }, []);

  // Get profile initials
  const initials = fullName
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0].toUpperCase())
    .join('');

  // Upload profile photo
  const handlePhotoUpload = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file || !user) return;

    setPhotoError('');

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!allowedTypes.includes(file.type)) {
      setPhotoError('Please select a JPG, PNG, or WebP image.');
      event.target.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setPhotoError('Image size must be less than 2 MB.');
      event.target.value = '';
      return;
    }

    const extension = file.type === 'image/jpeg'
      ? 'jpg'
      : file.type.split('/')[1];

    const filePath = `${user.id}/avatar.${extension}`;

    try {
      setPhotoUploading(true);

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, {
          upsert: true,
          contentType: file.type,
          cacheControl: '3600',
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const publicUrl = `${data.publicUrl}?t=${Date.now()}`;

      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          avatar_url: publicUrl,
          avatar_path: filePath,
        },
      });

      if (updateError) {
        throw updateError;
      }

      setAvatarUrl(publicUrl);
      setMessage('Your profile photo has been updated successfully.');
    } catch (err) {
      console.error('Profile photo upload error:', err);

      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Unable to upload your profile photo. Please try again.'
      );
    } finally {
      setPhotoUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Remove profile photo
  const handleRemovePhoto = async () => {
    if (!user || !avatarUrl) return;

    setPhotoError('');

    try {
      setPhotoRemoving(true);

      const filePath = user.user_metadata?.avatar_path;

      if (filePath) {
        const { error: deleteError } = await supabase.storage
          .from('avatars')
          .remove([filePath]);

        if (deleteError) {
          throw deleteError;
        }
      }

      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          avatar_url: null,
          avatar_path: null,
        },
      });

      if (updateError) {
        throw updateError;
      }

      setAvatarUrl('');
      setMessage('Your profile photo has been removed.');
    } catch (err) {
      console.error('Profile photo removal error:', err);

      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Unable to remove your profile photo. Please try again.'
      );
    } finally {
      setPhotoRemoving(false);
    }
  };

  // Format storage size
  function formatStorage(bytes: number) {
    if (bytes === 0) return '0 Bytes';

    const units = ['Bytes', 'KB', 'MB', 'GB', 'TB'];

    const index = Math.min(
      Math.floor(Math.log(bytes) / Math.log(1024)),
      units.length - 1
    );

    const value = bytes / Math.pow(1024, index);

    return `${value.toFixed(2)} ${units[index]}`;
  }

  const usedStorage = storageUsage?.usedBytes ?? 0;
  const storageLimit = storageUsage?.limitBytes ?? 0;
  const availableStorage = storageUsage?.availableBytes ?? 0;

  const storagePercentage = Math.min(
    storageUsage?.percentage ?? 0,
    100
  );

  // Set storage warning level
  const storageWarning =
    storagePercentage >= 95
      ? 'danger'
      : storagePercentage >= 80
        ? 'warning'
        : null;

  // Save profile
  const handleSaveProfile = async () => {
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      setMessage('');
      return;
    }

    setSaving(true);
    setMessage('');
    setError('');

    const { error: updateError } = await supabase.auth.updateUser({
      data: {
        full_name: fullName.trim(),
      },
    });

    setSaving(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setMessage('Your profile has been updated successfully.');
  };

  // Update password
  const handleUpdatePassword = async () => {
    setPasswordMessage('');
    setPasswordError('');

    if (!newPassword || !confirmPassword) {
      setPasswordError('Please fill in both password fields.');
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError('Password must contain at least 8 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('The passwords do not match.');
      return;
    }

    try {
      setPasswordSaving(true);

      const { error: updateError } =
        await supabase.auth.updateUser({
          password: newPassword,
        });

      if (updateError) {
        setPasswordError(updateError.message);
        return;
      }

      setPasswordMessage('Your password has been updated successfully.');

      setNewPassword('');
      setConfirmPassword('');
      setPasswordFormOpen(false);
    } catch (err) {
      console.error('Password update error:', err);
      setPasswordError('Something went wrong. Please try again.');
    } finally {
      setPasswordSaving(false);
    }
  };

  // Save notification settings
  const handleSaveNotifications = async () => {
    setNotificationsSaving(true);
    setNotificationsMessage('');
    setNotificationsError('');

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          email_notifications: emailNotifications,
          storage_alerts: storageAlerts,
        },
      });

      if (updateError) {
        setNotificationsError(updateError.message);
        return;
      }

      setNotificationsMessage(
        'Notification preferences saved successfully.'
      );
    } catch (err) {
      console.error('Notification settings error:', err);
      setNotificationsError(
        'Unable to save notification settings. Please try again.'
      );
    } finally {
      setNotificationsSaving(false);
    }
  };

  // Sign out
  const handleSignOut = async () => {
    try {
      setSigningOut(true);
      await signOut();
      navigate('/login');
    } catch {
      setError('Unable to sign out. Please try again.');
      setSigningOut(false);
    }
  };

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <div>
          <span className="settings-eyebrow">PREFERENCES</span>
          <h1>Settings</h1>
          <p>
            Manage your account and personalize your Cloudora experience.
          </p>
        </div>
      </div>

      <div className="settings-layout">
        <aside className="settings-navigation">
          <span className="settings-nav-label">SETTINGS MENU</span>

          <a href="#profile" className="settings-nav-item active">
            <UserRound size={18} />
            <span>Profile</span>
            <ChevronRight size={16} />
          </a>

          <a href="#security" className="settings-nav-item">
            <ShieldCheck size={18} />
            <span>Security</span>
          </a>

          <a href="#notifications" className="settings-nav-item">
            <Bell size={18} />
            <span>Notifications</span>
          </a>

          <a href="#storage" className="settings-nav-item">
            <HardDrive size={18} />
            <span>Storage</span>
          </a>

          <div className="settings-nav-divider" />

          <a href="#appearance" className="settings-nav-item">
            <Monitor size={18} />
            <span>Appearance</span>
          </a>
        </aside>

        <div className="settings-content">

          {/* Profile */}

          <section className="settings-card" id="profile">
            <div className="settings-card-heading">
              <div>
                <h2>Profile information</h2>
                <p>Update your personal account information.</p>
              </div>
              <UserRound size={20} />
            </div>

            <div className="settings-avatar-section">
              <div className="settings-avatar">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Profile"
                    className="settings-avatar-image"
                  />
                ) : (
                  initials || 'U'
                )}
              </div>

              <div className="settings-avatar-info">
                <strong>Your profile</strong>
                <span>Your account identity on Cloudora.</span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={handlePhotoUpload}
              />

              <button
                className="settings-photo-button"
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={photoUploading || photoRemoving}
              >
                <Camera size={15} />
                {photoUploading ? 'Uploading...' : 'Change photo'}
              </button>

              {avatarUrl && (
                <button
                  className="settings-remove-photo-button"
                  type="button"
                  onClick={handleRemovePhoto}
                  disabled={photoUploading || photoRemoving}
                  title="Remove profile photo"
                >
                  <Trash2 size={15} />
                  {photoRemoving ? 'Removing...' : 'Remove'}
                </button>
              )}
            </div>

            {photoError && (
              <p className="settings-error-message">{photoError}</p>
            )}

            <div className="settings-form-grid">
              <div className="settings-field">
                <label htmlFor="settings-fullname">Full name</label>
                <input
                  id="settings-fullname"
                  type="text"
                  value={fullName}
                  onChange={(event) => {
                    setFullName(event.target.value);
                    setMessage('');
                    setError('');
                  }}
                  placeholder="Enter your full name"
                />
              </div>

              <div className="settings-field">
                <label htmlFor="settings-email">Email address</label>
                <div className="settings-input-icon">
                  <Mail size={16} />
                  <input
                    id="settings-email"
                    type="email"
                    value={user?.email || ''}
                    readOnly
                  />
                </div>
              </div>
            </div>

            {message && (
              <p className="settings-success-message">{message}</p>
            )}

            {error && (
              <p className="settings-error-message">{error}</p>
            )}

            <div className="settings-card-footer">
              <span>Keep your information up to date.</span>

              <button
                className="settings-primary-button"
                onClick={handleSaveProfile}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </section>

          {/* Security */}

          <section className="settings-card" id="security">
            <div className="settings-card-heading">
              <div>
                <h2>Security</h2>
                <p>Protect your account and personal files.</p>
              </div>
              <ShieldCheck size={20} />
            </div>

            <div className="settings-option">
              <div className="settings-option-icon">
                <LockKeyhole size={19} />
              </div>

              <div className="settings-option-info">
                <strong>Password</strong>
                <span>Change your account password.</span>
              </div>

              <button
                className="settings-outline-button"
                onClick={() => {
                  setPasswordFormOpen(!passwordFormOpen);
                  setPasswordMessage('');
                  setPasswordError('');
                  setNewPassword('');
                  setConfirmPassword('');
                }}
              >
                {passwordFormOpen ? 'Cancel' : 'Update'}
                <ChevronRight size={15} />
              </button>
            </div>

            {passwordMessage && (
              <p className="settings-success-message">
                {passwordMessage}
              </p>
            )}

            {passwordError && (
              <p className="settings-error-message">
                {passwordError}
              </p>
            )}

            {passwordFormOpen && (
              <div className="settings-password-form">
                <div className="settings-field">
                  <label htmlFor="new-password">
                    New password
                  </label>

                  <input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(event) => {
                      setNewPassword(event.target.value);
                      setPasswordError('');
                    }}
                    placeholder="Enter new password"
                    autoComplete="new-password"
                  />
                </div>

                <div className="settings-field">
                  <label htmlFor="confirm-password">
                    Confirm new password
                  </label>

                  <input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value);
                      setPasswordError('');
                    }}
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                  />
                </div>

                <div className="settings-card-footer">
                  <span>Use at least 8 characters.</span>

                  <button
                    className="settings-primary-button"
                    onClick={handleUpdatePassword}
                    disabled={passwordSaving}
                  >
                    {passwordSaving ? 'Updating...' : 'Save password'}
                  </button>
                </div>
              </div>
            )}

            <div className="settings-option">
              <div className="settings-option-icon">
                <Smartphone size={19} />
              </div>

              <div className="settings-option-info">
                <strong>Two-factor authentication</strong>
                <span>Add another layer of account protection.</span>
              </div>

              <span className="settings-status">Not enabled</span>
            </div>
          </section>

          {/* Notifications */}

          <section className="settings-card" id="notifications">
            <div className="settings-card-heading">
              <div>
                <h2>Notifications</h2>
                <p>Choose which updates you want to receive.</p>
              </div>
              <Bell size={20} />
            </div>

            <div className="settings-option">
              <div className="settings-option-info">
                <strong>Email notifications</strong>
                <span>Receive important account updates by email.</span>
              </div>

              <input
                type="checkbox"
                className="settings-checkbox"
                checked={emailNotifications}
                onChange={(event) => {
                  setEmailNotifications(event.target.checked);
                  setNotificationsMessage('');
                  setNotificationsError('');
                }}
              />
            </div>

            <div className="settings-option">
              <div className="settings-option-info">
                <strong>Storage alerts</strong>
                <span>Get notified when your storage is almost full.</span>
              </div>

              <input
                type="checkbox"
                className="settings-checkbox"
                checked={storageAlerts}
                onChange={(event) => {
                  setStorageAlerts(event.target.checked);
                  setNotificationsMessage('');
                  setNotificationsError('');
                }}
              />
            </div>

            {notificationsMessage && (
              <p className="settings-success-message">
                {notificationsMessage}
              </p>
            )}

            {notificationsError && (
              <p className="settings-error-message">
                {notificationsError}
              </p>
            )}

            <div className="settings-card-footer">
              <span>Your preferences are saved to your account.</span>

              <button
                className="settings-primary-button"
                onClick={handleSaveNotifications}
                disabled={notificationsSaving}
              >
                {notificationsSaving
                  ? 'Saving...'
                  : 'Save preferences'}
              </button>
            </div>
          </section>

          {/* Storage */}

          <section className="settings-card" id="storage">
            <div className="settings-card-heading">
              <div>
                <h2>Storage overview</h2>
                <p>Monitor your Cloudora storage usage.</p>
              </div>
              <HardDrive size={20} />
            </div>

            <div className="settings-storage-info">
              <div>
                <strong>
                  {storageLoading
                    ? 'Loading...'
                    : storageError
                      ? '--'
                      : formatStorage(usedStorage)}
                </strong>

                <span>
                  {' '}of {storageLoading || storageError
                    ? '--'
                    : formatStorage(storageLimit)} used
                </span>
              </div>

              <span className="settings-storage-percent">
                {storageLoading
                  ? '...'
                  : storageError
                    ? '--'
                    : `${storagePercentage.toFixed(1)}%`}
              </span>
            </div>

            <div className="settings-storage-track">
              <div
                className="settings-storage-fill"
                style={{
                  width: storageLoading || storageError
                    ? '0%'
                    : `${storagePercentage}%`,
                }}
              />
            </div>

            <div className="settings-storage-footer">
              <span>
                {storageError
                  ? storageError
                  : storageLoading
                    ? 'Loading storage...'
                    : `${formatStorage(availableStorage)} available`}
              </span>

              <span>
                {storageLoading || storageError
                  ? '--'
                  : `${formatStorage(storageLimit)} total`}
              </span>
            </div>

            {storageAlerts &&
              !storageLoading &&
              !storageError &&
              storageWarning && (
                <div
                  className={`settings-storage-warning ${storageWarning}`}
                  role="alert"
                >
                  <span className="settings-storage-warning-icon">!</span>

                  <div className="settings-storage-warning-content">
                    <strong>
                      {storageWarning === 'danger'
                        ? 'Storage almost full'
                        : 'Storage running low'}
                    </strong>

                    <p>
                      {storageWarning === 'danger'
                        ? `You've used ${storagePercentage.toFixed(1)}% of your storage. Delete files or empty Trash to make room.`
                        : `You've used ${storagePercentage.toFixed(1)}% of your storage. Consider removing files you no longer need.`}
                    </p>
                  </div>
                </div>
              )}
          </section>

          {/* Appearance */}

          <section className="settings-card" id="appearance">
            <div className="settings-card-heading">
              <div>
                <h2>Appearance</h2>
                <p>Customize how Cloudora looks on your device.</p>
              </div>
              <Monitor size={20} />
            </div>

            <div className="settings-option">
              <div className="settings-option-icon">
                <Moon size={19} />
              </div>

              <div className="settings-option-info">
                <strong>Theme</strong>
                <span>Dark mode is currently selected.</span>
              </div>

              <span className="settings-theme-badge">Dark</span>
            </div>

            <div className="settings-option">
              <div className="settings-option-icon">
                <Globe size={19} />
              </div>

              <div className="settings-option-info">
                <strong>Language</strong>
                <span>Choose your preferred language.</span>
              </div>

              <span className="settings-theme-badge">English</span>
            </div>
          </section>

          {/* Logout */}

          <div className="settings-logout">
            <div>
              <strong>Sign out of Cloudora</strong>
              <span>Sign out from your current account.</span>
            </div>

            <button
              className="settings-logout-button"
              onClick={handleSignOut}
              disabled={signingOut}
            >
              <LogOut size={16} />
              {signingOut ? 'Signing out...' : 'Sign out'}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}

export default Settings;