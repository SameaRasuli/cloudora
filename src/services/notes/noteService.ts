import { supabase } from '../supabase/client';

export interface CloudNote {
  id: string;
  user_id: string;
  title: string;
  content: string;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

// Get all active notes
export async function getNotes(): Promise<CloudNote[]> {
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .is('deleted_at', null)
    .order('is_pinned', { ascending: false })
    .order('updated_at', { ascending: false });

  if (error) throw error;

  return (data ?? []) as CloudNote[];
}

// Get notes in Trash
export async function getTrashNotes(): Promise<CloudNote[]> {
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .not('deleted_at', 'is', null)
    .order('deleted_at', { ascending: false });

  if (error) throw error;

  return (data ?? []) as CloudNote[];
}

// Create a new note
export async function createNote(
  title: string = '',
  content: string = ''
): Promise<CloudNote> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('You must be logged in to create a note.');
  }

  const { data, error } = await supabase
    .from('notes')
    .insert({
      user_id: user.id,
      title,
      content,
    })
    .select()
    .single();

  if (error) throw error;

  return data as CloudNote;
}

// Update an existing active note
export async function updateNote(
  noteId: string,
  updates: {
    title?: string;
    content?: string;
    is_pinned?: boolean;
  }
): Promise<CloudNote> {
  const { data, error } = await supabase
    .from('notes')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', noteId)
    .is('deleted_at', null)
    .select()
    .single();

  if (error) throw error;

  return data as CloudNote;
}

// Move a note to Trash
export async function deleteNote(noteId: string): Promise<void> {
  const { error } = await supabase
    .from('notes')
    .update({
      deleted_at: new Date().toISOString(),
    })
    .eq('id', noteId)
    .is('deleted_at', null);

  if (error) throw error;
}

// Restore a note from Trash
export async function restoreNote(noteId: string): Promise<void> {
  const { error } = await supabase
    .from('notes')
    .update({
      deleted_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', noteId)
    .not('deleted_at', 'is', null);

  if (error) throw error;
}

// Permanently delete a note
export async function permanentlyDeleteNote(
  noteId: string
): Promise<void> {
  const { error } = await supabase
    .from('notes')
    .delete()
    .eq('id', noteId)
    .not('deleted_at', 'is', null);

  if (error) throw error;
}