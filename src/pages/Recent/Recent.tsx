import { useEffect, useState } from 'react';

import {
  Clock3,
  Search,
  FileText,
  Image,
  FileSpreadsheet,
  File,
  Download,
  Star,
  FolderOpen,
  Video,
  Music,
  Eye,
  RefreshCw,
  FileWarning,
} from 'lucide-react';

import {
  type CloudFile,
  getRecentFiles,
  downloadFile,
  toggleFavorite,
  markFileOpened,
} from '../../services/files/fileService';

import { supabase } from '../../services/supabase/client';

import './Recent.css';

function Recent() {
  const [recentFiles, setRecentFiles] = useState<CloudFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadRecentFiles();
  }, []);

  async function loadRecentFiles() {
    try {
      setLoading(true);
      setError('');

      const data = await getRecentFiles();
      setRecentFiles(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load recent files.'
      );
    } finally {
      setLoading(false);
    }
  }

  function formatFileSize(bytes: number) {
    if (bytes === 0) return '0 Bytes';

    const units = ['Bytes', 'KB', 'MB', 'GB'];
    const index = Math.floor(Math.log(bytes) / Math.log(1024));

    return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
  }

  function formatDate(date: string | null) {
    if (!date) return 'Unknown';

    return new Date(date).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  function getFileDetails(file: CloudFile) {
    const type = file.mime_type || '';

    if (type.includes('pdf')) {
      return {
        type: 'PDF Document',
        icon: FileText,
        color: 'pdf',
      };
    }

    if (type.startsWith('image/')) {
      return {
        type: 'Image',
        icon: Image,
        color: 'image',
      };
    }

    if (
      type.includes('spreadsheet') ||
      type.includes('excel')
    ) {
      return {
        type: 'Spreadsheet',
        icon: FileSpreadsheet,
        color: 'excel',
      };
    }

    if (
      type.includes('word') ||
      type.includes('document')
    ) {
      return {
        type: 'Word Document',
        icon: FileText,
        color: 'word',
      };
    }

    if (type.startsWith('video/')) {
      return {
        type: 'Video',
        icon: Video,
        color: 'video',
      };
    }

    if (type.startsWith('audio/')) {
      return {
        type: 'Audio',
        icon: Music,
        color: 'audio',
      };
    }

    return {
      type: file.mime_type || 'File',
      icon: File,
      color: 'archive',
    };
  }

  async function handlePreview(file: CloudFile) {
    try {
      setError('');

      const { data, error: signedUrlError } = await supabase.storage
        .from('cloudora-files')
        .createSignedUrl(file.storage_path, 600);

      if (signedUrlError) {
        throw signedUrlError;
      }

      window.open(data.signedUrl, '_blank', 'noopener,noreferrer');

      await markFileOpened(file.id);

      await loadRecentFiles();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to open this file.'
      );
    }
  }

  async function handleDownload(file: CloudFile) {
    try {
      setError('');
      await downloadFile(file);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to download this file.'
      );
    }
  }

  async function handleToggleFavorite(file: CloudFile) {
    try {
      setError('');

      await toggleFavorite(file.id, file.is_favorite);

      setRecentFiles((previousFiles) =>
        previousFiles.map((item) =>
          item.id === file.id
            ? {
                ...item,
                is_favorite: !item.is_favorite,
              }
            : item
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update favorite status.'
      );
    }
  }

  const filteredFiles = recentFiles.filter((file) => {
    const matchesSearch = file.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const type = file.mime_type || '';

    let matchesFilter = true;

    if (filter === 'images') {
      matchesFilter = type.startsWith('image/');
    }

    if (filter === 'videos') {
      matchesFilter = type.startsWith('video/');
    }

    if (filter === 'documents') {
      matchesFilter =
        type.includes('pdf') ||
        type.includes('document') ||
        type.includes('text') ||
        type.includes('word') ||
        type.includes('spreadsheet');
    }

    return matchesSearch && matchesFilter;
  });

  return (
    <section className="recent-page">

      {/* Page Header */}
      <div className="recent-header">
        <div className="recent-title">
          <div className="recent-title-icon">
            <Clock3 size={21} />
          </div>

          <div>
            <h1>Recent Files</h1>
            <p>Pick up right where you left off.</p>
          </div>
        </div>

        <div className="recent-header-info">
          <span className="recent-live-dot"></span>
          Recently accessed
        </div>
      </div>

      {/* Summary */}
      <div className="recent-summary">
        <div className="recent-summary-content">
          <span className="recent-summary-label">
            RECENT ACTIVITY
          </span>

          <h2>
            Your files, <span>within reach.</span>
          </h2>

          <p>
            Keep track of the documents and files you've opened recently.
          </p>
        </div>

        <div className="recent-summary-visual">
          <div className="recent-visual-circle">
            <Clock3 size={36} strokeWidth={1.4} />
          </div>

          <div className="recent-visual-line"></div>

          <span>Always in sync</span>
        </div>
      </div>

      {/* Toolbar */}
      <div className="recent-toolbar">
        <div className="recent-section-heading">
          <h2>Recently opened</h2>
          <span>{recentFiles.length} files</span>
        </div>

        <div className="recent-toolbar-actions">
          <div className="recent-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search recent files..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            className="recent-filter-button"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="all">All Files</option>
            <option value="documents">Documents</option>
            <option value="images">Images</option>
            <option value="videos">Videos</option>
          </select>

          <button
            type="button"
            className="recent-filter-button"
            onClick={loadRecentFiles}
            disabled={loading}
            title="Refresh recent files"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="recent-error">
          <FileWarning size={17} />
          {error}
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="recent-empty">
          <RefreshCw size={28} className="recent-loading-icon" />
          <h2>Loading recent files...</h2>
          <p>Please wait while we retrieve your activity.</p>
        </div>
      ) : filteredFiles.length === 0 ? (
        /* Empty State */
        <div className="recent-empty">
          <div className="recent-empty-icon">
            <Clock3 size={30} />
          </div>

          <h2>
            {search || filter !== 'all'
              ? 'No files found'
              : 'No recent activity yet'}
          </h2>

          <p>
            {search || filter !== 'all'
              ? 'Try changing your search or filter.'
              : 'Files you open from My Files will appear here.'}
          </p>
        </div>
      ) : (
        /* File List */
        <div className="recent-table-wrapper">
          <table className="recent-table">
            <thead>
              <tr>
                <th>NAME</th>
                <th>FILE TYPE</th>
                <th>FILE SIZE</th>
                <th>LAST OPENED</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredFiles.map((file) => {
                const details = getFileDetails(file);
                const FileIcon = details.icon;

                return (
                  <tr key={file.id}>
                    <td>
                      <div className="recent-file-name">
                        <div
                          className={`recent-file-icon ${details.color}`}
                        >
                          <FileIcon size={19} />
                        </div>

                       <span title={file.name}>{file.name}</span>
                      </div>
                    </td>

                    <td className="recent-muted">
                      {details.type}
                    </td>

                    <td className="recent-muted">
                      {formatFileSize(file.size_bytes)}
                    </td>

                    <td>
                      <div className="recent-date">
                        <Clock3 size={14} />
                        {formatDate(file.last_opened_at)}
                      </div>
                    </td>

                    <td>
                      <div className="recent-actions">
                        <button
                          type="button"
                          className="recent-more-button"
                          title="Preview"
                          aria-label={`Preview ${file.name}`}
                          onClick={() => handlePreview(file)}
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          type="button"
                          className="recent-more-button"
                          title="Download"
                          aria-label={`Download ${file.name}`}
                          onClick={() => handleDownload(file)}
                        >
                          <Download size={17} />
                        </button>

                        <button
                          type="button"
                          className="recent-more-button"
                          title={
                            file.is_favorite
                              ? 'Remove from Favorites'
                              : 'Add to Favorites'
                          }
                          aria-label={`Toggle favorite for ${file.name}`}
                          onClick={() => handleToggleFavorite(file)}
                        >
                          <Star
                            size={17}
                            fill={
                              file.is_favorite
                                ? 'currentColor'
                                : 'none'
                            }
                          />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Bottom Note */}
      <div className="recent-footer">
        <div className="recent-footer-icon">
          <FolderOpen size={18} />
        </div>

        <div className="recent-footer-text">
          <strong>Looking for something older?</strong>
          <span>
            All your uploaded files are available in My Files.
          </span>
        </div>

        <div className="recent-footer-actions">
          <Star size={15} />
          <Download size={15} />
        </div>
      </div>

    </section>
  );
}

export default Recent;