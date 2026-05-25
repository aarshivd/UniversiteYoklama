import { getNow } from '@/utils/timeUtils';
import type { ScheduledSession } from '../types';
import { getClassLevelFromCourseCode } from '@/utils/scheduleParser';

interface PrintableCourseScheduleProps {
  scheduledSessions: ScheduledSession[];
  departmentName?: string;
  facultyName?: string;
  semesterName?: string;
}

const HOURS = [
  '08:45 - 09:30',
  '09:40 - 10:25',
  '10:35 - 11:20',
  '11:30 - 12:15',
  '13:00 - 13:45',
  '13:55 - 14:40',
  '14:50 - 15:35',
  '15:45 - 16:30',
  '16:40 - 17:25',
  '17:35 - 20:10'
];

const DAYS = ['PAZARTESİ', 'SALI', 'ÇARŞAMBA', 'PERŞEMBE', 'CUMA'];

export default function PrintableCourseSchedule({
  scheduledSessions,
  departmentName,
  facultyName,
  semesterName = "2025-2026 GÜZ YARIYILI"
}: PrintableCourseScheduleProps) {
  const sessionMap = new Map<string, ScheduledSession>();

  scheduledSessions.forEach(session => {
  
    if (!session.startTime || !session.dayOfWeek) return;
    const classLevel = getClassLevelFromCourseCode(session.courseCode || '');
    let hourIdx = 0;
    const startT = session.startTime as string;
    const sHour = parseInt(startT.split(':')[0]!, 10);
    if (sHour === 8) hourIdx = 0;
    else if (sHour === 9) hourIdx = 1;
    else if (sHour === 10) hourIdx = 2;
    else if (sHour === 11) hourIdx = 3;
    else if (sHour === 13) hourIdx = 4;
    else if (sHour >= 14 && sHour < 15) hourIdx = 5;
    else if (sHour >= 15 && sHour < 16) hourIdx = 6;
    else if (sHour >= 16 && sHour < 17) hourIdx = 7;
    else if (sHour >= 17) hourIdx = 8;

    const key = `${session.dayOfWeek}-${hourIdx}-${classLevel}`;
    sessionMap.set(key, session);
  });

  const currentDate = getNow().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute:'2-digit' });

  return (
    <div className="hidden print:flex fixed inset-0 z-[9999] bg-white text-mtu-navy-900 font-sans print:m-0 print:p-8 overflow-visible" style={{ '@page': { size: 'A4 landscape', margin: '0' } } as any}>
      <div className="w-full mx-auto max-w-[280mm] flex flex-col">
        
        {}
        <div className="flex justify-between items-center border-b-[3px] border-mtu-navy-900 pb-3 mb-3 shrink-0">
          <div className="flex items-center gap-4">
            <img src="/mtu-logo.png" alt="MTU Logo" className="h-16 w-auto object-contain" />
            <div className="flex flex-col">
              <h1 className="text-xl font-bold tracking-wide text-mtu-navy-900 leading-tight">MALATYA TURGUT ÖZAL ÜNİVERSİTESİ</h1>
              <span className="text-sm font-semibold text-mtu-turquoise-600">Yoklama Yönetim Sistemi</span>
            </div>
          </div>
          <div className="flex flex-col items-end text-right">
            <span className="text-sm font-bold text-mtu-navy-900">{currentDate}</span>
            <span className="text-xs font-semibold text-gray-500 mt-0.5 max-w-[200px] leading-tight">Bu veri tabanı sisteminden alınan anlık ve en güncel taslaktır.</span>
          </div>
        </div>

        {}
        <div className="relative overflow-hidden bg-mtu-navy-50 rounded-xl border border-mtu-navy-100 p-3 text-center shadow-sm shrink-0 mb-4" style={{ breakInside: 'avoid' }}>
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-mtu-turquoise-400 via-mtu-navy-600 to-mtu-gold-500" />
          {facultyName && (
            <h2 className="text-md font-semibold tracking-wide text-mtu-navy-700 uppercase mb-1">
              {facultyName}
            </h2>
          )}
          <h2 className="text-lg font-bold tracking-widest text-mtu-navy-900 uppercase">
            {departmentName || "BÖLÜM BİLGİSİ BULUNAMADI"}
          </h2>
          <h3 className="text-sm font-bold text-mtu-navy-600 mt-1 uppercase tracking-wider">
            {semesterName} - HAFTALIK DERS PROGRAMI
          </h3>
        </div>

        {}
        <div className="rounded-xl border border-gray-200 shadow-sm w-full relative overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-mtu-gold-400 via-mtu-turquoise-500 to-mtu-navy-600" />
          <table className="w-full text-center border-collapse text-[11px] leading-snug table-fixed">
            <thead className="bg-[#1a2b4c] text-white">
              <tr>
                <th className="py-2.5 w-10 uppercase tracking-widest border-r border-[#2d426d] font-bold text-[10px] text-mtu-gold-400">Gün</th>
                <th className="py-2.5 w-24 uppercase tracking-widest border-r border-[#2d426d] font-bold text-[10px] text-mtu-turquoise-300">SAAT</th>
                <th className="py-2.5 uppercase tracking-widest border-r border-[#2d426d] font-semibold">I. SINIF</th>
                <th className="py-2.5 uppercase tracking-widest border-r border-[#2d426d] font-semibold">II. SINIF</th>
                <th className="py-2.5 uppercase tracking-widest border-r border-[#2d426d] font-semibold">III. SINIF</th>
                <th className="py-2.5 uppercase tracking-widest font-semibold">IV. SINIF</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {DAYS.map((dayName, dayIndex) => {
  
                const realDayOfWeek = dayIndex + 1;
                return HOURS.map((hourLabel, hourIndex) => {
  
                  const isFirstHour = hourIndex === 0;
                  const rowClass = hourIndex % 2 === 0 ? "bg-white" : "bg-slate-50/60";

                  return (
                    <tr key={`${dayIndex}-${hourIndex}`} className={rowClass + " border-b border-gray-100"} style={{ breakInside: 'avoid-page' }}>
                      {isFirstHour && (
                        <td
                          rowSpan={HOURS.length}
                          className="border-r border-gray-200 bg-mtu-navy-50/50 text-mtu-navy-900 font-bold tracking-[0.2em] relative"
                        >
                          <div className="flex items-center justify-center min-h-[50px] h-full overflow-hidden">
                            <span style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
                              {dayName}
                            </span>
                          </div>
                        </td>
                      )}
                      
                      <td className="border-r border-gray-100 py-1 font-bold text-mtu-navy-800 tracking-wide text-[10px]">
                        {hourLabel}
                      </td>
                      
                      {[1, 2, 3, 4].map(level => {
  
                        const session = sessionMap.get(`${realDayOfWeek}-${hourIndex}-${level}`);
                        return (
                          <td key={level} className="border-r border-gray-100 px-1 py-1 align-middle overflow-hidden">
                            {session ? (
                              <div className="flex flex-col gap-1 my-0.5 justify-center items-center w-full max-w-full">
                                <span className="font-bold text-mtu-navy-900 w-full" style={{ wordBreak: 'break-word', overflowWrap: 'break-word', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{session.courseCode} {session.courseName}</span>
                                <div className="flex items-center justify-center gap-1.5 mt-0.5 w-full flex-wrap">
                                  {session.sessionType === 'Theoretical'
                                    ? <span className="text-[10px] font-bold text-mtu-turquoise-700 bg-mtu-turquoise-50 px-1 py-[1px] border border-mtu-turquoise-200 rounded shrink-0" title="Teorik">T</span>
                                    : <span className="text-[10px] font-bold text-mtu-navy-700 bg-mtu-navy-50 px-1 py-[1px] border border-mtu-navy-200 rounded shrink-0" title="Uygulamalı">U</span>
                                  }
                                  <span className="text-[10px] font-bold text-mtu-orange-500 bg-mtu-orange-50 px-1.5 py-[1px] rounded uppercase shrink-0">{session.classroomName}</span>
                                  <span className="text-[10px] font-medium text-gray-600 truncate max-w-full inline-block" title={session.teacherName}>{session.teacherName}</span>
                                </div>
                              </div>
                            ) : (
                              <div className="min-h-[20px] w-full" />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                });
              })}
            </tbody>
          </table>
        </div>
        
        {}
        <div className="mt-auto flex justify-between items-center text-[10px] font-medium text-gray-400 border-t border-gray-200 pt-3 shrink-0" style={{ breakInside: 'avoid' }}>
          <span>MTÜ Yoklama Sistemi - Planlama Modülü</span>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-mtu-navy-900"></span> MTÜ
            <span className="w-2 h-2 rounded-full bg-mtu-turquoise-400 ml-2"></span> Akademik Yönetim
          </div>
        </div>
      </div>

      {}
      <style>{`
        @media print {
          html, body {
            height: 100%;
            margin: 0 !important;
            padding: 0 !important;
          }
          body * {
            visibility: hidden;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .print\\:flex, .print\\:flex * {
            visibility: visible;
          }
          .print\\:flex {
            position: absolute;
            left: 0;
            top: 0;
            width: 100vw;
            box-sizing: border-box;
          }
          @page {
            size: A4 landscape;
            margin: 0;
          }
        }
      `}</style>
    </div>
  );
}

