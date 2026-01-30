import { useState, useEffect } from "react";
import { X, FileText, MessageCircle, Download, Eye, ChevronUp, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface LectureModalProps {
  isOpen: boolean;
  onClose: () => void;
  lesson: {
    id: string;
    title: string;
    video_url: string;
    description?: string | null;
    youtube_id?: string | null;
  } | null;
  userId?: string;
}

export const LectureModal = ({ isOpen, onClose, lesson, userId }: LectureModalProps) => {
  const [noteContent, setNoteContent] = useState("");
  const [isPreview, setIsPreview] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Extract YouTube ID from URL
  const getYouTubeId = (url: string): string | null => {
    if (!url) return null;
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /^([a-zA-Z0-9_-]{11})$/,
    ];
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return null;
  };

  const youtubeId = lesson?.youtube_id || (lesson?.video_url ? getYouTubeId(lesson.video_url) : null);

  // Load notes from database
  useEffect(() => {
    const loadNotes = async () => {
      if (!lesson?.id || !userId) {
        // Fall back to localStorage if no user
        const saved = localStorage.getItem(`lecture_note_${lesson?.id}`);
        if (saved) setNoteContent(saved);
        return;
      }

      const { data } = await supabase
        .from("lecture_notes")
        .select("markdown")
        .eq("lesson_id", lesson.id)
        .eq("user_id", userId)
        .maybeSingle();

      if (data?.markdown) {
        setNoteContent(data.markdown);
      } else {
        // Check localStorage as fallback
        const saved = localStorage.getItem(`lecture_note_${lesson.id}`);
        if (saved) setNoteContent(saved);
      }
    };

    if (isOpen && lesson) {
      loadNotes();
    }
  }, [isOpen, lesson?.id, userId]);

  // Auto-save notes
  useEffect(() => {
    if (!lesson?.id || !noteContent) return;

    const timer = setTimeout(async () => {
      // Save to localStorage immediately
      localStorage.setItem(`lecture_note_${lesson.id}`, noteContent);

      // Save to database if logged in
      if (userId) {
        setIsSaving(true);
        try {
          await supabase.from("lecture_notes").upsert({
            lesson_id: lesson.id,
            user_id: userId,
            markdown: noteContent,
            updated_at: new Date().toISOString(),
          }, {
            onConflict: "lesson_id,user_id"
          });
        } catch (err) {
          console.error("Failed to save notes:", err);
        } finally {
          setIsSaving(false);
        }
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [noteContent, lesson?.id, userId]);

  // Download notes as PDF (HTML)
  const handleDownloadNotes = () => {
    if (!noteContent.trim()) {
      toast.error("No notes to download");
      return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Notes - ${lesson?.title || 'Lecture Notes'}</title>
        <style>
          body { font-family: system-ui, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; line-height: 1.6; }
          h1 { color: #1a1a1a; border-bottom: 2px solid #4F46E5; padding-bottom: 10px; }
          pre { background: #f5f5f5; padding: 16px; border-radius: 8px; overflow-x: auto; }
          code { background: #f0f0f0; padding: 2px 6px; border-radius: 4px; }
          .timestamp { color: #666; font-size: 12px; margin-top: 40px; }
        </style>
      </head>
      <body>
        <h1>📝 ${lesson?.title || 'Lecture Notes'}</h1>
        <div style="white-space: pre-wrap;">${noteContent.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
        <p class="timestamp">Downloaded: ${new Date().toLocaleString()}</p>
      </body>
      </html>
    `;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `notes_${lesson?.title?.replace(/\s+/g, '_') || 'lecture'}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Notes downloaded!");
  };

  if (!isOpen || !lesson) return null;

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b bg-background">
        <h1 className="font-semibold text-foreground line-clamp-1 flex-1 mr-4">
          {lesson.title}
        </h1>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-5 w-5" />
        </Button>
      </header>

      {/* Video Player */}
      <div 
        className="relative bg-black aspect-video w-full max-h-[50vh] mahima-player select-none"
        onContextMenu={(e) => e.preventDefault()}
        style={{ 
          WebkitTouchCallout: 'none',
          WebkitUserSelect: 'none',
          touchAction: 'manipulation'
        }}
      >
        {youtubeId ? (
          <>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${youtubeId}?controls=1&rel=0&modestbranding=1&enablejsapi=1&iv_load_policy=3&showinfo=0`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              className="w-full h-full border-0"
            />
            {/* Overlay to block YouTube branding and share button */}
            <div 
              className="absolute top-0 left-0 right-0 h-14 z-30 pointer-events-auto"
              style={{ background: 'transparent' }}
              onClick={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.preventDefault()}
            />
            <div 
              className="absolute top-0 right-0 w-20 h-16 z-30 pointer-events-auto"
              style={{ background: 'transparent' }}
              onClick={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.preventDefault()}
            />
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white/50">
            No video available
          </div>
        )}
      </div>

      {/* Collapsible Notes Section */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Collapse Toggle */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center justify-between px-4 py-3 bg-muted/50 border-y hover:bg-muted/80 transition-colors"
        >
          <span className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <FileText className="h-4 w-4" />
            Show Notes & Description
          </span>
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          )}
        </button>

        {/* Tabs Content */}
        {isExpanded && (
          <div className="flex-1 overflow-hidden">
            <Tabs defaultValue="notes" className="h-full flex flex-col">
              <TabsList className="mx-4 mt-3 justify-start gap-2 bg-transparent h-auto p-0">
                <TabsTrigger 
                  value="notes" 
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full px-4 py-2"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Smart Notes
                </TabsTrigger>
                <TabsTrigger 
                  value="discussion"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full px-4 py-2"
                >
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Discussion
                </TabsTrigger>
              </TabsList>

              <TabsContent value="notes" className="flex-1 overflow-hidden mt-0 px-4 py-4">
                <div className="bg-card rounded-xl border p-4 h-full flex flex-col">
                  {/* Notes Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                      <span className="font-semibold">Smart Notes</span>
                      {isSaving && <span className="text-xs text-muted-foreground">Saving...</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleDownloadNotes}
                        className="text-muted-foreground"
                      >
                        <Download className="h-4 w-4 mr-1" />
                        PDF
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsPreview(!isPreview)}
                        className="text-muted-foreground"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Preview
                      </Button>
                    </div>
                  </div>

                  {/* Notes Editor */}
                  <ScrollArea className="flex-1">
                    {isPreview ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
                        {noteContent || "No notes yet..."}
                      </div>
                    ) : (
                      <Textarea
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                        placeholder={`# My Notes

Write your notes here using Markdown...

**Bold text**, *italic text*, \`inline code\`

- Bullet points`}
                        className="min-h-[200px] resize-none border-0 focus-visible:ring-0 bg-transparent"
                      />
                    )}
                  </ScrollArea>

                  <p className="text-xs text-muted-foreground mt-3">
                    Supports Markdown: **bold**, *italic*, `code`, # headings, - lists
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="discussion" className="flex-1 overflow-hidden mt-0 px-4 py-4">
                <div className="bg-card rounded-xl border p-4 h-full">
                  <p className="text-muted-foreground text-center py-8">
                    Discussion feature coming soon...
                  </p>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
    </div>
  );
};

export default LectureModal;
