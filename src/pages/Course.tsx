import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Video, Lock, Play, Clock } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface Course {
  id: number;
  title: string;
  description: string | null;
  grade: string | null;
}

interface Lesson {
  id: string;
  title: string;
  video_url: string;
  description: string | null;
  is_locked: boolean | null;
  created_at: string | null;
}

const CoursePage = () => {
  const { id } = useParams<{ id: string }>();
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;

      // Fetch course
      const { data: courseData } = await supabase
        .from('courses')
        .select('*')
        .eq('id', parseInt(id))
        .single();
      
      if (courseData) setCourse(courseData);

      // Fetch lessons for this course
      const { data: lessonsData } = await supabase
        .from('lessons')
        .select('*')
        .eq('course_id', parseInt(id))
        .order('created_at');
      
      if (lessonsData) setLessons(lessonsData);
      
      setLoading(false);
    };

    fetchData();
  }, [id]);

  const extractYouTubeId = (url: string): string | null => {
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

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <Skeleton className="h-8 w-64 mb-4" />
          <Skeleton className="h-4 w-96 mb-8" />
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-48" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="text-center p-8">
          <p className="text-muted-foreground mb-4">Course not found</p>
          <Button onClick={() => navigate('/dashboard')}>Go Back</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          <h1 className="text-2xl font-bold">{course.title}</h1>
          {course.grade && (
            <p className="text-muted-foreground">Grade {course.grade}</p>
          )}
          {course.description && (
            <p className="mt-2 text-muted-foreground">{course.description}</p>
          )}
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
          <Video className="h-5 w-5 text-primary" />
          Lessons ({lessons.length})
        </h2>

        {lessons.length === 0 ? (
          <Card className="text-center py-12">
            <Video className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No lessons available for this course yet.</p>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {lessons.map((lesson, index) => (
              <Dialog key={lesson.id}>
                <DialogTrigger asChild>
                  <Card className="cursor-pointer hover:shadow-lg transition-shadow">
                    <CardHeader className="p-0">
                      <div className="aspect-video bg-muted rounded-t-lg relative overflow-hidden">
                        {extractYouTubeId(lesson.video_url) && (
                          <img
                            src={`https://img.youtube.com/vi/${extractYouTubeId(lesson.video_url)}/mqdefault.jpg`}
                            alt={lesson.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                          {lesson.is_locked ? (
                            <Lock className="h-12 w-12 text-white" />
                          ) : (
                            <Play className="h-12 w-12 text-white" />
                          )}
                        </div>
                        <div className="absolute top-2 left-2 bg-primary text-primary-foreground text-xs px-2 py-1 rounded">
                          Lesson {index + 1}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-4">
                      <CardTitle className="text-base line-clamp-1">{lesson.title}</CardTitle>
                      {lesson.description && (
                        <CardDescription className="line-clamp-2 mt-1">
                          {lesson.description}
                        </CardDescription>
                      )}
                      <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {lesson.created_at 
                          ? new Date(lesson.created_at).toLocaleDateString()
                          : 'Recently added'}
                      </div>
                    </CardContent>
                  </Card>
                </DialogTrigger>
                <DialogContent className="max-w-5xl w-full">
                  <DialogHeader>
                    <DialogTitle>{lesson.title}</DialogTitle>
                  </DialogHeader>
                  <div 
                    className="aspect-video bg-black rounded-lg overflow-hidden mahima-player select-none relative"
                    onContextMenu={(e) => e.preventDefault()}
                    style={{ 
                      WebkitTouchCallout: 'none',
                      WebkitUserSelect: 'none',
                      touchAction: 'manipulation'
                    }}
                  >
                    {extractYouTubeId(lesson.video_url) && (
                      <>
                        <iframe
                          src={`https://www.youtube-nocookie.com/embed/${extractYouTubeId(lesson.video_url)}?modestbranding=1&rel=0&showinfo=0&iv_load_policy=3&autoplay=1`}
                          allowFullScreen
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          referrerPolicy="strict-origin-when-cross-origin"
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
                    )}
                  </div>
                  {lesson.description && (
                    <p className="text-sm text-muted-foreground mt-4">{lesson.description}</p>
                  )}
                </DialogContent>
              </Dialog>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default CoursePage;
