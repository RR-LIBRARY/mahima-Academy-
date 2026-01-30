import { useState, useCallback } from "react";
import { toast } from "sonner";

export type StorageBucket = 'course-videos' | 'course-materials' | 'receipts';

export interface UploadResult {
  publicUrl: string;
  path: string;
}

export const useStorage = () => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const uploadFile = useCallback(async (
    bucket: StorageBucket,
    file: File,
    folder: string = ''
  ): Promise<UploadResult | null> => {
    try {
      setUploading(true);
      setProgress(0);

      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = folder ? `${folder}/${fileName}` : fileName;

      const publicUrl = URL.createObjectURL(file);
      
      setProgress(100);
      toast.info("File upload to external storage is not yet implemented");
      return { publicUrl, path: filePath };
    } catch (err: any) {
      console.error("Error uploading file:", err);
      toast.error(err.message || "Failed to upload file");
      return null;
    } finally {
      setUploading(false);
    }
  }, []);

  const deleteFile = useCallback(async (
    bucket: StorageBucket,
    path: string
  ): Promise<boolean> => {
    toast.info("File deletion from external storage is not yet implemented");
    return true;
  }, []);

  const getSignedUrl = useCallback(async (
    bucket: StorageBucket,
    path: string,
    expiresIn: number = 3600
  ): Promise<string | null> => {
    return null;
  }, []);

  const listFiles = useCallback(async (
    bucket: StorageBucket,
    folder: string = ''
  ) => {
    return [];
  }, []);

  return {
    uploading,
    progress,
    uploadFile,
    deleteFile,
    getSignedUrl,
    listFiles,
  };
};
