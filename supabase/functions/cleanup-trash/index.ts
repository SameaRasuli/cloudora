import { withSupabase } from "npm:@supabase/server@1";

const BUCKET_NAME = "cloudora-files";
const RETENTION_DAYS = 30;

export default {
  fetch: withSupabase({ auth: "secret" }, async (req, ctx) => {
    if (req.method !== "POST") {
      return Response.json(
        { success: false, message: "Method not allowed" },
        { status: 405 }
      );
    }

    const supabaseAdmin = ctx.supabaseAdmin;

    try {
      const cutoffDate = new Date(
        Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000
      ).toISOString();

      // Find files that have been in Trash for more than 30 days.
      const { data: expiredFiles, error: fetchError } =
        await supabaseAdmin
          .from("files")
          .select("id, storage_path")
          .not("deleted_at", "is", null)
          .lt("deleted_at", cutoffDate);

      if (fetchError) {
        throw fetchError;
      }

      if (!expiredFiles || expiredFiles.length === 0) {
        return Response.json({
          success: true,
          message: "No expired files found.",
          deletedCount: 0,
          failedCount: 0,
        });
      }

      let deletedCount = 0;

      const failedFiles: {
        id: string;
        error: string;
      }[] = [];

      for (const file of expiredFiles) {
        // First, permanently remove the file from Storage.
        const { error: storageError } = await supabaseAdmin.storage
          .from(BUCKET_NAME)
          .remove([file.storage_path]);

        if (storageError) {
          failedFiles.push({
            id: file.id,
            error: storageError.message,
          });

          continue;
        }

        // Then remove its database record.
        const { error: databaseError } = await supabaseAdmin
          .from("files")
          .delete()
          .eq("id", file.id)
          .not("deleted_at", "is", null)
          .lt("deleted_at", cutoffDate);

        if (databaseError) {
          failedFiles.push({
            id: file.id,
            error: databaseError.message,
          });

          continue;
        }

        deletedCount++;
      }

      return Response.json({
        success: failedFiles.length === 0,
        message: "Trash cleanup completed.",
        deletedCount,
        failedCount: failedFiles.length,
        failedFiles,
      });
    } catch (error) {
      console.error("Trash cleanup error:", error);

      return Response.json(
        {
          success: false,
          message: "Failed to clean up Trash.",
          error: error instanceof Error ? error.message : String(error),
        },
        { status: 500 }
      );
    }
  }),
};