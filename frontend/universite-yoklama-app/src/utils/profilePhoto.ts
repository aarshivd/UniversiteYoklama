import { fileUploadApi } from '@/services/api/fileUploadApi';

export function getStudentPhotoSrc(
  studentId: number | undefined | null,
  profilePhotoUpdatedAt: string | undefined | null
): string | undefined {
  if (!studentId || !profilePhotoUpdatedAt) return undefined;
  const parsed = new Date(profilePhotoUpdatedAt).getTime();
  if (Number.isNaN(parsed)) return undefined;
  return fileUploadApi.getProfilePhotoUrl(studentId, parsed);
}
