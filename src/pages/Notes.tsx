import { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Pin,
  Trash2,
  FileText,
  Clock,
  Save,
  X,
  AlertTriangle,
} from 'lucide-react';

import {
  type CloudNote,
  getNotes,
  createNote,
  updateNote,
  deleteNote,
} from '../services/notes/noteService';

import './Notes.css';

export default function Notes() {
  const [notes, setNotes] = useState<CloudNote[]>([]);
  const [activeNote, setActiveNote] = useState<CloudNote | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [noteToDelete, setNoteToDelete] = useState<CloudNote | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Load notes
  useEffect(() => {
    async function loadNotes() {
      try {
        setLoading(true);
        const data = await getNotes();

        setNotes(data);

        if (data.length > 0) {
          setActiveNote(data[0]);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to load notes.'
        );
      } finally {
        setLoading(false);
      }
    }

    loadNotes();
  }, []);

  // Auto-save note changes
  useEffect(() => {
    if (!activeNote) return;

    const timer = setTimeout(async () => {
      try {
        setSaving(true);

        const updated = await updateNote(activeNote.id, {
          title: activeNote.title,
          content: activeNote.content,
        });

        setNotes((previous) =>
          previous.map((note) =>
            note.id === updated.id ? updated : note
          )
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to save note.'
        );
      } finally {
        setSaving(false);
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [activeNote?.title, activeNote?.content]);

  // Create note
  async function handleCreateNote() {
    try {
      setError('');

      const note = await createNote('Untitled Note', '');

      setNotes((previous) => [note, ...previous]);
      setActiveNote(note);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create note.'
      );
    }
  }

  // Edit title and content
  function handleChange(
    field: 'title' | 'content',
    value: string
  ) {
    if (!activeNote) return;

    setActiveNote({
      ...activeNote,
      [field]: value,
    });

    setNotes((previous) =>
      previous.map((note) =>
        note.id === activeNote.id
          ? { ...note, [field]: value }
          : note
      )
    );
  }

  // Pin or unpin note
  async function handleTogglePin(note: CloudNote) {
    try {
      const updated = await updateNote(note.id, {
        is_pinned: !note.is_pinned,
      });

      setNotes((previous) =>
        previous.map((item) =>
          item.id === updated.id ? updated : item
        )
      );

      if (activeNote?.id === updated.id) {
        setActiveNote(updated);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to pin note.'
      );
    }
  }

  // Open delete confirmation modal
  function handleDeleteNote(note: CloudNote) {
    setNoteToDelete(note);
  }

  // Confirm note deletion
  async function confirmDeleteNote() {
    if (!noteToDelete || deleting) return;

    try {
      setDeleting(true);
      setError('');

      await deleteNote(noteToDelete.id);

      const remaining = notes.filter(
        (item) => item.id !== noteToDelete.id
      );

      setNotes(remaining);

      if (activeNote?.id === noteToDelete.id) {
        setActiveNote(remaining[0] ?? null);
      }

      setNoteToDelete(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete note.'
      );
    } finally {
      setDeleting(false);
    }
  }

  // Search notes
  const filteredNotes = notes.filter((note) => {
    const query = search.toLowerCase();

    return (
      note.title.toLowerCase().includes(query) ||
      note.content.toLowerCase().includes(query)
    );
  });

  if (loading) {
    return (
      <div className="notes-loading">
        <div className="notes-spinner" />
        <p>Loading your notes...</p>
      </div>
    );
  }

  return (
    <div className="notes-page">
      <div className="notes-header">
        <div>
          <h1>My Notes</h1>
          <p>Keep your thoughts and ideas in one place.</p>
        </div>

        <button
          className="notes-create-btn"
          onClick={handleCreateNote}
        >
          <Plus size={18} />
          New Note
        </button>
      </div>

      {error && (
        <div className="notes-error">
          {error}
          <button onClick={() => setError('')}>×</button>
        </div>
      )}

      <div className="notes-workspace">
        <aside className="notes-sidebar">
          <div className="notes-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search notes..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="notes-list-header">
            <span>ALL NOTES</span>
            <span>{filteredNotes.length}</span>
          </div>

          <div className="notes-list">
            {filteredNotes.length === 0 ? (
              <div className="notes-empty-list">
                <FileText size={28} />
                <p>No notes found</p>
              </div>
            ) : (
              filteredNotes.map((note) => (
                <button
                  key={note.id}
                  className={`notes-list-item ${
                    activeNote?.id === note.id ? 'active' : ''
                  }`}
                  onClick={() => setActiveNote(note)}
                >
                  <div className="notes-list-item-top">
                    <span>
                      {note.title || 'Untitled Note'}
                    </span>

                    {note.is_pinned && <Pin size={14} />}
                  </div>

                  <p>
                    {note.content || 'No additional text'}
                  </p>

                  <small>
                    {new Date(note.updated_at).toLocaleDateString()}
                  </small>
                </button>
              ))
            )}
          </div>
        </aside>

        <main className="notes-editor">
          {activeNote ? (
            <>
              <div className="notes-editor-toolbar">
                <div className="notes-save-status">
                  {saving ? (
                    <>
                      <Clock size={15} />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={15} />
                      Auto-saved
                    </>
                  )}
                </div>

                <div className="notes-editor-actions">
                  <button
                    title="Pin note"
                    onClick={() => handleTogglePin(activeNote)}
                  >
                    <Pin
                      size={18}
                      fill={
                        activeNote.is_pinned
                          ? 'currentColor'
                          : 'none'
                      }
                    />
                  </button>

                  <button
                    title="Delete note"
                    onClick={() => handleDeleteNote(activeNote)}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <input
                className="notes-title-input"
                type="text"
                placeholder="Note title..."
                value={activeNote.title}
                onChange={(event) =>
                  handleChange('title', event.target.value)
                }
              />

              <div className="notes-editor-date">
                Last updated:{' '}
                {new Date(activeNote.updated_at).toLocaleString()}
              </div>

              <textarea
                className="notes-content-input"
                placeholder="Start writing your thoughts..."
                value={activeNote.content}
                onChange={(event) =>
                  handleChange('content', event.target.value)
                }
              />
            </>
          ) : (
            <div className="notes-no-selection">
              <FileText size={48} />
              <h2>No note selected</h2>
              <p>Create a new note to get started.</p>

              <button
                className="notes-create-btn"
                onClick={handleCreateNote}
              >
                <Plus size={18} />
                Create Note
              </button>
            </div>
          )}
        </main>
      </div>

      {/* Delete Confirmation Modal */}
      {noteToDelete && (
        <div
          className="notes-modal-overlay"
          onClick={() => !deleting && setNoteToDelete(null)}
        >
          <div
            className="notes-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-note-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="notes-modal-close"
              onClick={() => setNoteToDelete(null)}
              disabled={deleting}
              aria-label="Close dialog"
            >
              <X size={19} />
            </button>

            <div className="notes-modal-icon">
              <AlertTriangle size={27} />
            </div>

            <h2 id="delete-note-title">Delete this note?</h2>

            <p>
              Are you sure you want to delete{' '}
              <strong>
                "{noteToDelete.title || 'Untitled Note'}"
              </strong>
              ? This action cannot be undone.
            </p>

            <div className="notes-modal-actions">
              <button
                className="notes-modal-cancel"
                onClick={() => setNoteToDelete(null)}
                disabled={deleting}
              >
                Cancel
              </button>

              <button
                className="notes-modal-delete"
                onClick={confirmDeleteNote}
                disabled={deleting}
              >
                <Trash2 size={16} />
                {deleting ? 'Deleting...' : 'Delete Note'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}