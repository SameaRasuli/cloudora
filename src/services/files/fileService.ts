import { supabase } from '../supabase/client';

const BUCKET_NAME = 'cloudora-files';
const STORAGE_LIMIT_BYTES = 1024 * 1024 * 1024; // 1 GB

// Types

export interface CloudFile {
  id: string;
  user_id: string;
  name: string;
  storage_path: string;
  mime_type: string | null;
  size_bytes: number;
  is_favorite: boolean;
  folder_id: string | null;
  deleted_at: string | null;
  last_opened_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StorageUsage {
  usedBytes: number;
  limitBytes: number;
  availableBytes: number;
  percentage: number;
}

// Get current user's storage usage

export async function getStorageUsage(): Promise<StorageUsage> {
  const { data, error } = await supabase
    .from('files')
    .select('size_bytes');

  if (error) {
    throw error;
  }

  const usedBytes = (data ?? []).reduce(
    (total, file) => total + Number(file.size_bytes),
    0
  );

  const availableBytes = Math.max(
    STORAGE_LIMIT_BYTES - usedBytes,
    0
  );

  const percentage =
    (usedBytes / STORAGE_LIMIT_BYTES) * 100;

  return {
    usedBytes,
    limitBytes: STORAGE_LIMIT_BYTES,
    availableBytes,
    percentage,
  };
}

// Upload a file, optionally inside a folder

export async function uploadFile(
  file: File,
  folderId: string | null = null
): Promise<CloudFile> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('You must be logged in to upload files.');
  }

  const currentUsage = await getStorageUsage();

  if (currentUsage.usedBytes + file.size > STORAGE_LIMIT_BYTES) {
    throw new Error('STORAGE_LIMIT_EXCEEDED');
  }

  const uniqueName = `${crypto.randomUUID()}-${file.name}`;
  const storagePath = `${user.id}/${uniqueName}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || 'application/octet-stream',
    });

  if (uploadError) {
    throw uploadError;
  }

  const { data, error: insertError } = await supabase
    .from('files')
    .insert({
      user_id: user.id,
      name: file.name,
      storage_path: storagePath,
      mime_type: file.type || null,
      size_bytes: file.size,
      folder_id: folderId,
    })
    .select()
    .single();

  if (insertError) {
    await supabase.storage
      .from(BUCKET_NAME)
      .remove([storagePath]);

    if (insertError.message.includes('STORAGE_LIMIT_EXCEEDED')) {
      throw new Error('STORAGE_LIMIT_EXCEEDED');
    }

    throw insertError;
  }

  return data as CloudFile;
}

// Get files from a specific folder
// null means root directory

export async function getFiles(
  folderId: string | null = null
): Promise<CloudFile[]> {
  let query = supabase
    .from('files')
    .select('*')
    .is('deleted_at', null);

  if (folderId === null) {
    query = query.is('folder_id', null);
  } else {
    query = query.eq('folder_id', folderId);
  }

  const { data, error } = await query.order('created_at', {
    ascending: false,
  });

  if (error) {
    throw error;
  }

  return (data ?? []) as CloudFile[];
}

// Move a file into another folder or back to root

export async function moveFileToFolder(
  fileId: string,
  folderId: string | null
): Promise<CloudFile> {
  const { data, error } = await supabase
    .from('files')
    .update({
      folder_id: folderId,
      updated_at: new Date().toISOString(),
    })
    .eq('id', fileId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as CloudFile;
}

// Mark a file as opened

export async function markFileOpened(fileId: string) {
  const { error } = await supabase
    .from('files')
    .update({
      last_opened_at: new Date().toISOString(),
    })
    .eq('id', fileId);

  if (error) {
    throw error;
  }
}

// Get recently opened files

export async function getRecentFiles(): Promise<CloudFile[]> {
  const { data, error } = await supabase
    .from('files')
    .select('*')
    .is('deleted_at', null)
    .not('last_opened_at', 'is', null)
    .order('last_opened_at', { ascending: false })
    .limit(20);

  if (error) {
    throw error;
  }

  return (data ?? []) as CloudFile[];
}

// Move a file to Trash

export async function moveToTrash(fileId: string) {
  const { error } = await supabase
    .from('files')
    .update({
      deleted_at: new Date().toISOString(),
    })
    .eq('id', fileId);

  if (error) {
    throw error;
  }
}

// Restore a file from Trash

export async function restoreFile(fileId: string) {
  const { error } = await supabase
    .from('files')
    .update({
      deleted_at: null,
    })
    .eq('id', fileId);

  if (error) {
    throw error;
  }
}

// Get files in Trash

export async function getTrashFiles(): Promise<CloudFile[]> {
  const { data, error } = await supabase
    .from('files')
    .select('*')
    .not('deleted_at', 'is', null)
    .order('deleted_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as CloudFile[];
}

// Permanently delete a file

export async function permanentlyDeleteFile(file: CloudFile) {
  const { error: storageError } = await supabase.storage
    .from(BUCKET_NAME)
    .remove([file.storage_path]);

  if (storageError) {
    throw storageError;
  }

  const { error: databaseError } = await supabase
    .from('files')
    .delete()
    .eq('id', file.id);

  if (databaseError) {
    throw databaseError;
  }
}

// Add or remove a file from Favorites

export async function toggleFavorite(
  fileId: string,
  isFavorite: boolean
) {
  const { error } = await supabase
    .from('files')
    .update({
      is_favorite: isFavorite,
    })
    .eq('id', fileId);

  if (error) {
    throw error;
  }
}

// Get favorite files

export async function getFavoriteFiles(): Promise<CloudFile[]> {
  const { data, error } = await supabase
    .from('files')
    .select('*')
    .eq('is_favorite', true)
    .is('deleted_at', null)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as CloudFile[];
}

// Download a file

export async function downloadFile(file: CloudFile) {
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .download(file.storage_path);

  if (error) {
    throw error;
  }

  const downloadUrl = URL.createObjectURL(data);
  const link = document.createElement('a');

  link.href = downloadUrl;
  link.download = file.name;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(downloadUrl);
}