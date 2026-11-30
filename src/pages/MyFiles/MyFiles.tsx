import { useEffect, useRef, useState } from 'react';

import {
  Search,
  Upload,
  Download,
  Trash2,
  FileText,
  Image,
  Video,
  File,
  RefreshCw,
  X,
  Eye,
  Music,
  FileWarning,
  Star,
  Folder,
  FolderPlus,
  ChevronRight,
  Pencil,
  FolderInput,
  ArrowLeft,
} from 'lucide-react';

import {
  type CloudFile,
  uploadFile,
  getFiles,
  downloadFile,
  moveToTrash,
  toggleFavorite,
  markFileOpened,
  moveFileToFolder,
} from '../../services/files/fileService';

import {
  type CloudFolder,
  getFolders,
  createFolder,
  renameFolder,
  deleteFolder,
} from '../../services/files/folderService';

import { supabase } from '../../services/supabase/client';
import { useDialog } from '../../context/DialogContext';

import './MyFiles.css';

function MyFiles() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showConfirm, showPrompt, showSelect } = useDialog();

  const [files, setFiles] = useState<CloudFile[]>([]);
  const [folders, setFolders] = useState<CloudFolder[]>([]);

  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const [error, setError] = useState('');

  const [previewFile, setPreviewFile] = useState<CloudFile | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');

  // Load folders and files
  useEffect(() => {
    loadContent();
  }, []);

  async function loadContent(folderId: string | null = currentFolderId) {
    try {
      setLoading(true);
      setError('');

      const [folderData, fileData] = await Promise.all([
        getFolders(),
        getFiles(folderId),
      ]);

      setFolders(folderData);
      setFiles(fileData);
      setCurrentFolderId(folderId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load your files.'
      );
    } finally {
      setLoading(false);
    }
  }

  // Get folders inside current folder
  const currentFolders = folders.filter(
    (folder) => folder.parent_id === currentFolderId
  );

  // Build breadcrumb path
  function getBreadcrumbs() {
    const breadcrumbs: CloudFolder[] = [];

    let folder = folders.find(
      (item) => item.id === currentFolderId
    );

    while (folder) {
      breadcrumbs.unshift(folder);

      folder = folder.parent_id
        ? folders.find((item) => item.id === folder?.parent_id)
        : undefined;
    }

    return breadcrumbs;
  }

  const breadcrumbs = getBreadcrumbs();

  // Create folder
  async function handleCreateFolder() {
    const name = await showPrompt({
      title: 'Create New Folder',
      message: 'Enter a name for your new folder.',
      placeholder: 'Folder name',
      confirmText: 'Create Folder',
      cancelText: 'Cancel',
      variant: 'info',
    });

    if (name === null) return;

    try {
      setError('');

      await createFolder(name, currentFolderId);

      await loadContent(currentFolderId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to create folder.'
      );
    }
  }

  // Rename folder
  async function handleRenameFolder(folder: CloudFolder) {
    const newName = await showPrompt({
      title: 'Rename Folder',
      message: `Enter a new name for "${folder.name}".`,
      placeholder: 'New folder name',
      defaultValue: folder.name,
      confirmText: 'Save Changes',
      cancelText: 'Cancel',
      variant: 'info',
    });

    if (newName === null) return;

    try {
      setError('');

      await renameFolder(folder.id, newName);

      await loadContent(currentFolderId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to rename folder.'
      );
    }
  }

  // Delete folder
  async function handleDeleteFolder(folder: CloudFolder) {
    const confirmed = await showConfirm({
      title: 'Delete Folder',
      message: `Are you sure you want to delete "${folder.name}"? Only empty folders can be deleted.`,
      confirmText: 'Delete Folder',
      cancelText: 'Keep Folder',
      variant: 'danger',
    });

    if (!confirmed) return;

    try {
      setError('');

      await deleteFolder(folder.id);

      await loadContent(currentFolderId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete folder.'
      );
    }
  }

  // Open folder
  function openFolder(folder: CloudFolder) {
    setSearch('');
    setFilter('all');
    loadContent(folder.id);
  }

  // Navigate to breadcrumb folder
  function navigateToFolder(folderId: string | null) {
    setSearch('');
    setFilter('all');
    loadContent(folderId);
  }

  // Go to parent folder
  function goBack() {
    if (!currentFolderId) return;

    const currentFolder = folders.find(
      (folder) => folder.id === currentFolderId
    );

    if (currentFolder) {
      navigateToFolder(currentFolder.parent_id);
    }
  }

  // File picker
  function openFilePicker() {
    fileInputRef.current?.click();
  }

  // Upload error messages
  function getUploadErrorMessage(err: unknown) {
    if (!(err instanceof Error)) {
      return 'Unable to upload files. Please try again.';
    }

    if (err.message.includes('STORAGE_LIMIT_EXCEEDED')) {
      return 'Your storage is full. Delete some files from Trash or permanently delete files to upload more.';
    }

    if (
      err.message.toLowerCase().includes('maximum allowed size') ||
      err.message.toLowerCase().includes('file size') ||
      err.message.toLowerCase().includes('payload too large')
    ) {
      return 'This file is too large. The maximum file size is 50 MB.';
    }

    return err.message || 'Unable to upload files.';
  }

  // Upload files into current folder
  async function handleUpload(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const selectedFiles = Array.from(event.target.files || []);

    if (selectedFiles.length === 0) return;

    try {
      setUploading(true);
      setError('');

      for (const file of selectedFiles) {
        await uploadFile(file, currentFolderId);
      }

      await loadContent(currentFolderId);
    } catch (err) {
      setError(getUploadErrorMessage(err));
      await loadContent(currentFolderId);
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  // Download file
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

  // Preview file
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

      try {
        await markFileOpened(file.id);
      } catch (activityError) {
        console.error(
          'Unable to record recent file activity:',
          activityError
        );
      }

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

  // Close preview
  function closePreview() {
    setPreviewFile(null);
    setPreviewUrl('');
    setPreviewError('');
    setPreviewLoading(false);
  }

  // Toggle favorite
  async function handleToggleFavorite(file: CloudFile) {
    try {
      setError('');

      await toggleFavorite(file.id, !file.is_favorite);

      setFiles((previousFiles) =>
        previousFiles.map((item) =>
          item.id === file.id
            ? { ...item, is_favorite: !item.is_favorite }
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

  // Move file to Trash
  async function handleMoveToTrash(file: CloudFile) {
    const confirmed = await showConfirm({
      title: 'Move to Trash',
      message: `Are you sure you want to move "${file.name}" to Trash? You can restore it later.`,
      confirmText: 'Move to Trash',
      cancelText: 'Cancel',
      variant: 'warning',
    });

    if (!confirmed) return;

    try {
      setError('');

      await moveToTrash(file.id);

      setFiles((previousFiles) =>
        previousFiles.filter((item) => item.id !== file.id)
      );

      if (previewFile?.id === file.id) {
        closePreview();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to move this file to Trash.'
      );
    }
  }

  // Move file to another folder
  async function handleMoveFile(file: CloudFile) {
    const availableFolders = folders.filter(
      (folder) => folder.id !== file.folder_id
    );

    const options = [
      {
        label: 'Root (main directory)',
        value: '__ROOT__',
      },
      ...availableFolders.map((folder) => ({
        label: folder.name,
        value: folder.id,
      })),
    ];

    const selection = await showSelect({
      title: 'Move File',
      message: `Choose a destination for "${file.name}".`,
      options,
      confirmText: 'Move File',
      cancelText: 'Cancel',
      variant: 'info',
    });

    if (selection === null) return;

    const destinationFolderId =
      selection === '__ROOT__' ? null : selection;

    try {
      setError('');

      await moveFileToFolder(file.id, destinationFolderId);

      await loadContent(currentFolderId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to move this file.'
      );
    }
  }

  // Format file size
  function formatFileSize(bytes: number) {
    if (bytes === 0) return '0 Bytes';

    const units = ['Bytes', 'KB', 'MB', 'GB'];
    const index = Math.floor(Math.log(bytes) / Math.log(1024));

    return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
  }

  // Get file icon
  function getFileIcon(file: CloudFile) {
    const type = file.mime_type || '';

    if (type.startsWith('image/')) {
      return <Image size={22} />;
    }

    if (type.startsWith('video/')) {
      return <Video size={22} />;
    }

    if (type.startsWith('audio/')) {
      return <Music size={22} />;
    }

    if (
      type.includes('pdf') ||
      type.includes('document') ||
      type.includes('text')
    ) {
      return <FileText size={22} />;
    }

    return <File size={22} />;
  }

  // Filter files
  function matchesFilter(file: CloudFile) {
    const type = file.mime_type || '';

    if (filter === 'images') return type.startsWith('image/');
    if (filter === 'videos') return type.startsWith('video/');

    if (filter === 'documents') {
      return (
        type.includes('pdf') ||
        type.includes('document') ||
        type.includes('text') ||
        type.includes('word') ||
        type.includes('spreadsheet') ||
        type.includes('presentation')
      );
    }

    return true;
  }

  // Preview content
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

  // Search and filter
  const filteredFiles = files.filter((file) => {
    const matchesSearch = file.name
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchesSearch && matchesFilter(file);
  });

  // Sort files
  const sortedFiles = [...filteredFiles].sort((a, b) => {
    switch (sortBy) {
      case 'oldest':
        return (
          new Date(a.created_at).getTime() -
          new Date(b.created_at).getTime()
        );

      case 'name':
        return a.name.localeCompare(b.name, undefined, {
          numeric: true,
          sensitivity: 'base',
        });

      case 'largest':
        return Number(b.size_bytes) - Number(a.size_bytes);

      case 'newest':
      default:
        return (
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
        );
    }
  });

  return (
    <div className="my-files">

      {/* Heading */}
      <div className="my-files-heading">
        <div>
          <h1>My Files</h1>
          <p>Manage and organize all your files in one place.</p>
        </div>

        <div className="my-files-heading-actions">
          <button
            className="my-files-upload"
            onClick={handleCreateFolder}
          >
            <FolderPlus size={16} />
            New Folder
          </button>

          <button
            className="my-files-upload"
            onClick={openFilePicker}
            disabled={uploading}
          >
            <Upload size={16} />
            {uploading ? 'Uploading...' : 'Upload Files'}
          </button>
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        hidden
        onChange={handleUpload}
      />

      {/* Breadcrumb */}
      <div className="my-files-breadcrumb">
        <button
          type="button"
          onClick={() => navigateToFolder(null)}
          className={currentFolderId === null ? 'active' : ''}
        >
          My Files
        </button>

        {breadcrumbs.map((folder) => (
          <span key={folder.id} className="my-files-breadcrumb-item">
            <ChevronRight size={15} />

            <button
              type="button"
              onClick={() => navigateToFolder(folder.id)}
              className={
                folder.id === currentFolderId ? 'active' : ''
              }
            >
              {folder.name}
            </button>
          </span>
        ))}
      </div>

      {/* Toolbar */}
      <div className="my-files-toolbar">

        {currentFolderId !== null && (
          <button
            className="my-files-refresh"
            onClick={goBack}
            title="Go back"
          >
            <ArrowLeft size={17} />
          </button>
        )}

        <div className="my-files-search-wrapper">
          <Search size={17} />

          <input
            type="text"
            placeholder="Search files..."
            className="my-files-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          className="my-files-filter"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="all">All Files</option>
          <option value="documents">Documents</option>
          <option value="images">Images</option>
          <option value="videos">Videos</option>
        </select>

        <select
          className="my-files-filter"
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value)}
          aria-label="Sort files"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="name">Name: A to Z</option>
          <option value="largest">Largest First</option>
        </select>

        <button
          className="my-files-refresh"
          onClick={() => loadContent(currentFolderId)}
          title="Refresh files"
          disabled={loading}
        >
          <RefreshCw size={17} />
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="my-files-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="my-files-empty">
          <RefreshCw size={28} className="my-files-loading-icon" />
          <h2>Loading your files...</h2>
          <p>Please wait while we retrieve your files.</p>
        </div>
      ) : (
        <>
          {/* Folders */}
          {!search && (
            <div className="my-files-folders">
              {currentFolders.map((folder) => (
                <div
                  className="my-files-folder-item"
                  key={folder.id}
                >
                  <button
                    type="button"
                    className="my-files-folder-open"
                    onClick={() => openFolder(folder)}
                  >
                    <Folder size={23} />

                    <span>{folder.name}</span>
                  </button>

                  <div className="my-files-folder-actions">
                    <button
                      type="button"
                      title="Rename folder"
                      onClick={() => handleRenameFolder(folder)}
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      title="Delete folder"
                      onClick={() => handleDeleteFolder(folder)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Files */}
          {sortedFiles.length === 0 && currentFolders.length === 0 ? (
            <div className="my-files-empty">
              <div className="empty-icon">☁</div>

              <h2>
                {search || filter !== 'all'
                  ? 'No files found'
                  : 'This folder is empty'}
              </h2>

              <p>
                {search || filter !== 'all'
                  ? 'Try changing your search or filter.'
                  : 'Create a folder or upload your first file.'}
              </p>

              {!search && filter === 'all' && (
                <button
                  className="my-files-upload"
                  onClick={openFilePicker}
                  disabled={uploading}
                >
                  <Upload size={16} />
                  Upload Files
                </button>
              )}
            </div>
          ) : sortedFiles.length > 0 ? (
            <div className="my-files-list">
              {sortedFiles.map((file) => (
                <div className="my-files-item" key={file.id}>
                  <div className="my-files-item-icon">
                    {getFileIcon(file)}
                  </div>

                  <button
                    type="button"
                    className="my-files-item-info my-files-item-preview"
                    onClick={() => handlePreview(file)}
                    title="Preview file"
                  >
                    <strong title={file.name}>{file.name}</strong>

                    <span>
                      {formatFileSize(file.size_bytes)}
                      {' · '}
                      {new Date(file.created_at).toLocaleDateString()}
                    </span>
                  </button>

                  <div className="my-files-item-actions">
                    <button
                      onClick={() => handlePreview(file)}
                      title="Preview"
                      aria-label={`Preview ${file.name}`}
                    >
                      <Eye size={17} />
                    </button>

                    <button
                      onClick={() => handleToggleFavorite(file)}
                      title={
                        file.is_favorite
                          ? 'Remove from Favorites'
                          : 'Add to Favorites'
                      }
                      aria-label={`Toggle favorite for ${file.name}`}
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

                    <button
                      onClick={() => handleMoveFile(file)}
                      title="Move to folder"
                      aria-label={`Move ${file.name}`}
                    >
                      <FolderInput size={17} />
                    </button>

                    <button
                      onClick={() => handleDownload(file)}
                      title="Download"
                      aria-label={`Download ${file.name}`}
                    >
                      <Download size={17} />
                    </button>

                    <button
                      onClick={() => handleMoveToTrash(file)}
                      title="Move to Trash"
                      aria-label={`Move ${file.name} to Trash`}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </>
      )}

      {/* File count */}
      {!loading && (
        <div className="my-files-count">
          {currentFolders.length} folders · {sortedFiles.length} files
        </div>
      )}

      {/* Preview modal */}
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
                  <RefreshCw
                    className="my-files-loading-icon"
                    size={30}
                  />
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
    </div>
  );
}

export default MyFiles;