import { supabase } from '../supabase/client';

export interface CloudFolder {
  id: string;
  user_id: string;
  name: string;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
}

// Get all folders belonging to the current user
export async function getFolders() {
  const { data, error } = await supabase
    .from('folders')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data as CloudFolder[];
}

// Create a new folder
export async function createFolder(
  name: string,
  parentId: string | null = null
) {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('You must be logged in to create a folder.');
  }

  const folderName = name.trim();

  if (!folderName) {
    throw new Error('Folder name cannot be empty.');
  }

  const { data, error } = await supabase
    .from('folders')
    .insert({
      user_id: user.id,
      name: folderName,
      parent_id: parentId,
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as CloudFolder;
}

// Rename an existing folder
export async function renameFolder(
  folderId: string,
  newName: string
) {
  const folderName = newName.trim();

  if (!folderName) {
    throw new Error('Folder name cannot be empty.');
  }

  const { data, error } = await supabase
    .from('folders')
    .update({
      name: folderName,
      updated_at: new Date().toISOString(),
    })
    .eq('id', folderId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as CloudFolder;
}

// Delete an empty folder
export async function deleteFolder(folderId: string) {
  // Check whether the folder contains files
  const { data: files, error: filesError } = await supabase
    .from('files')
    .select('id')
    .eq('folder_id', folderId)
    .limit(1);

  if (filesError) {
    throw filesError;
  }

  if (files && files.length > 0) {
    throw new Error(
      'This folder is not empty. Move or delete its files first.'
    );
  }

  // Check whether the folder contains subfolders
  const { data: subfolders, error: foldersError } = await supabase
    .from('folders')
    .select('id')
    .eq('parent_id', folderId)
    .limit(1);

  if (foldersError) {
    throw foldersError;
  }

  if (subfolders && subfolders.length > 0) {
    throw new Error(
      'This folder contains subfolders. Remove them first.'
    );
  }

  const { error } = await supabase
    .from('folders')
    .delete()
    .eq('id', folderId);

  if (error) {
    throw error;
  }
}