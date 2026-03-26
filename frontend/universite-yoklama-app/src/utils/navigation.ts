import {
  LayoutDashboard,
  BookOpen,
  QrCode,
  FileText,
  Users,
  Building2,
  Calendar,
  ClipboardList,
  Settings,
  Shield,
  GraduationCap,
  School,
  Building,
  Smartphone,
  BarChart3,
  Globe,
  HelpCircle,
  ScrollText,
  UserCircle,
  CalendarDays,
  ClipboardCheck,
  type LucideIcon,
} from 'lucide-react';
import { USER_ROLES, isDualRole, type UserRole } from './constants';

// ============================================================================
// NAVIGATION ITEM INTERFACE
// ============================================================================
export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  roles: UserRole[];
  badge?: string | number;
  children?: NavItem[];
  isNew?: boolean;
  isExternal?: boolean;
}

export interface NavSection {
  id: string;
  title?: string;
  items: NavItem[];
}

// ============================================================================
// Translation function type
// ============================================================================
type TFunction = (key: string) => string;

// ============================================================================
// STUDENT NAVIGATION
// ============================================================================
function getStudentNavigation(t: TFunction): NavSection[] {
  return [
    {
      id: 'main',
      items: [
        {
          id: 'student-dashboard',
          label: t('nav.dashboard'),
          href: '/student/dashboard',
          icon: LayoutDashboard,
          roles: [USER_ROLES.STUDENT],
        },
        {
          id: 'student-courses',
          label: t('nav.mySchedule'),
          href: '/student/courses',
          icon: BookOpen,
          roles: [USER_ROLES.STUDENT],
        },
        {
          id: 'student-qr',
          label: t('nav.qrScan'),
          href: '/student/qr-scanner',
          icon: QrCode,
          roles: [USER_ROLES.STUDENT],
        },
      ],
    },
    {
      id: 'attendance',
      title: t('nav.sectionAttendance'),
      items: [
        {
          id: 'student-attendance',
          label: t('nav.attendanceHistory'),
          href: '/student/attendance',
          icon: ClipboardList,
          roles: [USER_ROLES.STUDENT],
        },
        {
          id: 'student-excuses',
          label: t('nav.myExcuses'),
          href: '/student/excuses',
          icon: FileText,
          roles: [USER_ROLES.STUDENT],
        },
      ],
    },
    {
      id: 'reports',
      title: t('nav.sectionReports'),
      items: [
        {
          id: 'student-reports',
          label: t('nav.absenceReport'),
          href: '/student/reports',
          icon: BarChart3,
          roles: [USER_ROLES.STUDENT],
        },
      ],
    },
  ];
}

// ============================================================================
// TEACHER NAVIGATION
// ============================================================================
function getTeacherNavigation(t: TFunction): NavSection[] {
  return [
    {
      id: 'main',
      items: [
        {
          id: 'teacher-dashboard',
          label: t('nav.dashboard'),
          href: '/teacher/dashboard',
          icon: LayoutDashboard,
          roles: [USER_ROLES.TEACHER],
        },
        {
          id: 'teacher-courses',
          label: t('nav.mySchedule'),
          href: '/teacher/courses',
          icon: BookOpen,
          roles: [USER_ROLES.TEACHER],
        },
        {
          id: 'teacher-start-session',
          label: t('nav.startAttendance'),
          href: '/teacher/start-session',
          icon: QrCode,
          roles: [USER_ROLES.TEACHER],
        },
      ],
    },
    {
      id: 'management',
      title: t('nav.sectionManagement'),
      items: [
        {
          id: 'teacher-sessions',
          label: t('nav.sessionHistory'),
          href: '/teacher/sessions',
          icon: Calendar,
          roles: [USER_ROLES.TEACHER],
        },
      ],
    },
    {
      id: 'reports',
      title: t('nav.sectionReports'),
      items: [
        {
          id: 'teacher-reports',
          label: t('nav.courseReports'),
          href: '/teacher/reports',
          icon: BarChart3,
          roles: [USER_ROLES.TEACHER],
        },
      ],
    },
  ];
}

// ============================================================================
// ADMIN NAVIGATION (Bölüm Danışmanı)
// ============================================================================
function getAdminNavigation(t: TFunction): NavSection[] {
  return [
    {
      id: 'main',
      items: [
        {
          id: 'admin-dashboard',
          label: t('nav.dashboard'),
          href: '/admin/dashboard',
          icon: LayoutDashboard,
          roles: [USER_ROLES.ADMIN],
        },
      ],
    },
    {
      id: 'academic',
      title: t('nav.sectionAcademic'),
      items: [
        {
          id: 'admin-courses',
          label: t('nav.courseManagement'),
          href: '/admin/courses',
          icon: BookOpen,
          roles: [USER_ROLES.ADMIN],
        },
        {
          id: 'admin-attendance-management',
          label: t('nav.attendanceManagement'),
          href: '/admin/attendance-management',
          icon: ClipboardList,
          roles: [USER_ROLES.ADMIN],
        },
        {
          id: 'admin-students',
          label: t('nav.studentManagement'),
          href: '/admin/students',
          icon: GraduationCap,
          roles: [USER_ROLES.ADMIN],
        },
        {
          id: 'admin-teachers',
          label: t('nav.teacherManagement'),
          href: '/admin/teachers',
          icon: Users,
          roles: [USER_ROLES.ADMIN],
        },
      ],
    },
    {
      id: 'facilities',
      title: t('nav.sectionFacilities'),
      items: [
        {
          id: 'admin-classrooms',
          label: t('nav.classroomManagement'),
          href: '/admin/classrooms',
          icon: Building2,
          roles: [USER_ROLES.ADMIN],
        },
        {
          id: 'admin-schedule',
          label: t('nav.scheduleManagement'),
          href: '/admin/schedule',
          icon: Calendar,
          roles: [USER_ROLES.ADMIN],
        },
        {
          id: 'admin-schedule-planner',
          label: t('nav.schedulePlanning'),
          href: '/admin/schedule-planner',
          icon: CalendarDays,
          roles: [USER_ROLES.ADMIN],
        },
        {
          id: 'admin-exam-scheduler',
          label: t('nav.examScheduler'),
          href: '/admin/exam-scheduler',
          icon: ClipboardCheck,
          roles: [USER_ROLES.ADMIN],
        },
      ],
    },
    {
      id: 'requests',
      title: t('nav.sectionRequests'),
      items: [
        {
          id: 'admin-device-requests',
          label: t('nav.deviceRequests'),
          href: '/admin/device-requests',
          icon: Smartphone,
          roles: [USER_ROLES.ADMIN],
        },
        {
          id: 'admin-device-management',
          label: t('nav.deviceManagement'),
          href: '/admin/device-management',
          icon: Shield,
          roles: [USER_ROLES.ADMIN],
        },
        {
          id: 'admin-excuses',
          label: t('nav.excuseManagement'),
          href: '/admin/excuses',
          icon: FileText,
          roles: [USER_ROLES.ADMIN],
        },
      ],
    },
    {
      id: 'reports',
      title: t('nav.sectionReportsAudit'),
      items: [
        {
          id: 'admin-reports',
          label: t('nav.departmentReports'),
          href: '/admin/reports',
          icon: BarChart3,
          roles: [USER_ROLES.ADMIN],
        },
        {
          id: 'admin-audit-logs',
          label: t('nav.auditLogs'),
          href: '/admin/audit-logs',
          icon: ScrollText,
          roles: [USER_ROLES.ADMIN],
        },
      ],
    },
    {
      id: 'system',
      title: t('nav.sectionSystem'),
      items: [
        {
          id: 'admin-settings',
          label: t('nav.systemSettings'),
          href: '/admin/settings',
          icon: Settings,
          roles: [USER_ROLES.ADMIN],
        },
      ],
    },
  ];
}

// ============================================================================
// SUPER ADMIN NAVIGATION (Dekan)
// ============================================================================
function getSuperAdminNavigation(t: TFunction): NavSection[] {
  return [
    {
      id: 'main',
      items: [
        {
          id: 'superadmin-dashboard',
          label: t('nav.dashboard'),
          href: '/superadmin/dashboard',
          icon: LayoutDashboard,
          roles: [USER_ROLES.SUPER_ADMIN],
        },
        {
          id: 'superadmin-faculty-overview',
          label: t('nav.facultyOverview'),
          href: '/superadmin/faculty-overview',
          icon: School,
          roles: [USER_ROLES.SUPER_ADMIN],
        },
      ],
    },
    {
      id: 'academic',
      title: t('nav.sectionAcademic'),
      items: [
        {
          id: 'superadmin-semesters',
          label: t('nav.semesterManagement'),
          href: '/superadmin/semesters',
          icon: Calendar,
          roles: [USER_ROLES.SUPER_ADMIN],
        },
      ],
    },
    {
      id: 'management',
      title: t('nav.sectionFacultyManagement'),
      items: [
        {
          id: 'superadmin-departments',
          label: t('nav.departmentManagement'),
          href: '/superadmin/departments',
          icon: Building,
          roles: [USER_ROLES.SUPER_ADMIN],
        },
        {
          id: 'superadmin-user-management',
          label: t('nav.userManagement'),
          href: '/superadmin/user-management',
          icon: Users,
          roles: [USER_ROLES.SUPER_ADMIN],
        },
      ],
    },
    {
      id: 'reports',
      title: t('nav.sectionReports'),
      items: [
        {
          id: 'superadmin-reports',
          label: t('nav.facultyReports'),
          href: '/superadmin/reports',
          icon: BarChart3,
          roles: [USER_ROLES.SUPER_ADMIN],
        },
      ],
    },
  ];
}

// ============================================================================
// ALFA ADMIN NAVIGATION (Rektör)
// ============================================================================
function getAlfaAdminNavigation(t: TFunction): NavSection[] {
  return [
    {
      id: 'main',
      items: [
        {
          id: 'alfaadmin-dashboard',
          label: t('nav.dashboard'),
          href: '/alfaadmin/dashboard',
          icon: LayoutDashboard,
          roles: [USER_ROLES.ALFA_ADMIN],
        },
        {
          id: 'alfaadmin-university',
          label: t('nav.universityOverview'),
          href: '/alfaadmin/university-overview',
          icon: Globe,
          roles: [USER_ROLES.ALFA_ADMIN],
        },
      ],
    },
    {
      id: 'management',
      title: t('nav.sectionUniversityManagement'),
      items: [
        {
          id: 'alfaadmin-faculties',
          label: t('nav.facultyManagement'),
          href: '/alfaadmin/faculties',
          icon: School,
          roles: [USER_ROLES.ALFA_ADMIN],
        },
        {
          id: 'alfaadmin-superadmins',
          label: t('nav.userManagement'),
          href: '/alfaadmin/superadmins',
          icon: Users,
          roles: [USER_ROLES.ALFA_ADMIN],
        },
      ],
    },
    {
      id: 'system',
      title: t('nav.sectionSystem'),
      items: [
        {
          id: 'alfaadmin-reports',
          label: t('nav.universityAttendanceReport'),
          href: '/alfaadmin/reports',
          icon: BarChart3,
          roles: [USER_ROLES.ALFA_ADMIN],
        },
      ],
    },
  ];
}

// ============================================================================
// BOTTOM NAVIGATION (Mobile)
// ============================================================================
export const getMobileBottomNav = (role: UserRole, t: TFunction, activeInterface?: 'primary' | 'teacher'): NavItem[] => {
  const roleNavMap: Record<UserRole, NavItem[]> = {
    [USER_ROLES.STUDENT]: [
      { id: 'home', label: t('nav.dashboard'), href: '/student/dashboard', icon: LayoutDashboard, roles: [USER_ROLES.STUDENT] },
      { id: 'courses', label: t('nav.program'), href: '/student/courses', icon: BookOpen, roles: [USER_ROLES.STUDENT] },
      { id: 'qr', label: t('nav.qrScan'), href: '/student/qr-scanner', icon: QrCode, roles: [USER_ROLES.STUDENT] },
      { id: 'attendance', label: t('nav.attendance'), href: '/student/attendance', icon: ClipboardList, roles: [USER_ROLES.STUDENT] },
    ],
    [USER_ROLES.TEACHER]: [
      { id: 'home', label: t('nav.dashboard'), href: '/teacher/dashboard', icon: LayoutDashboard, roles: [USER_ROLES.TEACHER] },
      { id: 'courses', label: t('nav.program'), href: '/teacher/courses', icon: BookOpen, roles: [USER_ROLES.TEACHER] },
      { id: 'qr', label: t('nav.attendance'), href: '/teacher/start-session', icon: QrCode, roles: [USER_ROLES.TEACHER] },
      { id: 'reports', label: t('nav.reports'), href: '/teacher/reports', icon: BarChart3, roles: [USER_ROLES.TEACHER] },
    ],
    [USER_ROLES.ADMIN]: [
      { id: 'home', label: t('nav.dashboard'), href: '/admin/dashboard', icon: LayoutDashboard, roles: [USER_ROLES.ADMIN] },
      { id: 'courses', label: t('nav.courses'), href: '/admin/courses', icon: BookOpen, roles: [USER_ROLES.ADMIN] },
      { id: 'students', label: t('courses.students'), href: '/admin/students', icon: GraduationCap, roles: [USER_ROLES.ADMIN] },
      { id: 'reports', label: t('nav.reports'), href: '/admin/reports', icon: BarChart3, roles: [USER_ROLES.ADMIN] },
    ],
    [USER_ROLES.SUPER_ADMIN]: [
      { id: 'home', label: t('nav.dashboard'), href: '/superadmin/dashboard', icon: LayoutDashboard, roles: [USER_ROLES.SUPER_ADMIN] },
      { id: 'departments', label: t('nav.departments'), href: '/superadmin/departments', icon: Building, roles: [USER_ROLES.SUPER_ADMIN] },
      { id: 'users', label: t('nav.users'), href: '/superadmin/user-management', icon: Users, roles: [USER_ROLES.SUPER_ADMIN] },
      { id: 'reports', label: t('nav.reports'), href: '/superadmin/reports', icon: BarChart3, roles: [USER_ROLES.SUPER_ADMIN] },
    ],
    [USER_ROLES.ALFA_ADMIN]: [
      { id: 'home', label: t('nav.dashboard'), href: '/alfaadmin/dashboard', icon: LayoutDashboard, roles: [USER_ROLES.ALFA_ADMIN] },
      { id: 'faculties', label: t('nav.faculties'), href: '/alfaadmin/faculties', icon: School, roles: [USER_ROLES.ALFA_ADMIN] },
      { id: 'university', label: t('nav.universityOverview'), href: '/alfaadmin/university-overview', icon: Globe, roles: [USER_ROLES.ALFA_ADMIN] },
      { id: 'reports', label: t('nav.reports'), href: '/alfaadmin/reports', icon: BarChart3, roles: [USER_ROLES.ALFA_ADMIN] },
    ],
  };

  // Dual-role kullanıcı teacher modunda → teacher bottom nav
  if (activeInterface === 'teacher' && isDualRole(role)) {
    return roleNavMap[USER_ROLES.TEACHER] || [];
  }

  return roleNavMap[role] || [];
};

// ============================================================================
// GET NAVIGATION BY ROLE
// ============================================================================
export function getNavigationByRole(role: UserRole, t: TFunction, activeInterface?: 'primary' | 'teacher'): NavSection[] {
  // Dual-role kullanıcı teacher modunda → teacher navigasyonu
  if (activeInterface === 'teacher' && isDualRole(role)) {
    return getTeacherNavigation(t);
  }

  const navigationMap: Record<UserRole, NavSection[]> = {
    [USER_ROLES.STUDENT]: getStudentNavigation(t),
    [USER_ROLES.TEACHER]: getTeacherNavigation(t),
    [USER_ROLES.ADMIN]: getAdminNavigation(t),
    [USER_ROLES.SUPER_ADMIN]: getSuperAdminNavigation(t),
    [USER_ROLES.ALFA_ADMIN]: getAlfaAdminNavigation(t),
  };

  return navigationMap[role] || [];
}

// ============================================================================
// COMMON NAVIGATION (Profile, Settings)
// ============================================================================
export function getCommonNavigation(t: TFunction): NavItem[] {
  return [
    {
      id: 'profile',
      label: t('nav.myProfile'),
      href: '/profile',
      icon: UserCircle,
      roles: Object.values(USER_ROLES) as UserRole[],
    },
    {
      id: 'settings',
      label: t('nav.settings'),
      href: '/settings',
      icon: Settings,
      roles: Object.values(USER_ROLES) as UserRole[],
    },
    {
      id: 'help',
      label: t('nav.help'),
      href: '/help',
      icon: HelpCircle,
      roles: Object.values(USER_ROLES) as UserRole[],
    },
  ];
}

// ============================================================================
// NAVIGATION HELPER FUNCTIONS
// ============================================================================

/**
 * Verilen path'in aktif olup olmadığını kontrol eder
 * Alt sayfa kontrolü yapar: /admin/courses/123 → /admin/courses aktif
 */
export function isActivePath(currentPath: string, itemPath: string): boolean {
  if (currentPath === itemPath) return true;
  return currentPath.startsWith(itemPath + '/');
}

/**
 * Navigation section'larındaki tüm item'ları düz liste olarak döndürür
 * Children varsa onları da dahil eder
 */
export function flattenNavigation(sections: NavSection[]): NavItem[] {
  return sections.flatMap((section) =>
    section.items.flatMap((item) =>
      item.children ? [item, ...item.children] : [item]
    )
  );
}

/**
 * Verilen path'e göre NavItem bulur
 * Aktif path kontrolü ile eşleşme yapar
 */
export function findNavItemByPath(path: string, role: UserRole, t: TFunction): NavItem | null {
  const sections = getNavigationByRole(role, t);
  const allItems = flattenNavigation(sections);

  // Tam eşleşme öncelikli
  const exactMatch = allItems.find((item) => item.href === path);
  if (exactMatch) return exactMatch;

  // Alt sayfa kontrolü
  return allItems.find((item) => isActivePath(path, item.href)) ?? null;
}

/**
 * Breadcrumb için path segmentlerini NavItem'lara dönüştürür
 * Her segment için karşılık gelen NavItem'ı bulur
 */
export function getBreadcrumbs(path: string, role: UserRole, t: TFunction): NavItem[] {
  const sections = getNavigationByRole(role, t);
  const allItems = [...flattenNavigation(sections), ...getCommonNavigation(t)];
  const breadcrumbs: NavItem[] = [];

  const segments = path.split('/').filter(Boolean);
  let currentPath = '';

  for (const segment of segments) {
    currentPath += '/' + segment;
    const item = allItems.find((i) => i.href === currentPath);
    if (item) {
      breadcrumbs.push(item);
    }
  }

  return breadcrumbs;
}

/**
 * Verilen role göre ana sayfa (dashboard) path'ini döndürür
 */
export function getDashboardPathByRole(role: UserRole): string {
  const dashboardPaths: Record<UserRole, string> = {
    [USER_ROLES.STUDENT]: '/student/dashboard',
    [USER_ROLES.TEACHER]: '/teacher/dashboard',
    [USER_ROLES.ADMIN]: '/admin/dashboard',
    [USER_ROLES.SUPER_ADMIN]: '/superadmin/dashboard',
    [USER_ROLES.ALFA_ADMIN]: '/alfaadmin/dashboard',
  };

  return dashboardPaths[role] || '/';
}
