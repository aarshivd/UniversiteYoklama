/**
 * Notification Service
 *
 * Factory functions for creating notification objects.
 * Used with NotificationContext's addNotification method.
 */

import type { NotificationType } from '@/contexts/NotificationContext';

// ============================================================================
// TYPES
// ============================================================================

interface NotificationData {
  type: NotificationType;
  title: string;
  message: string;
  href?: string;
}

// ============================================================================
// NOTIFICATION FACTORY FUNCTIONS
// ============================================================================

export const NotificationService = {
  // =========================================================================
  // MAZERET (EXCUSE) BİLDİRİMLERİ
  // =========================================================================

  /**
   * Mazeret onaylandığında gösterilecek bildirim
   */
  excuseApproved: (courseName: string, sessionDate: string): NotificationData => ({
    type: 'excuse',
    title: 'Mazeret Onaylandı',
    message: `${courseName} dersi için ${sessionDate} tarihli mazeret talebiniz onaylandı.`,
    href: '/student/excuses',
  }),

  /**
   * Mazeret reddedildiğinde gösterilecek bildirim
   */
  excuseRejected: (
    courseName: string,
    sessionDate: string,
    reason?: string
  ): NotificationData => ({
    type: 'excuse',
    title: 'Mazeret Reddedildi',
    message: `${courseName} dersi için ${sessionDate} tarihli mazeret talebiniz reddedildi.${
      reason ? ` Sebep: ${reason}` : ''
    }`,
    href: '/student/excuses',
  }),

  /**
   * Yeni mazeret talebi alındığında (öğretmenler için)
   */
  newExcuseReceived: (studentName: string, courseName: string): NotificationData => ({
    type: 'info',
    title: 'Yeni Mazeret Talebi',
    message: `${studentName} öğrencisi ${courseName} dersi için mazeret gönderdi.`,
    href: '/teacher/excuses',
  }),

  // =========================================================================
  // DEVAMSIZLIK (ATTENDANCE) BİLDİRİMLERİ
  // =========================================================================

  /**
   * Devamsızlık uyarısı (orta seviye)
   */
  attendanceWarning: (
    courseName: string,
    currentAbsences: number,
    limit: number
  ): NotificationData => ({
    type: 'warning',
    title: 'Devamsızlık Uyarısı',
    message: `${courseName} dersinde ${currentAbsences}/${limit} devamsızlık hakkınızı kullandınız.`,
    href: '/student/attendance',
  }),

  /**
   * Kritik devamsızlık uyarısı
   */
  attendanceCritical: (courseName: string, remainingAbsences: number): NotificationData => ({
    type: 'error',
    title: 'Kritik Devamsızlık!',
    message: `${courseName} dersinde sadece ${remainingAbsences} devamsızlık hakkınız kaldı!`,
    href: '/student/attendance',
  }),

  /**
   * Yoklama başladı bildirimi
   */
  sessionStarted: (courseName: string, classroomName: string): NotificationData => ({
    type: 'attendance',
    title: 'Yoklama Başladı',
    message: `${courseName} dersi için yoklama başladı. Derslik: ${classroomName}`,
    href: '/student/qr-scanner',
  }),

  /**
   * Yoklama kaydedildi bildirimi
   */
  attendanceRecorded: (courseName: string): NotificationData => ({
    type: 'success',
    title: 'Yoklama Kaydedildi',
    message: `${courseName} dersi için yoklamanız başarıyla kaydedildi.`,
    href: '/student/attendance',
  }),

  // =========================================================================
  // CİHAZ (DEVICE) BİLDİRİMLERİ
  // =========================================================================

  /**
   * Cihaz değişiklik talebi onaylandı
   */
  deviceRequestApproved: (): NotificationData => ({
    type: 'success',
    title: 'Cihaz Talebi Onaylandı',
    message: 'Yeni cihazınız sisteme kaydedildi. Artık bu cihazdan yoklama verebilirsiniz.',
  }),

  /**
   * Cihaz değişiklik talebi reddedildi
   */
  deviceRequestRejected: (reason?: string): NotificationData => ({
    type: 'error',
    title: 'Cihaz Talebi Reddedildi',
    message: `Cihaz değişiklik talebiniz reddedildi.${reason ? ` Sebep: ${reason}` : ''}`,
  }),

  /**
   * Yeni cihaz değişiklik talebi (adminler için)
   */
  newDeviceRequest: (studentName: string): NotificationData => ({
    type: 'info',
    title: 'Yeni Cihaz Talebi',
    message: `${studentName} öğrencisi cihaz değişiklik talebinde bulundu.`,
    href: '/admin/device-requests',
  }),

  // =========================================================================
  // GENEL BİLDİRİMLER
  // =========================================================================

  /**
   * Özel başarı bildirimi
   */
  success: (title: string, message: string, href?: string): NotificationData => ({
    type: 'success',
    title,
    message,
    href,
  }),

  /**
   * Özel hata bildirimi
   */
  error: (title: string, message: string, href?: string): NotificationData => ({
    type: 'error',
    title,
    message,
    href,
  }),

  /**
   * Özel uyarı bildirimi
   */
  warning: (title: string, message: string, href?: string): NotificationData => ({
    type: 'warning',
    title,
    message,
    href,
  }),

  /**
   * Özel bilgi bildirimi
   */
  info: (title: string, message: string, href?: string): NotificationData => ({
    type: 'info',
    title,
    message,
    href,
  }),
};

export default NotificationService;
