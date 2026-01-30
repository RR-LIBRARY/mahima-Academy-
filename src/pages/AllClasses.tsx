import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Course {
  id: number;
  title: string;
  grade: string | null;
  lessonCount: number;
  completedCount: number;
}

const AllClasses = () => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"subjects" | "resources">("subjects");

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        // Fetch courses with lesson counts
        const { data: coursesData, error } = await supabase
          .from("courses")
          .select(`
            id,
            title,
            grade,
            lessons(id)
          `)
          .order("title", { ascending: true });

        if (error) throw error;

        const formattedCourses: Course[] = (coursesData || []).map((c: any) => ({
          id: c.id,
          title: c.title,
          grade: c.grade,
          lessonCount: c.lessons?.length || 0,
          completedCount: 0, // TODO: Track user progress
        }));

        setCourses(formattedCourses);
      } catch (err) {
        console.error("Error fetching courses:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  const getSubjectCode = (title: string) => {
    // Generate 2-3 letter code from title
    const words = title.split(" ");
    if (words.length === 1) {
      return title.substring(0, 3).toUpperCase();
    }
    return words.map(w => w[0]).join("").substring(0, 3).toUpperCase();
  };

  const getProgress = (course: Course) => {
    if (course.lessonCount === 0) return 0;
    return Math.round((course.completedCount / course.lessonCount) * 100);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="h-8 w-8 animate-spin text-[#2255FF]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="px-5 pt-6 pb-3">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate("/dashboard")}
            className="text-[#2255FF] text-2xl font-medium"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <h1 className="text-xl font-semibold text-gray-900">All Classes</h1>
        </div>
      </header>

      {/* Tab Bar */}
      <div className="flex gap-6 px-5 border-b border-gray-100">
        <button
          onClick={() => setActiveTab("subjects")}
          className={cn(
            "pb-3 text-base font-medium relative transition-colors",
            activeTab === "subjects" 
              ? "text-[#2255FF]" 
              : "text-gray-400"
          )}
        >
          Subjects
          {activeTab === "subjects" && (
            <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#2255FF] rounded-full" />
          )}
        </button>
        <button
          onClick={() => setActiveTab("resources")}
          className={cn(
            "pb-3 text-base font-medium relative transition-colors",
            activeTab === "resources" 
              ? "text-[#2255FF]" 
              : "text-gray-400"
          )}
        >
          Resources
          {activeTab === "resources" && (
            <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#2255FF] rounded-full" />
          )}
        </button>
      </div>

      {/* Subject List */}
      <div className="p-5 space-y-4">
        {activeTab === "subjects" && courses.map((course) => {
          const progress = getProgress(course);
          return (
            <div
              key={course.id}
              onClick={() => navigate(`/classes/${course.id}/chapters`)}
              className="flex items-center gap-4 p-4 bg-white border border-gray-100 rounded-xl shadow-sm cursor-pointer hover:shadow-md transition-shadow"
            >
              {/* Badge */}
              <div className="min-w-[52px] h-[52px] rounded-xl bg-[#E8F0FF] flex items-center justify-center">
                <span className="text-[#2255FF] font-semibold text-lg">
                  {getSubjectCode(course.title)}
                </span>
              </div>

              {/* Title */}
              <div className="flex-1">
                <h3 className="text-base font-medium text-gray-900">
                  {course.title}
                </h3>
                {course.grade && (
                  <span className="text-xs text-gray-500">Class {course.grade}</span>
                )}
              </div>

              {/* Progress */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">{progress}%</span>
                <div className="w-14 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-green-500 rounded-full transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <ChevronRight className="h-5 w-5 text-gray-300" />
              </div>
            </div>
          );
        })}

        {activeTab === "resources" && (
          <div className="text-center py-12 text-gray-500">
            <p>No resources available yet.</p>
          </div>
        )}

        {activeTab === "subjects" && courses.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <p>No subjects available yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllClasses;
