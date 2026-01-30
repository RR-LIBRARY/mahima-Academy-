import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Layout/Header";
import Sidebar from "@/components/Layout/Sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea"; 
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import {
  Upload, Video, FileText, Users, CreditCard, CheckCircle, XCircle, Clock,
  BarChart3, Trash2, Plus, BookOpen, ExternalLink, ShieldAlert, Search,
  Download, Filter, RefreshCw, ChevronDown, Eye, IndianRupee, Loader2
} from "lucide-react";
import { ADMIN_CONFIG } from "@/lib/adminConfig";

// Types for users list
interface UserWithRole {
  id: string;
  full_name: string | null;
  email: string | null;
  mobile: string | null;
  created_at: string | null;
  role: string | null;
}

const Admin = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, isAdmin, isLoading: authLoading } = useAuth();
  
  // -- DATA STATES --
  const [payments, setPayments] = useState<any[]>([]);
  const [lessons, setLessons] = useState<any[]>([]);
  const [coursesList, setCoursesList] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<UserWithRole[]>([]);
  const [loading, setLoading] = useState(false);
  const [statsData, setStatsData] = useState({
    totalStudents: 0,
    totalCourses: 0,
    pendingPayments: 0,
    activeEnrollments: 0,
    totalRevenue: 0
  });

  // -- SEARCH & FILTER STATES (Notion-like) --
  const [paymentSearch, setPaymentSearch] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [courseSearch, setCourseSearch] = useState("");
  const [lessonSearch, setLessonSearch] = useState("");
  const [lessonTypeFilter, setLessonTypeFilter] = useState<"all" | "video" | "pdf">("all");
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<"all" | "student" | "teacher" | "admin">("all");

  // -- COURSE CREATION STATE --
  const [newCourse, setNewCourse] = useState({
    title: "", description: "", price: "", grade: "",
  });
  const [isCreatingCourse, setIsCreatingCourse] = useState(false);

  // -- UPLOAD STATE --
  const [uploadType, setUploadType] = useState<"video" | "pdf">("video");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("");
  const [watermarkText, setWatermarkText] = useState("Mahima Academy");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Admin access protection with email verification
  useEffect(() => {
    if (!authLoading && !user) {
      toast.error("Please login to access admin panel");
      navigate("/admin/login");
    } else if (!authLoading && user) {
      // SECURITY: Check if user email is the authorized admin
      if (!ADMIN_CONFIG.isAuthorizedAdmin(user.email)) {
        toast.error("Access denied. This account is not authorized for admin access.");
        navigate("/dashboard");
        return;
      }
      if (!isAdmin) {
        toast.error("Access denied. Admin privileges required.");
        navigate("/dashboard");
      }
    }
  }, [user, isAdmin, authLoading, navigate]);

  useEffect(() => {
    if (user && isAdmin) {
      fetchDashboardData();
    }
  }, [paymentStatusFilter, user, isAdmin]);

  // --- 1. FETCH DATA ---
  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // A. Fetch Courses
      const { data: coursesData } = await supabase.from('courses').select('*');
      if (coursesData) setCoursesList(coursesData);

      // B. Fetch Payments (With User Profile & Course Details)
      let paymentQuery = supabase
        .from('payment_requests')
        .select(`*, courses (title), profiles (full_name, email)`)
        .order('created_at', { ascending: false });
      
      if (paymentStatusFilter !== "all") {
        paymentQuery = paymentQuery.eq('status', paymentStatusFilter);
      }
        
      const { data: payData, error: payError } = await paymentQuery;
      if (payData) setPayments(payData);
      if (payError) console.error("Payment Fetch Error:", payError);

      // C. Fetch Lessons
      const { data: lessonData } = await supabase
        .from('lessons')
        .select(`*, courses (title)`).order('created_at', { ascending: false });
      if (lessonData) setLessons(lessonData);

      // D. Fetch Users with Roles (join profiles and user_roles)
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('*');
      
      const { data: rolesData } = await supabase
        .from('user_roles')
        .select('user_id, role');
      
      if (profilesData) {
        const usersWithRoles: UserWithRole[] = profilesData.map(profile => ({
          id: profile.id,
          full_name: profile.full_name,
          email: profile.email,
          mobile: profile.mobile,
          created_at: profile.created_at,
          role: rolesData?.find(r => r.user_id === profile.id)?.role || null
        }));
        setUsersList(usersWithRoles);
      }

      // E. Stats - Count students from user_roles table
      const { count: studentCount } = await supabase
        .from('user_roles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'student');
      
      const { count: enrollCount } = await supabase
        .from('enrollments')
        .select('*', { count: 'exact', head: true });
      
      const { count: pendingCount } = await supabase
        .from('payment_requests')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      // F. Calculate Total Revenue from approved payments
      const { data: approvedPayments } = await supabase
        .from('payment_requests')
        .select('amount')
        .eq('status', 'approved');
      
      const totalRevenue = approvedPayments?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0;

      setStatsData({
        totalStudents: studentCount || 0,
        totalCourses: coursesData?.length || 0,
        pendingPayments: pendingCount || 0,
        activeEnrollments: enrollCount || 0,
        totalRevenue
      });

    } catch (error) {
      console.error("Error fetching admin data:", error);
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  // --- FILTERED DATA (Notion-like search) ---
  const filteredPayments = useMemo(() => {
    return payments.filter(p => {
      const searchLower = paymentSearch.toLowerCase();
      return (
        (p.sender_name?.toLowerCase().includes(searchLower) || "") ||
        (p.transaction_id?.toLowerCase().includes(searchLower) || "") ||
        (p.profiles?.full_name?.toLowerCase().includes(searchLower) || "") ||
        (p.profiles?.email?.toLowerCase().includes(searchLower) || "") ||
        (p.courses?.title?.toLowerCase().includes(searchLower) || "")
      );
    });
  }, [payments, paymentSearch]);

  const filteredCourses = useMemo(() => {
    return coursesList.filter(c => 
      c.title?.toLowerCase().includes(courseSearch.toLowerCase()) ||
      c.grade?.toLowerCase().includes(courseSearch.toLowerCase())
    );
  }, [coursesList, courseSearch]);

  const filteredLessons = useMemo(() => {
    return lessons.filter(l => {
      const matchesSearch = l.title?.toLowerCase().includes(lessonSearch.toLowerCase()) ||
        l.courses?.title?.toLowerCase().includes(lessonSearch.toLowerCase());
      const matchesType = lessonTypeFilter === "all" || l.type === lessonTypeFilter;
      return matchesSearch && matchesType;
    });
  }, [lessons, lessonSearch, lessonTypeFilter]);

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return usersList.filter(u => {
      const matchesSearch = 
        u.full_name?.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.email?.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.mobile?.toLowerCase().includes(userSearch.toLowerCase());
      const matchesRole = userRoleFilter === "all" || u.role === userRoleFilter;
      return matchesSearch && matchesRole;
    });
  }, [usersList, userSearch, userRoleFilter]);

  // --- EXPORT TO CSV ---
  const exportToCSV = (data: any[], filename: string) => {
    if (data.length === 0) {
      toast.error("No data to export");
      return;
    }
    
    const headers = Object.keys(data[0]).filter(k => !k.includes('id') && typeof data[0][k] !== 'object');
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(h => {
          const val = row[h];
          if (typeof val === 'string' && val.includes(',')) return `"${val}"`;
          return val ?? '';
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    toast.success(`Exported ${data.length} records`);
  };

  // --- 2. PAYMENT APPROVAL LOGIC (MAIN) ---
  const handleApprovePayment = async (paymentRequest: any) => {
    if(!confirm(`Approve payment of ₹${paymentRequest.amount} for ${paymentRequest.sender_name}?`)) return;

    try {
      // Step A: Update Payment Status
      const { error: updateError } = await supabase
        .from('payment_requests')
        .update({ status: 'approved' })
        .eq('id', paymentRequest.id);

      if (updateError) throw updateError;

      // Step B: Check if already enrolled (to avoid duplicates)
      const { data: existingEnroll } = await supabase
        .from('enrollments')
        .select('*')
        .eq('user_id', paymentRequest.user_id)
        .eq('course_id', paymentRequest.course_id)
        .maybeSingle();

      // Step C: Enroll Student if not already enrolled
      if (!existingEnroll) {
        const { error: enrollError } = await supabase
          .from('enrollments')
          .insert({
            user_id: paymentRequest.user_id,
            course_id: paymentRequest.course_id
          });
        if (enrollError) throw enrollError;
      }

      toast.success("Payment Approved & Course Unlocked!");
      fetchDashboardData();

    } catch (error: any) {
      toast.error("Approval Error: " + error.message);
    }
  };

  // --- 3. PAYMENT REJECTION LOGIC ---
  const handleRejectPayment = async (paymentId: number) => {
    if(!confirm("Are you sure you want to REJECT this payment?")) return;
    
    try {
      const { error } = await supabase
        .from('payment_requests')
        .update({ status: 'rejected' })
        .eq('id', paymentId);

      if (error) throw error;
      toast.error("Payment request rejected.");
      fetchDashboardData();
    } catch (error: any) {
      toast.error("Error rejecting: " + error.message);
    }
  };

  // --- 4. COURSE MANAGEMENT ---
  const handleCreateCourse = async () => {
    if (!newCourse.title || !newCourse.price || !newCourse.grade) return toast.error("Fill all fields");
    try {
      setIsCreatingCourse(true);
      const { error } = await supabase.from('courses').insert({
        title: newCourse.title,
        description: newCourse.description,
        price: parseFloat(newCourse.price),
        grade: newCourse.grade,
        image_url: "https://placehold.co/600x400/png",
      });
      if (error) throw error;
      toast.success("Course Created!");
      setNewCourse({ title: "", description: "", price: "", grade: "" });
      fetchDashboardData();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsCreatingCourse(false);
    }
  };

  const handleDeleteCourse = async (id: number) => {
    if (!confirm("Delete course? This will remove all lessons too!")) return;
    const { error } = await supabase.from('courses').delete().eq('id', id);
    if (error) toast.error(error.message);
    else { toast.success("Course deleted"); fetchDashboardData(); }
  };

  // --- 5. CONTENT UPLOAD (with PDF support) ---
  const handleContentUpload = async () => {
    if (!videoTitle || !selectedCourse) return toast.error("Fill title and select course");
    
    setIsUploading(true);
    try {
      let contentUrl = "";
      
      if (uploadType === "pdf" && pdfFile) {
        // Upload PDF to Supabase Storage
        const fileExt = pdfFile.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `lessons/${fileName}`;
        
        const { error: uploadError } = await supabase.storage
          .from('content')
          .upload(filePath, pdfFile);
        
        if (uploadError) throw uploadError;
        
        const { data: { publicUrl } } = supabase.storage
          .from('content')
          .getPublicUrl(filePath);
        
        contentUrl = publicUrl;
      } else if (uploadType === "video") {
        contentUrl = videoUrl;
      }

      const { error } = await supabase.from('lessons').insert({
        course_id: parseInt(selectedCourse),
        title: videoTitle,
        video_url: contentUrl,
        description: `${uploadType === 'pdf' ? 'PDF' : 'Video'} content`,
        is_locked: true 
      });
      
      if (error) throw error;
      toast.success("Content Added!");
      setVideoTitle(""); 
      setVideoUrl(""); 
      setSelectedCourse("");
      setPdfFile(null);
      fetchDashboardData();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteLesson = async (id: string) => {
    if(!confirm("Delete lesson?")) return;
    const { error } = await supabase.from('lessons').delete().eq('id', id);
    if(!error) { toast.success("Deleted"); fetchDashboardData(); }
  };

  // Stats UI Config
  const stats = [
    { label: "Total Students", value: statsData.totalStudents, icon: Users, color: "text-blue-600 bg-blue-100" },
    { label: "Total Revenue", value: `₹${statsData.totalRevenue.toLocaleString()}`, icon: IndianRupee, color: "text-emerald-600 bg-emerald-100" },
    { label: "Total Courses", value: statsData.totalCourses, icon: BookOpen, color: "text-green-600 bg-green-100" },
    { label: "Pending Payments", value: statsData.pendingPayments, icon: Clock, color: "text-orange-600 bg-orange-100" },
    { label: "Active Enrollments", value: statsData.activeEnrollments, icon: CheckCircle, color: "text-purple-600 bg-purple-100" },
  ];

  // Role badge helper
  const getRoleBadge = (role: string | null) => {
    switch(role) {
      case 'admin': return <Badge className="bg-red-100 text-red-700 border-red-200">Admin</Badge>;
      case 'teacher': return <Badge className="bg-blue-100 text-blue-700 border-blue-200">Teacher</Badge>;
      case 'student': return <Badge className="bg-green-100 text-green-700 border-green-200">Student</Badge>;
      default: return <Badge className="bg-gray-100 text-gray-700 border-gray-200">No Role</Badge>;
    }
  };

  // Status badge helper
  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'approved': return <Badge className="bg-green-100 text-green-700 border-green-200">Approved</Badge>;
      case 'rejected': return <Badge className="bg-red-100 text-red-700 border-red-200">Rejected</Badge>;
      default: return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">Pending</Badge>;
    }
  };

  // Show loading or access denied
  // Loading state with timeout indicator
  const [loadTimeout, setLoadTimeout] = useState(false);
  
  useEffect(() => {
    if (authLoading) {
      const timer = setTimeout(() => setLoadTimeout(true), 8000);
      return () => clearTimeout(timer);
    } else {
      setLoadTimeout(false);
    }
  }, [authLoading]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-gray-500">
            {loadTimeout ? "Taking longer than expected..." : "Loading..."}
          </p>
          {loadTimeout && (
            <button 
              onClick={() => window.location.reload()}
              className="mt-4 text-primary hover:underline text-sm font-medium"
            >
              Refresh Page
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="p-8 text-center">
            <ShieldAlert className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
            <p className="text-gray-500 mb-6">You need admin privileges to access this page.</p>
            <Button onClick={() => navigate("/admin/login")} className="w-full">
              Go to Admin Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <Header onMenuClick={() => setSidebarOpen(true)} />

      <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        
        {/* Title with Refresh */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-gray-500">Manage your academy operations securely.</p>
          </div>
          <Button variant="outline" onClick={fetchDashboardData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {stats.map((stat) => (
            <Card key={stat.label} className="border-none shadow-sm">
              <CardContent className="p-4 flex items-center gap-4">
                <div className={`p-3 rounded-xl ${stat.color}`}>
                  <stat.icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                  <p className="text-sm text-gray-500 font-medium">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* TABS SECTION */}
        <Tabs defaultValue="payments" className="w-full space-y-6">
          <TabsList className="bg-white p-1 border rounded-lg w-full md:w-auto grid grid-cols-5 h-auto">
            <TabsTrigger value="payments" className="py-2">Payments <Badge variant="destructive" className="ml-2">{statsData.pendingPayments}</Badge></TabsTrigger>
            <TabsTrigger value="users" className="py-2">Users</TabsTrigger>
            <TabsTrigger value="courses" className="py-2">Courses</TabsTrigger>
            <TabsTrigger value="content" className="py-2">Content</TabsTrigger>
            <TabsTrigger value="upload" className="py-2">Upload</TabsTrigger>
          </TabsList>

          {/* --- TAB 1: PAYMENTS (with Notion-like features) --- */}
          <TabsContent value="payments">
            <Card className="border shadow-sm">
              <CardHeader className="bg-orange-50/50 border-b pb-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <CardTitle className="flex items-center gap-2 text-orange-700">
                    <ShieldAlert className="h-5 w-5" />
                    Payment Requests
                  </CardTitle>
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Search */}
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input 
                        placeholder="Search by name, UTR, email..." 
                        value={paymentSearch}
                        onChange={(e) => setPaymentSearch(e.target.value)}
                        className="pl-9 bg-white"
                      />
                    </div>
                    {/* Filter */}
                    <Select value={paymentStatusFilter} onValueChange={(v: any) => setPaymentStatusFilter(v)}>
                      <SelectTrigger className="w-[130px] bg-white">
                        <Filter className="h-4 w-4 mr-2" />
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="approved">Approved</SelectItem>
                        <SelectItem value="rejected">Rejected</SelectItem>
                      </SelectContent>
                    </Select>
                    {/* Export */}
                    <Button variant="outline" size="sm" onClick={() => exportToCSV(filteredPayments.map(p => ({
                      sender_name: p.sender_name,
                      transaction_id: p.transaction_id,
                      amount: p.amount,
                      status: p.status,
                      course: p.courses?.title,
                      user: p.profiles?.full_name,
                      email: p.profiles?.email,
                      created_at: p.created_at
                    })), 'payments')}>
                      <Download className="h-4 w-4 mr-1" /> Export
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[500px]">
                  {filteredPayments.length === 0 ? (
                    <div className="text-center py-12">
                      <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3 opacity-20" />
                      <p className="text-muted-foreground">No payment requests found.</p>
                    </div>
                  ) : (
                    <div className="divide-y">
                      {filteredPayments.map((req) => (
                        <div key={req.id} className="p-4 md:p-6 hover:bg-gray-50 transition-colors flex flex-col md:flex-row gap-6">
                          
                          {/* Left: Info */}
                          <div className="flex-1 space-y-2">
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="flex items-center gap-2">
                                  <h3 className="font-bold text-lg text-gray-900">{req.courses?.title || "Unknown Course"}</h3>
                                  {getStatusBadge(req.status)}
                                </div>
                                <p className="text-sm text-gray-500">
                                  App User: <span className="font-medium text-gray-700">{req.profiles?.full_name || "N/A"}</span> ({req.profiles?.email})
                                </p>
                              </div>
                              <Badge variant="outline" className="text-lg px-3 py-1 bg-green-50 text-green-700 border-green-200">
                                ₹{req.amount}
                              </Badge>
                            </div>

                            <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 text-sm space-y-1">
                              <p className="flex justify-between">
                                <span className="text-blue-600 font-medium">Bank Sender Name:</span>
                                <span className="font-bold text-gray-800">{req.sender_name || "Not Provided"}</span>
                              </p>
                              <p className="flex justify-between">
                                <span className="text-blue-600 font-medium">UTR / Ref No:</span>
                                <span className="font-mono font-bold text-gray-800">{req.transaction_id}</span>
                              </p>
                            </div>
                          </div>

                          {/* Right: Actions & Proof */}
                          <div className="flex flex-col gap-3 min-w-[200px]">
                             {/* Screenshot Button */}
                             {req.screenshot_url ? (
                               <a 
                                 href={req.screenshot_url} 
                                 target="_blank" 
                                 rel="noopener noreferrer"
                                 className="w-full"
                               >
                                 <Button variant="outline" className="w-full border-dashed border-gray-400 text-gray-600 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300">
                                   <Eye className="h-4 w-4 mr-2" /> View Screenshot
                                 </Button>
                               </a>
                             ) : (
                               <div className="text-xs text-red-500 text-center py-2 bg-red-50 rounded">No Screenshot</div>
                             )}

                             {req.status === 'pending' && (
                               <div className="flex gap-2 mt-auto">
                                 <Button 
                                   className="flex-1 bg-green-600 hover:bg-green-700 text-white" 
                                   onClick={() => handleApprovePayment(req)}
                                 >
                                   <CheckCircle className="h-4 w-4 mr-1" /> Approve
                                 </Button>
                                 <Button 
                                   variant="destructive" 
                                   className="flex-1" 
                                   onClick={() => handleRejectPayment(req.id)}
                                 >
                                   <XCircle className="h-4 w-4 mr-1" /> Reject
                                 </Button>
                               </div>
                             )}
                          </div>

                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          {/* --- TAB 2: USERS (with search & role filter) --- */}
          <TabsContent value="users">
            <Card className="border shadow-sm">
              <CardHeader className="bg-blue-50/50 border-b pb-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <CardTitle className="flex items-center gap-2 text-blue-700">
                    <Users className="h-5 w-5" />
                    Registered Users ({usersList.length})
                  </CardTitle>
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Search */}
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input 
                        placeholder="Search by name, email, phone..." 
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        className="pl-9 bg-white"
                      />
                    </div>
                    {/* Role Filter */}
                    <Select value={userRoleFilter} onValueChange={(v: any) => setUserRoleFilter(v)}>
                      <SelectTrigger className="w-[130px] bg-white">
                        <Filter className="h-4 w-4 mr-2" />
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Roles</SelectItem>
                        <SelectItem value="student">Student</SelectItem>
                        <SelectItem value="teacher">Teacher</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                    {/* Export */}
                    <Button variant="outline" size="sm" onClick={() => exportToCSV(filteredUsers.map(u => ({
                      full_name: u.full_name,
                      email: u.email,
                      mobile: u.mobile,
                      role: u.role,
                      created_at: u.created_at
                    })), 'users')}>
                      <Download className="h-4 w-4 mr-1" /> Export
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[500px]">
                  {filteredUsers.length === 0 ? (
                    <div className="text-center py-12">
                      <Users className="h-12 w-12 text-blue-500 mx-auto mb-3 opacity-20" />
                      <p className="text-muted-foreground">No users found.</p>
                    </div>
                  ) : (
                    <div className="divide-y">
                      {filteredUsers.map((u) => (
                        <div key={u.id} className="p-4 md:p-5 hover:bg-gray-50 transition-colors flex items-center gap-4">
                          {/* Avatar */}
                          <div className="h-12 w-12 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-blue-600 font-bold text-lg flex-shrink-0">
                            {u.full_name?.charAt(0)?.toUpperCase() || u.email?.charAt(0)?.toUpperCase() || '?'}
                          </div>
                          
                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-semibold text-gray-900 truncate">
                                {u.full_name || 'Unnamed User'}
                              </h3>
                              {getRoleBadge(u.role)}
                            </div>
                            <p className="text-sm text-gray-500 truncate">{u.email}</p>
                            {u.mobile && (
                              <p className="text-xs text-gray-400">{u.mobile}</p>
                            )}
                          </div>
                          
                          {/* Joined Date */}
                          <div className="text-right text-sm text-gray-400 hidden md:block">
                            <p>Joined</p>
                            <p className="font-medium text-gray-600">
                              {new Date(u.created_at).toLocaleDateString('en-IN', { 
                                day: 'numeric', 
                                month: 'short', 
                                year: 'numeric' 
                              })}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          {/* --- TAB 3: COURSES (with search & export) --- */}
          <TabsContent value="courses">
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader><CardTitle>Create Course</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Title</Label>
                    <Input value={newCourse.title} onChange={(e) => setNewCourse({...newCourse, title: e.target.value})} placeholder="Class 10 Science" />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea value={newCourse.description} onChange={(e) => setNewCourse({...newCourse, description: e.target.value})} placeholder="Details..." />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Price (₹)</Label>
                      <Input type="number" value={newCourse.price} onChange={(e) => setNewCourse({...newCourse, price: e.target.value})} placeholder="499" />
                    </div>
                    <div className="space-y-2">
                      <Label>Grade</Label>
                      <Input value={newCourse.grade} onChange={(e) => setNewCourse({...newCourse, grade: e.target.value})} placeholder="10" />
                    </div>
                  </div>
                  <Button className="w-full" onClick={handleCreateCourse} disabled={isCreatingCourse}>
                    {isCreatingCourse ? <Clock className="animate-spin mr-2"/> : <Plus className="mr-2 h-4 w-4"/>} Create Course
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Course List</CardTitle>
                    <Button variant="outline" size="sm" onClick={() => exportToCSV(filteredCourses.map(c => ({
                      title: c.title,
                      description: c.description,
                      price: c.price,
                      grade: c.grade,
                      created_at: c.created_at
                    })), 'courses')}>
                      <Download className="h-4 w-4 mr-1" /> Export
                    </Button>
                  </div>
                  <div className="relative mt-2">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input 
                      placeholder="Search courses..." 
                      value={courseSearch}
                      onChange={(e) => setCourseSearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[350px]">
                    <div className="space-y-3">
                      {filteredCourses.map((c) => (
                        <div key={c.id} className="flex justify-between items-center p-3 border rounded-lg bg-white">
                          <div>
                            <p className="font-semibold">{c.title}</p>
                            <p className="text-xs text-muted-foreground">₹{c.price} • Grade {c.grade}</p>
                          </div>
                          <Button size="icon" variant="ghost" className="text-red-500 hover:bg-red-50" onClick={() => handleDeleteCourse(c.id)}>
                            <Trash2 className="h-4 w-4"/>
                          </Button>
                        </div>
                      ))}
                      {filteredCourses.length === 0 && (
                        <p className="text-center text-gray-400 py-10">No courses found.</p>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* --- TAB 3: CONTENT (with search, filter, export) --- */}
          <TabsContent value="content">
            <Card>
              <CardHeader>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <CardTitle>Manage Lessons</CardTitle>
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Search */}
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input 
                        placeholder="Search lessons..." 
                        value={lessonSearch}
                        onChange={(e) => setLessonSearch(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                    {/* Type Filter */}
                    <Select value={lessonTypeFilter} onValueChange={(v: any) => setLessonTypeFilter(v)}>
                      <SelectTrigger className="w-[120px]">
                        <Filter className="h-4 w-4 mr-2" />
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="video">Video</SelectItem>
                        <SelectItem value="pdf">PDF</SelectItem>
                      </SelectContent>
                    </Select>
                    {/* Export */}
                    <Button variant="outline" size="sm" onClick={() => exportToCSV(filteredLessons.map(l => ({
                      title: l.title,
                      type: l.type,
                      course: l.courses?.title,
                      video_url: l.video_url,
                      pdf_url: l.pdf_url,
                      created_at: l.created_at
                    })), 'lessons')}>
                      <Download className="h-4 w-4 mr-1" /> Export
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[500px]">
                  {filteredLessons.length === 0 ? (
                    <p className="text-center text-gray-400 py-10">No content found.</p>
                  ) : (
                    <div className="space-y-2">
                      {filteredLessons.map((l) => (
                        <div key={l.id} className="flex items-center justify-between p-3 border rounded bg-white">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded ${l.type === 'video' ? 'bg-blue-100 text-blue-600' : 'bg-orange-100 text-orange-600'}`}>
                              {l.type === 'video' ? <Video className="h-4 w-4"/> : <FileText className="h-4 w-4"/>}
                            </div>
                            <div>
                              <p className="font-medium text-sm">{l.title}</p>
                              <p className="text-xs text-gray-500">{l.courses?.title}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {(l.video_url || l.pdf_url) && (
                              <a href={l.video_url || l.pdf_url} target="_blank" rel="noopener noreferrer">
                                <Button size="icon" variant="ghost" className="text-blue-500 hover:bg-blue-50">
                                  <ExternalLink className="h-4 w-4"/>
                                </Button>
                              </a>
                            )}
                            <Button size="icon" variant="ghost" className="text-red-400 hover:text-red-600" onClick={() => handleDeleteLesson(l.id)}>
                              <Trash2 className="h-4 w-4"/>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          {/* --- TAB 4: UPLOAD (with PDF support) --- */}
          <TabsContent value="upload">
            <Card>
              <CardHeader><CardTitle>Upload New Material</CardTitle></CardHeader>
              <CardContent className="space-y-5">
                <div className="flex gap-4">
                  <Button variant={uploadType==="video"?"default":"outline"} onClick={()=>setUploadType("video")} className="flex-1">
                    <Video className="h-4 w-4 mr-2" /> Video
                  </Button>
                  <Button variant={uploadType==="pdf"?"default":"outline"} onClick={()=>setUploadType("pdf")} className="flex-1">
                    <FileText className="h-4 w-4 mr-2" /> PDF
                  </Button>
                </div>
                
                <div className="space-y-2">
                  <Label>Title *</Label>
                  <Input value={videoTitle} onChange={(e)=>setVideoTitle(e.target.value)} placeholder="Chapter Title" />
                </div>

                {uploadType === "video" ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Video URL (YouTube/Vimeo)</Label>
                      <Input value={videoUrl} onChange={(e)=>setVideoUrl(e.target.value)} placeholder="https://youtube.com/..." />
                    </div>
                    
                    {/* Live YouTube Preview with Ghost Masking */}
                    {videoUrl && (() => {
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
                      const youtubeId = extractYouTubeId(videoUrl);
                      
                      if (youtubeId) {
                        return (
                          <div className="space-y-2">
                            <Label className="flex items-center gap-2 text-green-600">
                              <Eye className="h-4 w-4" />
                              Live Preview (Ghost Masking Active)
                            </Label>
                            <div className="relative rounded-lg overflow-hidden border-2 border-green-200 bg-black">
                              <div className="aspect-video">
                                <iframe
                                  src={`https://www.youtube-nocookie.com/embed/${youtubeId}?modestbranding=1&rel=0&showinfo=0&iv_load_policy=3&disablekb=1`}
                                  allowFullScreen
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  className="w-full h-full border-0"
                                  title="Video Preview"
                                />
                              </div>
                              <div className="absolute top-2 right-2 bg-green-600 text-white text-xs px-2 py-1 rounded-full font-medium">
                                🔒 Ghost Mode
                              </div>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Using youtube-nocookie.com for enhanced privacy and branding control
                            </p>
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label>PDF File</Label>
                    <div className="border-2 border-dashed rounded-lg p-6 text-center">
                      <input
                        type="file"
                        accept=".pdf"
                        onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                        className="hidden"
                        id="pdf-upload"
                      />
                      <label htmlFor="pdf-upload" className="cursor-pointer">
                        {pdfFile ? (
                          <div className="flex items-center justify-center gap-2 text-green-600">
                            <FileText className="h-6 w-6" />
                            <span className="font-medium">{pdfFile.name}</span>
                          </div>
                        ) : (
                          <div className="text-gray-500">
                            <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                            <p>Click to upload PDF</p>
                          </div>
                        )}
                      </label>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Select Course *</Label>
                  <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                    <SelectTrigger><SelectValue placeholder="Select Course" /></SelectTrigger>
                    <SelectContent>
                      {coursesList.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.title}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Watermark Text</Label>
                  <Input value={watermarkText} onChange={(e)=>setWatermarkText(e.target.value)} placeholder="Mahima Academy" />
                </div>

                <Button className="w-full" onClick={handleContentUpload} disabled={isUploading}>
                  {isUploading ? <Clock className="animate-spin mr-2"/> : <Upload className="mr-2 h-4 w-4"/>} 
                  Publish Content
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>
      </main>
    </div>
  );
};

export default Admin;
