# Mahima Online School

A comprehensive online learning platform built with React, Vite, TypeScript, and Supabase.

## 🚀 Tech Stack

| Technology | Purpose |
|------------|---------|
| **React 18** | UI Framework with Hooks |
| **TypeScript** | Type-safe development |
| **Vite** | Fast build tool & dev server |
| **Tailwind CSS** | Utility-first styling |
| **shadcn/ui** | Pre-built UI components |
| **Supabase** | Backend (PostgreSQL, Auth, Storage) |
| **TanStack Query** | Data fetching & caching |
| **React Router v7** | Client-side routing |

## 📦 Quick Start

### Prerequisites
- Node.js 18+ or Bun 1.0+
- Git

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd mahima-online-school

# Install dependencies
npm install
# or
bun install

# Start development server
npm run dev
# or
bun dev
```

The app will be available at `http://localhost:8080`

## 🔧 Environment Variables

The app connects to Supabase automatically. No additional configuration required for development.

**Supabase Project**: `yigafgqqypnzebrdlbgj`

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── ui/             # shadcn/ui components
│   ├── video/          # Video player components
│   ├── Landing/        # Landing page sections
│   └── Layout/         # Header, Sidebar
├── pages/              # Route pages
│   ├── Index.tsx       # Landing page
│   ├── Dashboard.tsx   # Student dashboard
│   ├── Courses.tsx     # Course catalog
│   ├── LessonView.tsx  # Video player page
│   └── Admin*.tsx      # Admin pages
├── hooks/              # Custom React hooks (17+)
├── contexts/           # Auth & Theme contexts
└── integrations/
    └── supabase/       # Supabase client & types
```

## 🗄️ Database Schema

### Core Tables

| Table | Hook | Purpose |
|-------|------|---------|
| `courses` | `useCourses()` | Course catalog |
| `lessons` | `useLessons()` | Video lessons |
| `enrollments` | `useEnrollments()` | User course purchases |
| `profiles` | `useProfiles()` | User profiles |
| `payment_requests` | `usePayments()` | UPI payment verification |

### Storage Buckets

| Bucket | Public | Purpose |
|--------|--------|---------|
| `receipts` | ✅ | Payment screenshots |
| `course-videos` | ✅ | Video content |
| `course-materials` | ✅ | PDFs and documents |

## 👤 User Roles

| Role | Access Level |
|------|--------------|
| `admin` | Full access to all features |
| `teacher` | Manage lessons, materials, attendance |
| `student` | View courses, enroll, watch videos |

## 🚀 Deployment

### Option 1: Vercel (Recommended)

1. Connect repository to Vercel
2. Configure build settings:
   - **Framework**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Deploy

### Option 2: Netlify

1. Connect repository to Netlify
2. Configure build settings:
   - **Build Command**: `npm run build`
   - **Publish Directory**: `dist`
3. The `_redirects` file is included for SPA routing

### Option 3: Self-Hosted

```bash
# Build production bundle
npm run build

# Serve with any static server
npx serve dist
```

## ⚡ Performance Optimizations

This project includes several performance optimizations:

- **Code Splitting**: Lazy loading for non-critical routes
- **Memoization**: React.memo() for expensive components
- **Image Optimization**: Lazy loading with `loading="lazy"`
- **Query Caching**: TanStack Query with 5-minute stale time
- **Bundle Optimization**: Vite chunk splitting

## 📱 Key Features

1. **Distraction-Free Video Player** - Custom player hiding YouTube branding
2. **UPI Payment System** - Screenshot-based payment verification
3. **Role-Based Access** - Admin, Teacher, Student permissions
4. **Course Enrollment** - Purchase and access tracking
5. **Attendance System** - Daily tracking with reports
6. **Messaging** - Direct user communication
7. **Notice Board** - Role-targeted announcements

## 🔐 Security

- ✅ RLS enabled on all tables
- ✅ Admin routes protected by role check
- ✅ Secure password handling via Supabase Auth
- ✅ No exposed API keys in frontend code
- ✅ CORS configured properly

## 🛠️ Development Scripts

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run preview  # Preview production build
npm run lint     # Run ESLint
npm run test     # Run tests
```

## 📞 Admin Access

- **Admin Login**: `/admin/login`
- **Email**: `naveenbharatprism@gmail.com`
- **Password**: (As configured)

## 📄 License

Proprietary - Mahima Academy © 2025
