import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ChevronLeft, Play, X, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import PremiumVideoPlayer from "@/components/video/PremiumVideoPlayer";

interface Lesson {
  id: string;
  title: string;
  description: string | null;
  videoUrl: string;
  isLocked: boolean;
  courseId: number;
}

interface Course {
  id: number;
  title: string;
}

const LectureView = () => {
  const navigate = useNavigate();
  const { courseId, lessonId } = useParams();
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"all" | "lectures" | "dpps" | "notes">("all");
  const [showPlayer, setShowPlayer] = useState(false);
  const [hasPurchased, setHasPurchased] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!courseId) return;

      try {
        // Check user enrollment
        const { data: { user } } = await supabase.auth.getUser();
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

        // Fetch course
        const { data: courseData, error: courseError } = await supabase
          .from("courses")
          .select("id, title")
          .eq("id", Number(courseId))
          .single();

        if (courseError) throw courseError;
        setCourse(courseData);

        // Fetch all lessons for this course
        const { data: lessonsData, error: lessonsError } = await supabase
          .from("lessons")
          .select("*")
          .eq("course_id", Number(courseId))
          .order("created_at", { ascending: true });

        if (lessonsError) throw lessonsError;

        const formattedLessons: Lesson[] = (lessonsData || []).map((l: any) => ({
          id: l.id,
          title: l.title,
          description: l.description,
          videoUrl: l.video_url,
          isLocked: l.is_locked ?? false,
          courseId: l.course_id,
        }));

        setLessons(formattedLessons);

        // Set current lesson
        if (lessonId) {
          const found = formattedLessons.find(l => l.id === lessonId);
          if (found) setCurrentLesson(found);
        } else if (formattedLessons.length > 0) {
          setCurrentLesson(formattedLessons[0]);
        }
      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [courseId, lessonId]);

  const extractYouTubeId = (url: string): string => {
    if (!url) return "";
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /^([a-zA-Z0-9_-]{11})$/,
    ];
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return url;
  };

  const canAccessLesson = (lesson: Lesson) => {
    return !lesson.isLocked || hasPurchased;
  };

  const handleWatchClick = (lesson: Lesson) => {
    if (canAccessLesson(lesson)) {
      setCurrentLesson(lesson);
      setShowPlayer(true);
    } else {
      toast.error("This lesson is locked. Please purchase the course.");
      navigate(`/buy-course?id=${courseId}`);
    }
  };

  const getChapterCode = (index: number) => {
    return `CH-${String(index + 1).padStart(2, "0")}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="h-8 w-8 animate-spin text-[#2255FF]" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-gray-500">Course not found</p>
      </div>
    );
  }

  const currentIndex = lessons.findIndex(l => l.id === currentLesson?.id);
  const chapterCode = currentIndex >= 0 ? getChapterCode(currentIndex) : "CH-01";

  return (
    <div className="min-h-screen bg-white">
      {/* Video Player Overlay */}
      {showPlayer && currentLesson && (
        <div className="fixed inset-0 bg-black z-50 flex flex-col">
          <button 
            onClick={() => setShowPlayer(false)}
            className="absolute top-4 right-4 z-50 p-2 text-white bg-white/10 rounded-full hover:bg-white/20 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
          <div className="flex-1 flex items-center justify-center p-4">
            <div className="w-full max-w-6xl">
              <PremiumVideoPlayer videoUrl={currentLesson.videoUrl} />
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="px-5 pt-6 pb-3">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate(`/classes/${courseId}/chapters`)}
            className="text-[#2255FF]"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <h1 className="text-xl font-semibold text-gray-900">
            {chapterCode} : {currentLesson?.title || course.title}
          </h1>
        </div>
      </header>

      {/* Tab Bar */}
      <div className="flex gap-4 px-5 border-b border-gray-100 overflow-x-auto">
        {(["all", "lectures", "dpps", "notes"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "pb-3 text-base font-medium relative transition-colors whitespace-nowrap capitalize",
              activeTab === tab 
                ? "text-[#2255FF]" 
                : "text-gray-400"
            )}
          >
            {tab === "dpps" ? "DPPs" : tab}
            {activeTab === tab && (
              <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#2255FF] rounded-full" />
            )}
          </button>
        ))}
      </div>

      {/* Lecture List */}
      <div className="p-5 space-y-4">
        {(activeTab === "all" || activeTab === "lectures") && lessons.map((lesson, index) => (
          <div
            key={lesson.id}
            className="flex gap-4 p-4 bg-white border border-gray-100 rounded-xl shadow-sm"
          >
            {/* Thumbnail */}
            <div className="relative min-w-[100px] h-[70px] bg-[#E8F0FF] rounded-xl flex items-center justify-center">
              <Play className="h-8 w-8 text-[#5B8CFF]" />
              <div className="absolute bottom-0 left-0 right-0 bg-gray-800/80 text-white text-[10px] text-center py-0.5 rounded-b-xl">
                {index + 1}
              </div>
            </div>

            {/* Content */}
            <div className="flex-1">
              <h3 className="text-base font-medium text-gray-900 line-clamp-2">
                {lesson.title}
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                LECTURE • VIDEO
              </p>
              <button
                onClick={() => handleWatchClick(lesson)}
                className="mt-2 px-4 py-1.5 bg-[#2255FF] text-white text-sm font-medium rounded-lg hover:bg-[#1a44cc] transition-colors"
              >
                Watch Lecture
              </button>
            </div>

            {/* Completed Check */}
            {false && ( // TODO: Track completed lessons
              <div className="text-green-500">
                <Check className="h-5 w-5" />
              </div>
            )}
          </div>
        ))}

        {activeTab === "dpps" && (
          <div className="text-center py-12 text-gray-500">
            <p>No DPPs available yet.</p>
          </div>
        )}

        {activeTab === "notes" && (
          <div className="text-center py-12 text-gray-500">
            <p>No notes available yet.</p>
          </div>
        )}

        {(activeTab === "all" || activeTab === "lectures") && lessons.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <p>No lectures available yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LectureView;
