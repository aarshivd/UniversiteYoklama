import type { AttendedStudent } from '../types';

export function buildDuplicateIpMap(students: AttendedStudent[]): Map<string, number[]> {
  const byIp = new Map<string, number[]>();
  for (const s of students) {
    if (!s.ipAddress) continue;
    const arr = byIp.get(s.ipAddress) ?? [];
    arr.push(s.studentId);
    byIp.set(s.ipAddress, arr);
  }
  for (const [ip, ids] of byIp) {
    if (ids.length < 2) byIp.delete(ip);
  }
  return byIp;
}

export function buildDuplicateStudentSet(duplicateMap: Map<string, number[]>): Set<number> {
  const set = new Set<number>();
  for (const ids of duplicateMap.values()) {
    for (const id of ids) set.add(id);
  }
  return set;
}
