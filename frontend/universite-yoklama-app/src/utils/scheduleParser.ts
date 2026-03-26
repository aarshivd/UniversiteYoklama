/**
 * Yardımcı fonksiyonlar: Program planlama ve yazdırma işlemleri için sınıf seviyesi çıkarma.
 */

/**
 * Ders kodundan (Örn: BİLM201, TBF001, İNG101) sınıf seviyesini rakam olarak döndürür.
 * 
 * - İlk eşleşen rakam 1 veya 0 ise -> 1. Sınıf
 * - İlk eşleşen rakam 2 ise -> 2. Sınıf
 * - İlk eşleşen rakam 3 ise -> 3. Sınıf
 * - İlk eşleşen rakam 4 ise -> 4. Sınıf
 * - Eşleşme yoksa -> 1. Sınıf (Varsayılan)
 * 
 * @param courseCode Ders Kodu örneğin 'BİLM201'
 * @returns 1, 2, 3 veya 4
 */
export function getClassLevelFromCourseCode(courseCode?: string): number {
  if (!courseCode) return 1;

  const match = courseCode.match(/\d/);
  if (!match) return 1;

  const firstDigit = parseInt(match[0], 10);
  
  if (firstDigit === 0 || firstDigit === 1) return 1;
  if (firstDigit === 2) return 2;
  if (firstDigit === 3) return 3;
  if (firstDigit >= 4) return 4;

  return 1;
}

/**
 * Integer sınıf seviyesini Roma rakamlı formata çevirir. (Görsel uyumluluğu için)
 */
export function getClassLevelRoman(level: number): string {
  switch (level) {
    case 1: return 'I.SINIF';
    case 2: return 'II.SINIF';
    case 3: return 'III.SINIF';
    case 4: return 'IV.SINIF';
    default: return 'I.SINIF';
  }
}
