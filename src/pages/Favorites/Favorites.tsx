import { useEffect, useState } from 'react';

import {
  Star,
  Search,
  FileText,
  Image,
  FileSpreadsheet,
  File,
  Folder,
  Grid2X2,
  List,
  Download,
  RefreshCw,
  Video,
  Music,
  Eye,
  X,
  FileWarning,
} from 'lucide-react';

import {
  type CloudFile,
  getFavoriteFiles,
  toggleFavorite,
  downloadFile,
} from '../../services/files/fileService';

import { supabase } from '../../services/supabase/client';

import './Favorites.css';

function Favorites() {
  const [favoriteFiles, setFavoriteFiles] = useState<CloudFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const [previewFile, setPreviewFile] = useState<CloudFile | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');

  useEffect(() => {
    loadFavorites();
  }, []);

  async function loadFavorites() {
    try {
      setLoading(true);
      setError('');

      const data = await getFavoriteFiles();
      setFavoriteFiles(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load your favorite files.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleRemoveFavorite(file: CloudFile) {
    try {
      setError('');

      await toggleFavorite(file.id, file.is_favorite);

      setFavoriteFiles((previousFiles) =>
        previousFiles.filter((item) => item.id !== file.id)
      );

      if (previewFile?.id === file.id) {
        closePreview();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to remove this file from Favorites.'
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

  async function handlePreview(file: CloudFile) {
    try {
      setPreviewFile(file);
      setPreviewUrl('');
      setPreviewError('');
      setPreviewLoading(true);

      const { data, error: signedUrlError } = await supabase.storage
        .from('cloudora-files')
        .createSignedUrl(file.storage_path, 600);

      if (signedUrlError) throw signedUrlError;

      setPreviewUrl(data.signedUrl);
    } catch (err) {
      setPreviewError(
        err instanceof Error
          ? err.message
          : 'Unable to preview this file.'
      );
    } finally {
      setPreviewLoading(false);
    }
  }

  function closePreview() {
    setPreviewFile(null);
    setPreviewUrl('');
    setPreviewError('');
    setPreviewLoading(false);
  }

  function formatFileSize(bytes: number) {
    if (bytes === 0) return '0 Bytes';

    const units = ['Bytes', 'KB', 'MB', 'GB'];
    const index = Math.floor(Math.log(bytes) / Math.log(1024));

    return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
  }

  function formatFileType(file: CloudFile) {
    const type = file.mime_type || '';

    if (type === 'application/pdf') return 'PDF Document';
    if (type.startsWith('image/')) return `${type.split('/')[1].toUpperCase()} Image`;
    if (type.startsWith('video/')) return `${type.split('/')[1].toUpperCase()} Video`;
    if (type.startsWith('audio/')) return `${type.split('/')[1].toUpperCase()} Audio`;
    if (type.includes('spreadsheet') || type.includes('excel')) return 'Spreadsheet';
    if (type.includes('word') || type.includes('document')) return 'Document';
    if (type.startsWith('text/')) return 'Text File';

    return 'File';
  }

  function getFileIcon(file: CloudFile) {
    const type = file.mime_type || '';

    if (type.startsWith('image/')) return Image;
    if (type.startsWith('video/')) return Video;
    if (type.startsWith('audio/')) return Music;

    if (type.includes('spreadsheet') || type.includes('excel')) {
      return FileSpreadsheet;
    }

    if (
      type.includes('pdf') ||
      type.includes('document') ||
      type.includes('word') ||
      type.startsWith('text/')
    ) {
      return FileText;
    }

    return File;
  }

  function getFileColor(file: CloudFile) {
    const type = file.mime_type || '';

    if (type.startsWith('image/')) return 'image';
    if (type.startsWith('video/')) return 'image';
    if (type.startsWith('audio/')) return 'archive';

    if (type.includes('spreadsheet') || type.includes('excel')) {
      return 'excel';
    }

    if (type.includes('word')) return 'word';
    if (type.includes('pdf')) return 'pdf';

    return 'archive';
  }

  function renderPreview() {
    if (!previewFile || !previewUrl) return null;

    const type = previewFile.mime_type || '';

    if (type.startsWith('image/')) {
      return (
        <img
          src={previewUrl}
          alt={previewFile.name}
          className="my-files-preview-image"
        />
      );
    }

    if (type === 'application/pdf') {
      return (
        <iframe
          src={previewUrl}
          title={previewFile.name}
          className="my-files-preview-frame"
        />
      );
    }

    if (type.startsWith('video/')) {
      return (
        <video
          src={previewUrl}
          controls
          className="my-files-preview-video"
        >
          Your browser does not support video playback.
        </video>
      );
    }

    if (type.startsWith('audio/')) {
      return (
        <div className="my-files-preview-audio">
          <Music size={45} />
          <h3>{previewFile.name}</h3>
          <audio src={previewUrl} controls>
            Your browser does not support audio playback.
          </audio>
        </div>
      );
    }

    if (type.startsWith('text/')) {
      return (
        <iframe
          src={previewUrl}
          title={previewFile.name}
          className="my-files-preview-frame"
        />
      );
    }

    return (
      <div className="my-files-preview-unsupported">
        <FileWarning size={45} />

        <h3>Preview not available</h3>

        <p>
          This file format cannot be previewed in Cloudora.
          You can download it instead.
        </p>

        <button
          className="my-files-preview-download"
          onClick={() => handleDownload(previewFile)}
        >
          <Download size={16} />
          Download File
        </button>
      </div>
    );
  }

  const filteredFiles = favoriteFiles.filter((file) =>
    file.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <section className="favorites-page">

      <div className="favorites-header">
        <div className="favorites-heading">
          <div className="favorites-heading-icon">
            <Star size={21} />
          </div>

          <div>
            <h1>Favorites</h1>
            <p>Your most important files, all in one place.</p>
          </div>
        </div>

        <div className="favorites-count">
          <Star size={14} />
          <span>{favoriteFiles.length} saved files</span>
        </div>
      </div>

      <div className="favorites-highlight">
        <div className="favorites-highlight-content">
          <span className="favorites-eyebrow">
            YOUR PERSONAL COLLECTION
          </span>

          <h2>
            Keep what matters <span>close.</span>
          </h2>

          <p>
            Your favorite documents and memories are always just one click away.
          </p>
        </div>

        <div className="favorites-highlight-icon">
          <Star size={42} strokeWidth={1.4} />
          <span></span>
        </div>
      </div>

      <div className="favorites-toolbar">
        <div className="favorites-toolbar-title">
          <h2>Saved files</h2>
          <span>{filteredFiles.length}</span>
        </div>

        <div className="favorites-toolbar-actions">
          <div className="favorites-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search favorites..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <button
            type="button"
            className="favorites-filter"
            onClick={loadFavorites}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <div className="favorites-view-switch">
            <button
              type="button"
              className="active"
              aria-label="List view"
            >
              <List size={17} />
            </button>

            <button
              type="button"
              aria-label="Grid view"
              disabled
            >
              <Grid2X2 size={16} />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="favorites-error">
          {error}
        </div>
      )}

      <div className="favorites-table-wrapper">
        <table className="favorites-table">
          <thead>
            <tr>
              <th>FILE NAME</th>
              <th>TYPE</th>
              <th>SIZE</th>
              <th>DATE ADDED</th>
              <th></th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5}>
                  <div className="favorites-empty">
                    <RefreshCw size={25} className="favorites-loading-icon" />
                    <p>Loading your favorites...</p>
                  </div>
                </td>
              </tr>
            ) : filteredFiles.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <div className="favorites-empty">
                    <Star size={35} />

                    <h3>
                      {search
                        ? 'No matching files found'
                        : 'No favorite files yet'}
                    </h3>

                    <p>
                      {search
                        ? 'Try another search term.'
                        : 'Add a star to any file in My Files to see it here.'}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredFiles.map((file) => {
                const FileIcon = getFileIcon(file);
                const fileColor = getFileColor(file);

                return (
                  <tr key={file.id}>
                    <td>
                      <div className="favorites-file-name">
                        <div className={`favorites-file-icon ${fileColor}`}>
                          <FileIcon size={19} />
                        </div>

                        <span title={file.name}>
                          {file.name}
                        </span>
                      </div>
                    </td>

                    <td className="favorites-muted">
                      {formatFileType(file)}
                    </td>

                    <td className="favorites-muted">
                      {formatFileSize(file.size_bytes)}
                    </td>

                    <td className="favorites-date">
                      {new Date(file.created_at).toLocaleDateString()}
                    </td>

                    <td>
                      <div className="favorites-row-actions">
                        <button
                          type="button"
                          className="favorites-star-button"
                          onClick={() => handleRemoveFavorite(file)}
                          title="Remove from Favorites"
                          aria-label={`Remove ${file.name} from favorites`}
                        >
                          <Star size={16} fill="currentColor" />
                        </button>

                        <button
                          type="button"
                          className="favorites-more-button"
                          onClick={() => handlePreview(file)}
                          title="Preview file"
                          aria-label={`Preview ${file.name}`}
                        >
                          <Eye size={18} />
                        </button>

                        <button
                          type="button"
                          className="favorites-more-button"
                          onClick={() => handleDownload(file)}
                          title="Download file"
                          aria-label={`Download ${file.name}`}
                        >
                          <Download size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="favorites-footer">
        <div className="favorites-footer-icon">
          <Folder size={19} />
        </div>

        <div className="favorites-footer-content">
          <strong>Make your collection yours</strong>

          <span>
            Add a star to any file to keep it in your favorites.
          </span>
        </div>

        <div className="favorites-footer-star">
          <Star size={17} />
        </div>
      </div>

      {previewFile && (
        <div
          className="my-files-preview-overlay"
          onClick={closePreview}
        >
          <div
            className="my-files-preview-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="my-files-preview-header">
              <div>
                <Eye size={18} />
                <strong title={previewFile.name}>
                  {previewFile.name}
                </strong>
              </div>

              <button
                onClick={closePreview}
                title="Close preview"
                aria-label="Close preview"
              >
                <X size={20} />
              </button>
            </div>

            <div className="my-files-preview-content">
              {previewLoading ? (
                <div className="my-files-preview-status">
                  <RefreshCw className="my-files-loading-icon" size={30} />
                  <p>Preparing your preview...</p>
                </div>
              ) : previewError ? (
                <div className="my-files-preview-status">
                  <FileWarning size={35} />
                  <p>{previewError}</p>
                </div>
              ) : (
                renderPreview()
              )}
            </div>
          </div>
        </div>
      )}

    </section>
  );
}

export default Favorites;