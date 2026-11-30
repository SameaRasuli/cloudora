import { useEffect, useState } from 'react';

import {
  Trash2,
  Search,
  FileText,
  Image,
  FileSpreadsheet,
  File,
  Video,
  RotateCcw,
  MoreHorizontal,
  AlertCircle,
  LoaderCircle,
} from 'lucide-react';

import {
  type CloudFile,
  getTrashFiles,
  restoreFile,
  permanentlyDeleteFile,
} from '../../services/files/fileService';

import {
  type CloudNote,
  getTrashNotes,
  restoreNote,
  permanentlyDeleteNote,
} from '../../services/notes/noteService';

import { useDialog } from '../../context/DialogContext';

import './Trash.css';

function Trash() {
  const { showConfirm } = useDialog();

  const [files, setFiles] = useState<CloudFile[]>([]);
  const [notes, setNotes] = useState<CloudNote[]>([]);

  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [processingId, setProcessingId] = useState<string | null>(null);
  const [emptying, setEmptying] = useState(false);

  const totalItems = files.length + notes.length;

  // Load deleted files and notes
  const loadTrash = async () => {
    try {
      setLoading(true);
      setError('');

      const [fileData, noteData] = await Promise.all([
        getTrashFiles(),
        getTrashNotes(),
      ]);

      setFiles(fileData);
      setNotes(noteData);
    } catch (err) {
      console.error('Error loading trash:', err);
      setError('Unable to load your deleted files and notes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTrash();
  }, []);

  // Format file size
  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';

    const units = ['Bytes', 'KB', 'MB', 'GB'];
    const index = Math.floor(Math.log(bytes) / Math.log(1024));

    return `${(bytes / Math.pow(1024, index)).toFixed(1)} ${units[index]}`;
  };

  // Format deleted date
  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Get file information
  const getFileInfo = (file: CloudFile) => {
    const mime = file.mime_type || '';

    if (mime.startsWith('image/')) {
      return { icon: Image, color: 'image', type: 'Image' };
    }

    if (mime.startsWith('video/')) {
      return { icon: Video, color: 'video', type: 'Video' };
    }

    if (
      mime.includes('spreadsheet') ||
      mime.includes('excel')
    ) {
      return {
        icon: FileSpreadsheet,
        color: 'excel',
        type: 'Spreadsheet',
      };
    }

    if (
      mime.includes('word') ||
      mime.includes('document')
    ) {
      return {
        icon: FileText,
        color: 'word',
        type: 'Document',
      };
    }

    if (mime.includes('pdf')) {
      return {
        icon: FileText,
        color: 'pdf',
        type: 'PDF Document',
      };
    }

    return {
      icon: File,
      color: 'archive',
      type: 'File',
    };
  };

  // Restore file
  const handleRestoreFile = async (file: CloudFile) => {
    try {
      setProcessingId(`file-${file.id}`);
      setError('');

      await restoreFile(file.id);

      setFiles((previous) =>
        previous.filter((item) => item.id !== file.id)
      );
    } catch (err) {
      console.error('Restore error:', err);
      setError(`Unable to restore "${file.name}".`);
    } finally {
      setProcessingId(null);
    }
  };

  // Restore note
  const handleRestoreNote = async (note: CloudNote) => {
    try {
      setProcessingId(`note-${note.id}`);
      setError('');

      await restoreNote(note.id);

      setNotes((previous) =>
        previous.filter((item) => item.id !== note.id)
      );
    } catch (err) {
      console.error('Note restore error:', err);
      setError('Unable to restore this note.');
    } finally {
      setProcessingId(null);
    }
  };

  // Permanently delete file
  const handlePermanentDeleteFile = async (file: CloudFile) => {
    const confirmed = await showConfirm({
      title: 'Permanently Delete File',
      message: `Are you sure you want to permanently delete "${file.name}"? This action cannot be undone.`,
      confirmText: 'Delete Permanently',
      cancelText: 'Keep File',
      variant: 'danger',
    });

    if (!confirmed) return;

    try {
      setProcessingId(`file-${file.id}`);
      setError('');

      await permanentlyDeleteFile(file);

      setFiles((previous) =>
        previous.filter((item) => item.id !== file.id)
      );
    } catch (err) {
      console.error('Delete error:', err);
      setError(`Unable to permanently delete "${file.name}".`);
    } finally {
      setProcessingId(null);
    }
  };

  // Permanently delete note
  const handlePermanentDeleteNote = async (note: CloudNote) => {
    const confirmed = await showConfirm({
      title: 'Permanently Delete Note',
      message: `Are you sure you want to permanently delete "${note.title || 'Untitled note'}"? This action cannot be undone.`,
      confirmText: 'Delete Permanently',
      cancelText: 'Keep Note',
      variant: 'danger',
    });

    if (!confirmed) return;

    try {
      setProcessingId(`note-${note.id}`);
      setError('');

      await permanentlyDeleteNote(note.id);

      setNotes((previous) =>
        previous.filter((item) => item.id !== note.id)
      );
    } catch (err) {
      console.error('Note delete error:', err);
      setError('Unable to permanently delete this note.');
    } finally {
      setProcessingId(null);
    }
  };

  // Empty trash
  const handleEmptyTrash = async () => {
    if (totalItems === 0) return;

    const confirmed = await showConfirm({
      title: 'Empty Trash',
      message: `Are you sure you want to permanently delete all ${totalItems} items (${files.length} files and ${notes.length} notes)? This action cannot be undone.`,
      confirmText: 'Empty Trash',
      cancelText: 'Cancel',
      variant: 'danger',
    });

    if (!confirmed) return;

    try {
      setEmptying(true);
      setError('');

      for (const file of files) {
        await permanentlyDeleteFile(file);
      }

      for (const note of notes) {
        await permanentlyDeleteNote(note.id);
      }

      setFiles([]);
      setNotes([]);
    } catch (err) {
      console.error('Empty trash error:', err);

      setError(
        'Some items could not be deleted. Please try again.'
      );

      await loadTrash();
    } finally {
      setEmptying(false);
    }
  };

  // Search files and notes
  const filteredFiles = files.filter((file) =>
    file.name.toLowerCase().includes(search.toLowerCase())
  );

  const filteredNotes = notes.filter((note) =>
    `${note.title} ${note.content}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const hasResults =
    filteredFiles.length > 0 || filteredNotes.length > 0;

  return (
    <section className="trash-page">

      {/* HEADER */}
      <div className="trash-header">
        <div className="trash-heading">
          <div className="trash-heading-icon">
            <Trash2 size={21} />
          </div>

          <div>
            <h1>Trash</h1>
            <p>Manage your deleted files and notes.</p>
          </div>
        </div>

        <button
          type="button"
          className="trash-empty-button"
          onClick={handleEmptyTrash}
          disabled={totalItems === 0 || emptying}
        >
          {emptying ? 'Emptying...' : 'Empty Trash'}
        </button>
      </div>

      {/* SUMMARY */}
      <div className="trash-summary">
        <div className="trash-summary-content">
          <span className="trash-eyebrow">
            RECENTLY DELETED
          </span>

          <h2>
            Nothing is lost <span>just yet.</span>
          </h2>

          <p>
            Your deleted files and notes stay here until you
            restore or permanently delete them.
          </p>
        </div>

        <div className="trash-summary-visual">
          <Trash2 size={38} strokeWidth={1.4} />
        </div>
      </div>

      {/* NOTICE */}
      <div className="trash-notice">
        <AlertCircle size={17} />

        <p>
          Deleted files are kept in the trash for{' '}
          <strong>30 days</strong>. After that, they may be
          permanently removed.
        </p>
      </div>

      {/* ERROR */}
      {error && (
        <div className="trash-error">
          {error}
        </div>
      )}

      {/* TOOLBAR */}
      <div className="trash-toolbar">
        <div className="trash-toolbar-title">
          <h2>Deleted items</h2>
          <span>{totalItems} items</span>
        </div>

        <div className="trash-search">
          <Search size={17} />

          <input
            type="text"
            placeholder="Search deleted items..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="trash-table-wrapper">
        <table className="trash-table">
          <thead>
            <tr>
              <th>NAME</th>
              <th>TYPE</th>
              <th>SIZE</th>
              <th>DATE DELETED</th>
              <th>ACTIONS</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5}>
                  <div className="trash-empty-state">
                    <LoaderCircle
                      className="trash-loading-icon"
                      size={28}
                    />
                    <p>Loading deleted items...</p>
                  </div>
                </td>
              </tr>
            ) : !hasResults ? (
              <tr>
                <td colSpan={5}>
                  <div className="trash-empty-state">
                    <Trash2 size={30} />

                    <h3>
                      {search
                        ? 'No matching items found'
                        : 'Your trash is empty'}
                    </h3>

                    <p>
                      {search
                        ? 'Try searching with another name.'
                        : 'Deleted files and notes will appear here.'}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              <>
                {/* DELETED FILES */}
                {filteredFiles.map((file) => {
                  const info = getFileInfo(file);
                  const FileIcon = info.icon;
                  const isProcessing =
                    processingId === `file-${file.id}`;

                  return (
                    <tr key={`file-${file.id}`}>
                      <td>
                        <div className="trash-file-name">
                          <div
                            className={`trash-file-icon ${info.color}`}
                          >
                            <FileIcon size={19} />
                          </div>

                         <span title={file.name}>{file.name}</span> 
                        </div>
                      </td>

                      <td className="trash-muted">
                        {info.type}
                      </td>

                      <td className="trash-muted">
                        {formatSize(Number(file.size_bytes))}
                      </td>

                      <td className="trash-date">
                        {file.deleted_at
                          ? formatDate(file.deleted_at)
                          : '-'}
                      </td>

                      <td>
                        <div className="trash-row-actions">
                          <button
                            type="button"
                            className="trash-restore-button"
                            title="Restore file"
                            aria-label={`Restore ${file.name}`}
                            onClick={() =>
                              handleRestoreFile(file)
                            }
                            disabled={isProcessing || emptying}
                          >
                            <RotateCcw size={15} />
                            Restore
                          </button>

                          <button
                            type="button"
                            className="trash-more-button"
                            title="Permanently delete"
                            aria-label={`Permanently delete ${file.name}`}
                            onClick={() =>
                              handlePermanentDeleteFile(file)
                            }
                            disabled={isProcessing || emptying}
                          >
                            <MoreHorizontal size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {/* DELETED NOTES */}
                {filteredNotes.map((note) => {
                  const isProcessing =
                    processingId === `note-${note.id}`;

                  return (
                    <tr key={`note-${note.id}`}>
                      <td>
                        <div className="trash-file-name">
                          <div className="trash-file-icon word">
                            <FileText size={19} />
                          </div>

                          <span title={note.title || 'Untitled note'}>
                            {note.title || 'Untitled note'}
                        </span>
                        </div>
                      </td>

                      <td className="trash-muted">
                        Note
                      </td>

                      <td className="trash-muted">
                        -
                      </td>

                      <td className="trash-date">
                        {note.deleted_at
                          ? formatDate(note.deleted_at)
                          : '-'}
                      </td>

                      <td>
                        <div className="trash-row-actions">
                          <button
                            type="button"
                            className="trash-restore-button"
                            title="Restore note"
                            aria-label={`Restore ${note.title || 'note'}`}
                            onClick={() =>
                              handleRestoreNote(note)
                            }
                            disabled={isProcessing || emptying}
                          >
                            <RotateCcw size={15} />
                            Restore
                          </button>

                          <button
                            type="button"
                            className="trash-more-button"
                            title="Permanently delete"
                            aria-label={`Permanently delete ${note.title || 'note'}`}
                            onClick={() =>
                              handlePermanentDeleteNote(note)
                            }
                            disabled={isProcessing || emptying}
                          >
                            <MoreHorizontal size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* FOOTER */}
      <div className="trash-footer">
        <div className="trash-footer-icon">
          <AlertCircle size={18} />
        </div>

        <div className="trash-footer-text">
          <strong>
            Be careful when deleting permanently.
          </strong>

          <span>
            Permanently deleted files and notes cannot be recovered.
          </span>
        </div>
      </div>

    </section>
  );
}

export default Trash;