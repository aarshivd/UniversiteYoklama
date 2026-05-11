

import type { NotificationType } from '@/contexts/NotificationContext';


interface NotificationData {
  type: NotificationType;
  title: string;
  message: string;
  href?: string;
}


export const NotificationService = {

  
  excuseApproved: (courseName: string, sessionDate: string): NotificationData => ({
    type: 'excuse',
    title: 'Mazeret Onaylandı',
    message: `${courseName} dersi için ${sessionDate} tarihli mazeret talebiniz onaylandı.`,
    href: '/student/excuses',
  }),

  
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

  
  newExcuseReceived: (studentName: string, courseName: string): NotificationData => ({
    type: 'info',
    title: 'Yeni Mazeret Talebi',
    message: `${studentName} öğrencisi ${courseName} dersi için mazeret gönderdi.`,
    href: '/teacher/excuses',
  }),


  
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

  
  attendanceCritical: (courseName: string, remainingAbsences: number): NotificationData => ({
    type: 'error',
    title: 'Kritik Devamsızlık!',
    message: `${courseName} dersinde sadece ${remainingAbsences} devamsızlık hakkınız kaldı!`,
    href: '/student/attendance',
  }),

  
  sessionStarted: (courseName: string, classroomName: string): NotificationData => ({
    type: 'attendance',
    title: 'Yoklama Başladı',
    message: `${courseName} dersi için yoklama başladı. Derslik: ${classroomName}`,
    href: '/student/qr-scanner',
  }),

  
  attendanceRecorded: (courseName: string): NotificationData => ({
    type: 'success',
    title: 'Yoklama Kaydedildi',
    message: `${courseName} dersi için yoklamanız başarıyla kaydedildi.`,
    href: '/student/attendance',
  }),


  
  deviceRequestApproved: (): NotificationData => ({
    type: 'success',
    title: 'Cihaz Talebi Onaylandı',
    message: 'Yeni cihazınız sisteme kaydedildi. Artık bu cihazdan yoklama verebilirsiniz.',
  }),

  
  deviceRequestRejected: (reason?: string): NotificationData => ({
    type: 'error',
    title: 'Cihaz Talebi Reddedildi',
    message: `Cihaz değişiklik talebiniz reddedildi.${reason ? ` Sebep: ${reason}` : ''}`,
  }),

  
  newDeviceRequest: (studentName: string): NotificationData => ({
    type: 'info',
    title: 'Yeni Cihaz Talebi',
    message: `${studentName} öğrencisi cihaz değişiklik talebinde bulundu.`,
    href: '/admin/device-requests',
  }),


  
  success: (title: string, message: string, href?: string): NotificationData => ({
    type: 'success',
    title,
    message,
    href,
  }),

  
  error: (title: string, message: string, href?: string): NotificationData => ({
    type: 'error',
    title,
    message,
    href,
  }),

  
  warning: (title: string, message: string, href?: string): NotificationData => ({
    type: 'warning',
    title,
    message,
    href,
  }),

  
  info: (title: string, message: string, href?: string): NotificationData => ({
    type: 'info',
    title,
    message,
    href,
  }),
};

export default NotificationService;

