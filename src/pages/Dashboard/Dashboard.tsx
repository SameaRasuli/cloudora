import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext';

import {
  getFiles,
  getFavoriteFiles,
  getRecentFiles,
  getStorageUsage,
  type CloudFile,
} from '../../services/files/fileService';

import './Dashboard.css';

interface StorageUsage {
  usedBytes: number;
  limitBytes: number;
  availableBytes: number;
  percentage: number;
}

function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [files, setFiles] = useState<CloudFile[]>([]);
  const [favorites, setFavorites] = useState<CloudFile[]>([]);
  const [recentFiles, setRecentFiles] = useState<CloudFile[]>([]);
  const [storageUsage, setStorageUsage] = useState<StorageUsage | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Check user's storage alert preference
  const storageAlerts = user?.user_metadata?.storage_alerts ?? true;

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        setError('');

        const [
          allFiles,
          favoriteFiles,
          openedFiles,
          usage,
        ] = await Promise.all([
          getFiles(),
          getFavoriteFiles(),
          getRecentFiles(),
          getStorageUsage(),
        ]);

        setFiles(allFiles);
        setFavorites(favoriteFiles);
        setRecentFiles(openedFiles.slice(0, 5));
        setStorageUsage(usage);
      } catch (err) {
        console.error('Dashboard loading error:', err);
        setError('Unable to load dashboard information.');
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  // Format storage size
  function formatStorage(bytes: number) {
    if (bytes === 0) return '0 Bytes';

    const units = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const index = Math.min(
      Math.floor(Math.log(bytes) / Math.log(1024)),
      units.length - 1
    );

    const value = bytes / Math.pow(1024, index);

    return `${value.toFixed(1)} ${units[index]}`;
  }

  // Format date
  function formatDate(date: string) {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  // Get file type
  function getFileType(file: CloudFile) {
    const extension = file.name.split('.').pop()?.toLowerCase();

    if (file.mime_type?.startsWith('image/')) return 'Image';
    if (file.mime_type?.startsWith('video/')) return 'Video';
    if (file.mime_type?.startsWith('audio/')) return 'Audio';
    if (file.mime_type === 'application/pdf') return 'PDF Document';

    if (['doc', 'docx'].includes(extension || '')) {
      return 'Word Document';
    }

    if (['xls', 'xlsx'].includes(extension || '')) {
      return 'Excel Spreadsheet';
    }

    if (['ppt', 'pptx'].includes(extension || '')) {
      return 'PowerPoint';
    }

    if (['zip', 'rar', '7z'].includes(extension || '')) {
      return 'Archive';
    }

    return 'File';
  }

  // Get file icon
  function getFileIcon(file: CloudFile) {
    const extension = file.name.split('.').pop()?.toLowerCase();

    if (file.mime_type?.startsWith('image/')) return 'IMG';
    if (file.mime_type?.startsWith('video/')) return 'VID';
    if (file.mime_type?.startsWith('audio/')) return 'AUD';

    if (extension === 'pdf') return 'PDF';

    if (['doc', 'docx'].includes(extension || '')) return 'DOC';

    if (['xls', 'xlsx'].includes(extension || '')) return 'XLS';

    if (['zip', 'rar', '7z'].includes(extension || '')) return 'ZIP';

    return 'FILE';
  }

  // Get icon style
  function getIconClass(file: CloudFile) {
    const icon = getFileIcon(file).toLowerCase();

    if (icon === 'pdf') return 'pdf';
    if (icon === 'img') return 'img';
    if (icon === 'doc') return 'doc';
    if (icon === 'zip') return 'zip';

    return '';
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

  return (
    <div className="dashboard">

      <section className="dashboard-heading">
        <div>
          <h1>Dashboard</h1>
          <p>
            Welcome back! Here's an overview of your cloud storage.
          </p>
        </div>

        <span className="dashboard-date">
          {new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          })}
        </span>
      </section>

      {error && (
        <div className="dashboard-error">
          {error}
        </div>
      )}

      <section className="dashboard-stats">

        <div className="stat-card">
          <span className="stat-label">Total Files</span>

          <h2>
            {loading ? '...' : files.length}
          </h2>

          <span className="stat-description">
            Files stored in your cloud
          </span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Storage Used</span>

          <h2>
            {loading ? '...' : formatStorage(usedStorage)}
          </h2>

          <span className="stat-description">
            Total storage used
          </span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Favorites</span>

          <h2>
            {loading ? '...' : favorites.length}
          </h2>

          <span className="stat-description">
            Your favorite files
          </span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Recently Opened</span>

          <h2>
            {loading ? '...' : recentFiles.length}
          </h2>

          <span className="stat-description">
            Recently accessed files
          </span>
        </div>

      </section>

      <section className="dashboard-main">

        <div className="storage-card">

          <div className="section-heading">
            <div>
              <h3>Storage Overview</h3>
              <p>Your current cloud storage usage</p>
            </div>

            <span className="storage-icon">☁</span>
          </div>

          <div className="storage-amount">
            <strong>
              {loading ? '...' : formatStorage(usedStorage)}
            </strong>

            <span>
              {loading
                ? 'Loading...'
                : `of ${formatStorage(storageLimit)} used`}
            </span>
          </div>

          <div className="storage-progress">
            <div
              className="storage-progress-fill"
              style={{
                width: loading ? '0%' : `${storagePercentage}%`,
              }}
            />
          </div>

          <div className="storage-footer">
            <span>
              {loading
                ? 'Loading storage...'
                : `${storagePercentage.toFixed(1)}% used`}
            </span>

            <span>
              {loading
                ? '...'
                : `${formatStorage(availableStorage)} available`}
            </span>
          </div>

          {/* Storage warning */}
          {!loading && storageAlerts && storageWarning && (
            <div className={`storage-warning ${storageWarning}`}>
              <span className="storage-warning-icon">!</span>

              <div className="storage-warning-content">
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

        </div>

        <div className="quick-actions-card">
          <h3>Quick Actions</h3>
          <p>Manage your files quickly</p>

          <button
            className="quick-action"
            onClick={() => navigate('/my-files')}
          >
            <span>↑</span>
            Upload Files
          </button>

          <button
            className="quick-action"
            onClick={() => navigate('/favorites')}
          >
            <span>☆</span>
            View Favorites
          </button>

          <button
            className="quick-action"
            onClick={() => navigate('/recent')}
          >
            <span>◷</span>
            View Recent Files
          </button>
        </div>

      </section>

      <section className="recent-files-card">

        <div className="section-heading">
          <div>
            <h3>Recent Files</h3>
            <p>Your recently opened files</p>
          </div>

          <button
            className="view-all-button"
            onClick={() => navigate('/recent')}
          >
            View all →
          </button>
        </div>

        {loading ? (
          <div className="dashboard-empty">
            Loading your files...
          </div>
        ) : recentFiles.length === 0 ? (
          <div className="dashboard-empty">
            <h3>No recent files yet</h3>
            <p>Open a file and it will appear here.</p>
          </div>
        ) : (
          <div className="files-table">

            <div className="files-table-header">
              <span>Name</span>
              <span>Type</span>
              <span>Size</span>
              <span>Modified</span>
            </div>

            {recentFiles.map((file) => (
              <div className="file-row" key={file.id}>

                <div className="file-name">
                  <span
                    className={`file-icon ${getIconClass(file)}`}
                  >
                    {getFileIcon(file)}
                  </span>

                  <strong title={file.name}>{file.name}</strong>
                </div>

                <span>{getFileType(file)}</span>

                <span>
                  {formatStorage(Number(file.size_bytes))}
                </span>

                <span>{formatDate(file.updated_at)}</span>

              </div>
            ))}

          </div>
        )}

      </section>

    </div>
  );
}

export default Dashboard;