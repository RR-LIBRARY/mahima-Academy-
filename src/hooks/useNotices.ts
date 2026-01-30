import { useState, useEffect, useCallback } from "react";
import { apiGet, apiPost, apiPatch, apiDelete } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

type AppRole = 'admin' | 'teacher' | 'student';

export interface Notice {
  id: number;
  title: string;
  content: string;
  authorId: number | null;
  isPinned: boolean;
  targetRole: AppRole | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface NoticeInput {
  title: string;
  content: string;
  isPinned?: boolean;
  targetRole?: AppRole | null;
  expiresAt?: string;
}

export const useNotices = () => {
  const { user, isAdmin, isTeacher } = useAuth();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNotices = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await apiGet<any[]>('/api/notices');

      const now = new Date();
      const activeNotices: Notice[] = (data || [])
        .filter((notice) => {
          if (!notice.expiresAt) return true;
          return new Date(notice.expiresAt) > now;
        })
        .map((n) => ({
          id: n.id,
          title: n.title,
          content: n.content,
          authorId: n.authorId,
          isPinned: n.isPinned || false,
          targetRole: n.targetRole,
          expiresAt: n.expiresAt,
          createdAt: n.createdAt,
        }));

      setNotices(activeNotices);
    } catch (err: any) {
      console.error("Error fetching notices:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const createNotice = useCallback(async (input: NoticeInput): Promise<boolean> => {
    if (!user || (!isAdmin && !isTeacher)) {
      toast.error("You don't have permission to create notices");
      return false;
    }

    try {
      await apiPost('/api/notices', input);

      toast.success("Notice created successfully!");
      await fetchNotices();
      return true;
    } catch (err: any) {
      console.error("Error creating notice:", err);
      toast.error(err.message || "Failed to create notice");
      return false;
    }
  }, [user, isAdmin, isTeacher, fetchNotices]);

  const updateNotice = useCallback(async (id: number, input: Partial<NoticeInput>): Promise<boolean> => {
    try {
      await apiPatch(`/api/notices/${id}`, input);

      toast.success("Notice updated successfully!");
      await fetchNotices();
      return true;
    } catch (err: any) {
      console.error("Error updating notice:", err);
      toast.error(err.message || "Failed to update notice");
      return false;
    }
  }, [fetchNotices]);

  const deleteNotice = useCallback(async (id: number): Promise<boolean> => {
    try {
      await apiDelete(`/api/notices/${id}`);

      toast.success("Notice deleted successfully!");
      await fetchNotices();
      return true;
    } catch (err: any) {
      console.error("Error deleting notice:", err);
      toast.error(err.message || "Failed to delete notice");
      return false;
    }
  }, [fetchNotices]);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  return {
    notices,
    loading,
    error,
    fetchNotices,
    createNotice,
    updateNotice,
    deleteNotice,
  };
};
