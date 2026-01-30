/**
 * Notices.tsx
 * ============
 * Announcements and notices board.
 */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Layout/Header";
import Sidebar from "@/components/Layout/Sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useNotices } from "@/hooks/useNotices";
import { useAuth } from "@/contexts/AuthContext";
import { 
  ArrowLeft, Bell, Pin, Plus, Loader2, 
  Calendar, AlertCircle, Trash2 
} from "lucide-react";

const Notices = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, isTeacher, isLoading: authLoading } = useAuth();
  const { notices, loading, createNotice, deleteNotice } = useNotices();
  
  // Create form state
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [creating, setCreating] = useState(false);

  const canManage = isAdmin || isTeacher;

  // Handle create notice
  const handleCreate = async () => {
    if (!title || !content) return;
    
    setCreating(true);
    const success = await createNotice({ title, content, isPinned });
    setCreating(false);
    
    if (success) {
      setShowCreate(false);
      setTitle("");
      setContent("");
      setIsPinned(false);
    }
  };

  // Auth redirect
  if (!authLoading && !isAuthenticated) {
    navigate("/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <Header onMenuClick={() => setSidebarOpen(true)} />

      {/* Page Header */}
      <div className="bg-primary px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/dashboard")}
            className="text-primary-foreground hover:bg-primary-foreground/10"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold text-primary-foreground">Notices</h1>
        </div>
        {canManage && (
          <Button 
            variant="secondary" 
            size="sm"
            onClick={() => setShowCreate(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            New Notice
          </Button>
        )}
      </div>

      <main className="flex-1 p-4 space-y-4">
        {/* Create Notice Form */}
        {showCreate && canManage && (
          <Card className="border-primary/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                Create Notice
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                placeholder="Notice Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <Textarea
                placeholder="Notice content..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={4}
              />
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="rounded border-border"
                />
                <span className="text-sm">Pin this notice</span>
              </label>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => setShowCreate(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleCreate} 
                  disabled={creating || !title || !content}
                  className="flex-1"
                >
                  {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Publish"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Notices List */}
        {loading ? (
          <div className="py-12 text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
          </div>
        ) : notices.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <Bell className="h-12 w-12 mx-auto mb-3 opacity-20" />
              <p>No notices at the moment</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {notices.map((notice) => (
              <Card 
                key={notice.id} 
                className={`transition-all ${notice.isPinned ? 'border-primary/30 bg-primary/5' : ''}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        {notice.isPinned && (
                          <Pin className="h-4 w-4 text-primary" />
                        )}
                        <h3 className="font-semibold text-foreground">{notice.title}</h3>
                        {notice.targetRole && (
                          <Badge variant="outline" className="text-xs">
                            {notice.targetRole}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                        {notice.content}
                      </p>
                      <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(notice.createdAt).toLocaleDateString()}
                        </span>
                        {notice.expiresAt && (
                          <span className="flex items-center gap-1 text-amber-600">
                            <AlertCircle className="h-3 w-3" />
                            Expires: {new Date(notice.expiresAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    {canManage && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteNotice(notice.id)}
                        className="text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Notices;
