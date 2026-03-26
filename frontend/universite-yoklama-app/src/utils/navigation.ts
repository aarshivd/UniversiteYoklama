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
// STUDENT NAVIGATION
// ============================================================================
const studentNavigation: NavSection[] = [
  {
    id: 'main',
    items: [
      {
        id: 'student-dashboard',
        label: 'Ana Sayfa',
        href: '/student/dashboard',
        icon: LayoutDashboard,
        roles: [USER_ROLES.STUDENT],
      },
      {
        id: 'student-courses',
        label: 'Programım',
        href: '/student/courses',
        icon: BookOpen,
        roles: [USER_ROLES.STUDENT],
      },
      {
        id: 'student-qr',
        label: 'QR Tara',
        href: '/student/qr-scanner',
        icon: QrCode,
        roles: [USER_ROLES.STUDENT],
      },
    ],
  },
  {
    id: 'attendance',
    title: 'Yoklama',
    items: [
      {
        id: 'student-attendance',
        label: 'Yoklama Geçmişi',
        href: '/student/attendance',
        icon: ClipboardList,
        roles: [USER_ROLES.STUDENT],
      },
      {
        id: 'student-excuses',
        label: 'Mazeretlerim',
        href: '/student/excuses',
        icon: FileText,
        roles: [USER_ROLES.STUDENT],
      },
    ],
  },
  {
    id: 'reports',
    title: 'Raporlar',
    items: [
      {
        id: 'student-reports',
        label: 'Devamsızlık Raporu',
        href: '/student/reports',
        icon: BarChart3,
        roles: [USER_ROLES.STUDENT],
      },
    ],
  },
];

// ============================================================================
// TEACHER NAVIGATION
// ============================================================================
const teacherNavigation: NavSection[] = [
  {
    id: 'main',
    items: [
      {
        id: 'teacher-dashboard',
        label: 'Ana Sayfa',
        href: '/teacher/dashboard',
        icon: LayoutDashboard,
        roles: [USER_ROLES.TEACHER],
      },
      {
        id: 'teacher-courses',
        label: 'Programım',
        href: '/teacher/courses',
        icon: BookOpen,
        roles: [USER_ROLES.TEACHER],
      },
      {
        id: 'teacher-start-session',
        label: 'Yoklama Başlat',
        href: '/teacher/start-session',
        icon: QrCode,
        roles: [USER_ROLES.TEACHER],
      },
    ],
  },
  {
    id: 'management',
    title: 'Yönetim',
    items: [
      {
        id: 'teacher-sessions',
        label: 'Oturum Geçmişi',
        href: '/teacher/sessions',
        icon: Calendar,
        roles: [USER_ROLES.TEACHER],
      },
    ],
  },
  {
    id: 'reports',
    title: 'Raporlar',
    items: [
      {
        id: 'teacher-reports',
        label: 'Ders Raporları',
        href: '/teacher/reports',
        icon: BarChart3,
        roles: [USER_ROLES.TEACHER],
      },
    ],
  },
];

// ============================================================================
// ADMIN NAVIGATION (Bölüm Danışmanı)
// ============================================================================
const adminNavigation: NavSection[] = [
  {
    id: 'main',
    items: [
      {
        id: 'admin-dashboard',
        label: 'Ana Sayfa',
        href: '/admin/dashboard',
        icon: LayoutDashboard,
        roles: [USER_ROLES.ADMIN],
      },
    ],
  },
  {
    id: 'academic',
    title: 'Akademik Yönetim',
    items: [
      {
        id: 'admin-courses',
        label: 'Ders Yönetimi',
        href: '/admin/courses',
        icon: BookOpen,
        roles: [USER_ROLES.ADMIN],
      },
      {
        id: 'admin-attendance-management',
        label: 'Yoklama Yönetimi',
        href: '/admin/attendance-management',
        icon: ClipboardList,
        roles: [USER_ROLES.ADMIN],
      },
      {
        id: 'admin-students',
        label: 'Öğrenci Yönetimi',
        href: '/admin/students',
        icon: GraduationCap,
        roles: [USER_ROLES.ADMIN],
      },
      {
        id: 'admin-teachers',
        label: 'Öğretmen Yönetimi',
        href: '/admin/teachers',
        icon: Users,
        roles: [USER_ROLES.ADMIN],
      },
    ],
  },
  {
    id: 'facilities',
    title: 'Tesis Yönetimi',
    items: [
      {
        id: 'admin-classrooms',
        label: 'Derslik Yönetimi',
        href: '/admin/classrooms',
        icon: Building2,
        roles: [USER_ROLES.ADMIN],
      },
      {
        id: 'admin-schedule',
        label: 'Program Yönetimi',
        href: '/admin/schedule',
        icon: Calendar,
        roles: [USER_ROLES.ADMIN],
      },
      {
        id: 'admin-schedule-planner',
        label: 'Program Planlama',
        href: '/admin/schedule-planner',
        icon: CalendarDays,
        roles: [USER_ROLES.ADMIN],
      },
      {
        id: 'admin-exam-scheduler',
        label: 'Sınav Planlama',
        href: '/admin/exam-scheduler',
        icon: ClipboardCheck,
        roles: [USER_ROLES.ADMIN],
      },
    ],
  },
  {
    id: 'requests',
    title: 'Talepler',
    items: [
      {
        id: 'admin-device-requests',
        label: 'Cihaz Talepleri',
        href: '/admin/device-requests',
        icon: Smartphone,
        roles: [USER_ROLES.ADMIN],
      },
      {
        id: 'admin-device-management',
        label: 'Cihaz Yönetimi',
        href: '/admin/device-management',
        icon: Shield,
        roles: [USER_ROLES.ADMIN],
      },
      {
        id: 'admin-excuses',
        label: 'Mazeret Yönetimi',
        href: '/admin/excuses',
        icon: FileText,
        roles: [USER_ROLES.ADMIN],
      },
    ],
  },
  {
    id: 'reports',
    title: 'Raporlar & Denetim',
    items: [
      {
        id: 'admin-reports',
        label: 'Bölüm Raporları',
        href: '/admin/reports',
        icon: BarChart3,
        roles: [USER_ROLES.ADMIN],
      },
      {
        id: 'admin-audit-logs',
        label: 'Denetim Kayıtları',
        href: '/admin/audit-logs',
        icon: ScrollText,
        roles: [USER_ROLES.ADMIN],
      },
    ],
  },
  {
    id: 'system',
    title: 'Sistem',
    items: [
      {
        id: 'admin-settings',
        label: 'Sistem Ayarları',
        href: '/admin/settings',
        icon: Settings,
        roles: [USER_ROLES.ADMIN],
      },
    ],
  },
];

// ============================================================================
// SUPER ADMIN NAVIGATION (Dekan)
// ============================================================================
const superAdminNavigation: NavSection[] = [
  {
    id: 'main',
    items: [
      {
        id: 'superadmin-dashboard',
        label: 'Ana Sayfa',
        href: '/superadmin/dashboard',
        icon: LayoutDashboard,
        roles: [USER_ROLES.SUPER_ADMIN],
      },
      {
        id: 'superadmin-faculty-overview',
        label: 'Fakülte Genel Bakış',
        href: '/superadmin/faculty-overview',
        icon: School,
        roles: [USER_ROLES.SUPER_ADMIN],
      },
    ],
  },
  {
    id: 'academic',
    title: 'Akademik Yönetim',
    items: [
      {
        id: 'superadmin-semesters',
        label: 'Dönem Yönetimi',
        href: '/superadmin/semesters',
        icon: Calendar,
        roles: [USER_ROLES.SUPER_ADMIN],
      },
    ],
  },
  {
    id: 'management',
    title: 'Fakülte Yönetimi',
    items: [
      {
        id: 'superadmin-departments',
        label: 'Bölüm Yönetimi',
        href: '/superadmin/departments',
        icon: Building,
        roles: [USER_ROLES.SUPER_ADMIN],
      },
      {
        id: 'superadmin-user-management',
        label: 'Kullanıcı Yönetimi',
        href: '/superadmin/user-management',
        icon: Users,
        roles: [USER_ROLES.SUPER_ADMIN],
      },
    ],
  },
  {
    id: 'reports',
    title: 'Raporlar',
    items: [
      {
        id: 'superadmin-reports',
        label: 'Fakülte Raporları',
        href: '/superadmin/reports',
        icon: BarChart3,
        roles: [USER_ROLES.SUPER_ADMIN],
      },
    ],
  },
];

// ============================================================================
// ALFA ADMIN NAVIGATION (Rektör)
// ============================================================================
const alfaAdminNavigation: NavSection[] = [
  {
    id: 'main',
    items: [
      {
        id: 'alfaadmin-dashboard',
        label: 'Ana Sayfa',
        href: '/alfaadmin/dashboard',
        icon: LayoutDashboard,
        roles: [USER_ROLES.ALFA_ADMIN],
      },
      {
        id: 'alfaadmin-university',
        label: 'Üniversite Genel Bakış',
        href: '/alfaadmin/university-overview',
        icon: Globe,
        roles: [USER_ROLES.ALFA_ADMIN],
      },
    ],
  },
  {
    id: 'management',
    title: 'Üniversite Yönetimi',
    items: [
      {
        id: 'alfaadmin-faculties',
        label: 'Fakülte Yönetimi',
        href: '/alfaadmin/faculties',
        icon: School,
        roles: [USER_ROLES.ALFA_ADMIN],
      },
      {
        id: 'alfaadmin-superadmins',
        label: 'Kullanıcı Yönetimi',
        href: '/alfaadmin/superadmins',
        icon: Users,
        roles: [USER_ROLES.ALFA_ADMIN],
      },
    ],
  },
  {
    id: 'system',
    title: 'Sistem',
    items: [
      {
        id: 'alfaadmin-reports',
        label: 'Üniversite Yoklama Raporu',
        href: '/alfaadmin/reports',
        icon: BarChart3,
        roles: [USER_ROLES.ALFA_ADMIN],
      },
    ],
  },
];

// ============================================================================
// BOTTOM NAVIGATION (Mobile)
// ============================================================================
export const getMobileBottomNav = (role: UserRole, activeInterface?: 'primary' | 'teacher'): NavItem[] => {
  const roleNavMap: Record<UserRole, NavItem[]> = {
    [USER_ROLES.STUDENT]: [
      { id: 'home', label: 'Ana Sayfa', href: '/student/dashboard', icon: LayoutDashboard, roles: [USER_ROLES.STUDENT] },
      { id: 'courses', label: 'Program', href: '/student/courses', icon: BookOpen, roles: [USER_ROLES.STUDENT] },
      { id: 'qr', label: 'QR Tara', href: '/student/qr-scanner', icon: QrCode, roles: [USER_ROLES.STUDENT] },
      { id: 'attendance', label: 'Yoklama', href: '/student/attendance', icon: ClipboardList, roles: [USER_ROLES.STUDENT] },
    ],
    [USER_ROLES.TEACHER]: [
      { id: 'home', label: 'Ana Sayfa', href: '/teacher/dashboard', icon: LayoutDashboard, roles: [USER_ROLES.TEACHER] },
      { id: 'courses', label: 'Program', href: '/teacher/courses', icon: BookOpen, roles: [USER_ROLES.TEACHER] },
      { id: 'qr', label: 'Yoklama', href: '/teacher/start-session', icon: QrCode, roles: [USER_ROLES.TEACHER] },
      { id: 'reports', label: 'Raporlar', href: '/teacher/reports', icon: BarChart3, roles: [USER_ROLES.TEACHER] },
    ],
    [USER_ROLES.ADMIN]: [
      { id: 'home', label: 'Ana Sayfa', href: '/admin/dashboard', icon: LayoutDashboard, roles: [USER_ROLES.ADMIN] },
      { id: 'courses', label: 'Dersler', href: '/admin/courses', icon: BookOpen, roles: [USER_ROLES.ADMIN] },
      { id: 'students', label: 'Öğrenciler', href: '/admin/students', icon: GraduationCap, roles: [USER_ROLES.ADMIN] },
      { id: 'reports', label: 'Raporlar', href: '/admin/reports', icon: BarChart3, roles: [USER_ROLES.ADMIN] },
    ],
    [USER_ROLES.SUPER_ADMIN]: [
      { id: 'home', label: 'Ana Sayfa', href: '/superadmin/dashboard', icon: LayoutDashboard, roles: [USER_ROLES.SUPER_ADMIN] },
      { id: 'departments', label: 'Bölümler', href: '/superadmin/departments', icon: Building, roles: [USER_ROLES.SUPER_ADMIN] },
      { id: 'users', label: 'Kullanıcılar', href: '/superadmin/user-management', icon: Users, roles: [USER_ROLES.SUPER_ADMIN] },
      { id: 'reports', label: 'Raporlar', href: '/superadmin/reports', icon: BarChart3, roles: [USER_ROLES.SUPER_ADMIN] },
    ],
    [USER_ROLES.ALFA_ADMIN]: [
      { id: 'home', label: 'Ana Sayfa', href: '/alfaadmin/dashboard', icon: LayoutDashboard, roles: [USER_ROLES.ALFA_ADMIN] },
      { id: 'faculties', label: 'Fakülteler', href: '/alfaadmin/faculties', icon: School, roles: [USER_ROLES.ALFA_ADMIN] },
      { id: 'university', label: 'Üniversite', href: '/alfaadmin/university-overview', icon: Globe, roles: [USER_ROLES.ALFA_ADMIN] },
      { id: 'reports', label: 'Raporlar', href: '/alfaadmin/reports', icon: BarChart3, roles: [USER_ROLES.ALFA_ADMIN] },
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
export function getNavigationByRole(role: UserRole, activeInterface?: 'primary' | 'teacher'): NavSection[] {
  // Dual-role kullanıcı teacher modunda → teacher navigasyonu
  if (activeInterface === 'teacher' && isDualRole(role)) {
    return teacherNavigation;
  }

  const navigationMap: Record<UserRole, NavSection[]> = {
    [USER_ROLES.STUDENT]: studentNavigation,
    [USER_ROLES.TEACHER]: teacherNavigation,
    [USER_ROLES.ADMIN]: adminNavigation,
    [USER_ROLES.SUPER_ADMIN]: superAdminNavigation,
    [USER_ROLES.ALFA_ADMIN]: alfaAdminNavigation,
  };

  return navigationMap[role] || [];
}

// ============================================================================
// COMMON NAVIGATION (Profile, Settings)
// ============================================================================
export const commonNavigation: NavItem[] = [
  {
    id: 'profile',
    label: 'Profilim',
    href: '/profile',
    icon: UserCircle,
    roles: Object.values(USER_ROLES) as UserRole[],
  },
  {
    id: 'settings',
    label: 'Ayarlar',
    href: '/settings',
    icon: Settings,
    roles: Object.values(USER_ROLES) as UserRole[],
  },
  {
    id: 'help',
    label: 'Yardım',
    href: '/help',
    icon: HelpCircle,
    roles: Object.values(USER_ROLES) as UserRole[],
  },
];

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
export function findNavItemByPath(path: string, role: UserRole): NavItem | null {
  const sections = getNavigationByRole(role);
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
export function getBreadcrumbs(path: string, role: UserRole): NavItem[] {
  const sections = getNavigationByRole(role);
  const allItems = [...flattenNavigation(sections), ...commonNavigation];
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
