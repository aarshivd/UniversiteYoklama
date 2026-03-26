export const Strings = {
  APP_NAME: 'MTÜ Yoklama',

  // Auth
  LOGIN_TITLE: 'Giriş Yap',
  LOGIN_SUBTITLE: 'Malatya Turgut Özal Üniversitesi Yoklama Sistemi',
  EMAIL_PLACEHOLDER: 'E-posta adresiniz',
  PASSWORD_PLACEHOLDER: 'Şifreniz',
  FORGOT_PASSWORD: 'Şifremi Unuttum',
  LOGIN_BUTTON: 'Giriş Yap',
  LOGOUT_BUTTON: 'Çıkış Yap',

  // Attendance
  SCAN_QR: 'QR Kod Tara',
  ATTENDANCE_SUCCESS: 'Yoklamanız başarıyla alındı',
  ATTENDANCE_FAILED: 'Yoklama kaydedilemedi',
  SESSION_ACTIVE: 'Oturum Aktif',
  SESSION_ENDED: 'Oturum Sona Erdi',

  // Location
  LOCATION_PERMISSION_TITLE: 'Konum İzni Gerekli',
  LOCATION_PERMISSION_MESSAGE: 'Yoklama doğrulaması için konum erişimi gereklidir.',
  MOCK_LOCATION_DETECTED: 'Sahte konum algılandı. Yoklama kaydedilemez.',
  OUT_OF_RANGE: 'Derslik alanı dışındasınız',
  WITHIN_RANGE: 'Derslik alanı içindesiniz',

  // Errors
  NETWORK_ERROR: 'Bağlantı hatası. Lütfen internet bağlantınızı kontrol edin.',
  SERVER_ERROR: 'Sunucu hatası. Lütfen daha sonra tekrar deneyin.',
  UNAUTHORIZED: 'Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.',
  UNKNOWN_ERROR: 'Beklenmeyen bir hata oluştu.',

  // Teacher
  START_SESSION: 'Oturum Başlat',
  END_SESSION: 'Oturumu Sonlandır',
  REFRESH_QR: 'QR Yenile',
  STUDENTS_PRESENT: 'Mevcut Öğrenci',

  // Navigation
  TAB_HOME: 'Ana Sayfa',
  TAB_SCANNER: 'QR Tara',
  TAB_COURSES: 'Derslerim',
  TAB_PROFILE: 'Profil',
  TAB_SESSION: 'Oturum',
} as const;
