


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


export function getClassLevelRoman(level: number): string {
  switch (level) {
    case 1: return 'I.SINIF';
    case 2: return 'II.SINIF';
    case 3: return 'III.SINIF';
    case 4: return 'IV.SINIF';
    default: return 'I.SINIF';
  }
}

