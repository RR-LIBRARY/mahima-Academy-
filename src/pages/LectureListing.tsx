import { useState, useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ChevronLeft, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { Breadcrumbs, LectureCard, LectureModal } from "@/components/course";
import { toast } from "sonner";

interface Lesson {
  id: string;
  title: string;
  video_url: string;
  description: string | null;
  is_locked: boolean | null;
  lecture_type: string;
  position: number;
  youtube_id: string | null;
}

interface Chapter {
  id: string;
  code: string;
  title: string;
  course_id: number;
}

interface Course {
  id: number;
  title: string;
  grade: string | null;
}

type TabType = "all" | "lectures" | "dpps" | "notes";

const LectureListing = () => {
  const navigate = useNavigate();
  const { courseId, chapterId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, profile } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [hasPurchased, setHasPurchased] = useState(false);

  // Modal state
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const isModalOpen = searchParams.get("lecture") !== null;

  // Check admin/teacher
  const isAdminOrTeacher = profile?.role === "admin" || profile?.role === "teacher";

  useEffect(() => {
    const fetchData = async () => {
      if (!courseId) return;

      try {
        // Fetch course
        const { data: courseData, error: courseError } = await supabase
          .from("courses")
          .select("id, title, grade")
          .eq("id", Number(courseId))
          .single();

        if (courseError) throw courseError;
        setCourse(courseData);

        // Check enrollment
        if (user) {
          const { data: enrollment } = await supabase
            .from("enrollments")
            .select("*")
            .eq("user_id", user.id)
            .eq("course_id", Number(courseId))
            .eq("status", "active")
            .maybeSingle();

          if (enrollment) setHasPurchased(true);
        }

        // If we have a chapter ID, fetch chapter info
        if (chapterId) {
          const { data: chapterData, error: chapterError } = await supabase
            .from("chapters")
            .select("id, code, title, course_id")
            .eq("id", chapterId)
            .single();

          if (!chapterError && chapterData) {
            setChapter(chapterData);

            // Fetch lessons for this chapter
            const { data: lessonsData, error: lessonsError } = await supabase
              .from("lessons")
              .select("*")
              .eq("chapter_id", chapterId)
              .order("position", { ascending: true });

            if (!lessonsError) {
              setLessons(
                (lessonsData || []).map((l: any, idx: number) => ({
                  ...l,
                  lecture_type: l.lecture_type || "VIDEO",
                  position: l.position || idx + 1,
                }))
              );
            }
          }
        } else {
          // No chapter ID - fetch all lessons for course directly
          const { data: lessonsData, error: lessonsError } = await supabase
            .from("lessons")
            .select("*")
            .eq("course_id", Number(courseId))
            .order("created_at", { ascending: true });

          if (!lessonsError) {
            setLessons(
              (lessonsData || []).map((l: any, idx: number) => ({
                ...l,
                lecture_type: l.lecture_type || "VIDEO",
                position: l.position || idx + 1,
              }))
            );
          }
        }
      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [courseId, chapterId, user]);

  // Handle lecture click
  const handleLectureClick = (lesson: Lesson) => {
    if (lesson.is_locked && !hasPurchased && !isAdminOrTeacher) {
      toast.error("This lecture is locked. Please purchase the course.");
      navigate(`/buy-course?id=${courseId}`);
      return;
    }

    setSelectedLesson(lesson);
    setSearchParams({ lecture: lesson.id });
  };

  // Handle modal close
  const handleModalClose = () => {
    setSelectedLesson(null);
    setSearchParams({});
  };

  // Filter lessons by tab
  const filteredLessons = lessons.filter((l) => {
    if (activeTab === "all") return true;
    if (activeTab === "lectures") return l.lecture_type === "VIDEO";
    if (activeTab === "dpps") return l.lecture_type === "DPP";
    if (activeTab === "notes") return l.lecture_type === "NOTES" || l.lecture_type === "PDF";
    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Course not found</p>
      </div>
    );
  }

  const breadcrumbSegments = [
    { label: "All Classes", href: "/all-classes" },
    { label: course.title, href: `/classes/${courseId}/chapters` },
    ...(chapter ? [{ label: `${chapter.code} : ${chapter.title}` }] : []),
  ];

  const pageTitle = chapter ? `${chapter.code} : ${chapter.title}` : course.title;

  const tabs: { id: TabType; label: string }[] = [
    { id: "all", label: "All" },
    { id: "lectures", label: "Lectures" },
    { id: "dpps", label: "DPPs" },
    { id: "notes", label: "Notes" },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="px-4 pt-6 pb-3 sticky top-0 z-20 bg-background">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(chapter ? `/classes/${courseId}/chapters` : "/all-classes")}
            className="text-primary hover:opacity-80 transition-opacity"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <h1 className="text-lg font-semibold text-foreground line-clamp-1">{pageTitle}</h1>
        </div>
      </header>

      {/* Breadcrumbs */}
      <Breadcrumbs segments={breadcrumbSegments} className="sticky top-[60px] z-10" />

      {/* Tab Bar */}
      <div className="flex gap-4 px-5 border-b border-border overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "pb-3 text-sm font-medium relative transition-colors whitespace-nowrap",
              activeTab === tab.id ? "text-primary" : "text-muted-foreground"
            )}
          >
            {tab.label}
            {activeTab === tab.id && (
              <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-primary rounded-full" />
            )}
          </button>
        ))}
      </div>

      {/* Lecture List */}
      <div className="p-5 space-y-4">
        {filteredLessons.map((lesson) => (
          <LectureCard
            key={lesson.id}
            id={lesson.id}
            title={lesson.title}
            lectureType={lesson.lecture_type as "VIDEO" | "PDF" | "DPP" | "NOTES"}
            position={lesson.position}
            isLocked={lesson.is_locked && !hasPurchased && !isAdminOrTeacher}
            onClick={() => handleLectureClick(lesson)}
          />
        ))}

        {filteredLessons.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p>No content available in this section.</p>
          </div>
        )}
      </div>

      {/* Lecture Modal */}
      <LectureModal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        lesson={selectedLesson}
        userId={user?.id}
      />
    </div>
  );
};

export default LectureListing;
