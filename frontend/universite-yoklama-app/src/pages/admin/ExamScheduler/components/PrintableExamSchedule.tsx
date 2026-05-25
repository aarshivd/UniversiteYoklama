import { getNow } from '@/utils/timeUtils';
const trTranslations: Record<string, string> = {
  'exam.midtermSchedule': 'ARA SINAV (VİZE) PROGRAMI',
  'exam.finalSchedule': 'FİNAL PROGRAMI',
  'exam.makeupSchedule': 'BÜTÜNLEME PROGRAMI',
  'days.sunday': 'Pazar',
  'days.monday': 'Pazartesi',
  'days.tuesday': 'Salı',
  'days.wednesday': 'Çarşamba',
  'days.thursday': 'Perşembe',
  'days.friday': 'Cuma',
  'days.saturday': 'Cumartesi',
  'exam.printUniversity': 'MALATYA TURGUT ÖZAL ÜNİVERSİTESİ',
  'exam.printSystem': 'Sınav Programı Sistemi',
  'exam.printDraftNotice': 'Bu bir taslaktır. Kesin program için bölüm panolarını kontrol ediniz.',
  'exam.printNoDepartment': 'BÖLÜM BELİRTİLMEMİŞ',
  'exam.printDayHeader': 'GÜN',
  'exam.printClass1': '1. SINIF',
  'exam.printClass2': '2. SINIF',
  'exam.printClass3': '3. SINIF',
  'exam.printClass4': '4. SINIF',
  'exam.printDurationMinShort': 'dk',
  'exam.printFooterSystem': 'MTÜ Yoklama ve Sınav Sistemi tarafından oluşturulmuştur.',
  'exam.printFooterAcademic': 'Akademik Başarılar Dileriz'
};
import type { ScheduledExam, ExamType } from '../types';
import { getClassLevelFromCourseCode } from '@/utils/scheduleParser';

interface PrintableExamScheduleProps {
  scheduledExams: ScheduledExam[];
  examType: ExamType;
  departmentName?: string;
  facultyName?: string;
  semesterName?: string;
}

export default function PrintableExamSchedule({
  scheduledExams,
  examType,
  departmentName,
  facultyName,
  semesterName = "2025-2026 GÜZ DÖNEMİ"
}: PrintableExamScheduleProps) {
  const t = (key: string) => trTranslations[key] || key;

  const examLabels: Record<ExamType, string> = {
    Midterm: t('exam.midtermSchedule'),
    Final: t('exam.finalSchedule'),
    Makeup: t('exam.makeupSchedule'),
  };

  const dayNames = [
    t('days.sunday').toUpperCase(),
    t('days.monday').toUpperCase(),
    t('days.tuesday').toUpperCase(),
    t('days.wednesday').toUpperCase(),
    t('days.thursday').toUpperCase(),
    t('days.friday').toUpperCase(),
    t('days.saturday').toUpperCase(),
  ];
  const exactDates = Array.from(new Set(
    scheduledExams
      .filter(ex => ex.startDateTime)
      .map(ex => ex.startDateTime!.split('T')[0]!)
  )).sort();

  const examsByDateClass = new Map<string, Map<number, ScheduledExam[]>>();
  
  exactDates.forEach(date => {
  
    const classMap = new Map<number, ScheduledExam[]>();
    [1, 2, 3, 4].forEach(lvl => classMap.set(lvl, []));
    examsByDateClass.set(date, classMap);
  });

  scheduledExams.forEach((exam: ScheduledExam) => {
  
    if (!exam.startDateTime) return;
    const dt = exam.startDateTime as string;
    const date = dt.split('T')[0]!;
    const lvl = getClassLevelFromCourseCode(exam.courseCode || '');
    const map = examsByDateClass.get(date);
    if (map) {
      map.get(lvl)?.push(exam);
    }
  });

  const themeGradient =
    examType === 'Midterm' ? 'from-mtu-turquoise-400 via-mtu-navy-500 to-mtu-orange-500' :
    examType === 'Final' ? 'from-mtu-navy-400 via-mtu-navy-700 to-mtu-turquoise-500' :
    'from-mtu-gold-400 via-mtu-navy-600 to-mtu-orange-400';
  const currentDate = getNow().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute:'2-digit' });

  return (
    <div className="hidden print:flex fixed inset-0 z-[9999] bg-white text-mtu-navy-900 font-sans print:m-0 print:p-8 overflow-visible" style={{ '@page': { size: 'A4 landscape', margin: '0' } } as any}>
      <div className="w-full mx-auto max-w-[280mm] flex flex-col">
        
        {}
        <div className="flex justify-between items-center border-b-[3px] border-mtu-navy-900 pb-3 mb-3 shrink-0">
          <div className="flex items-center gap-4">
            <img src="/mtu-logo.png" alt="MTU Logo" className="h-16 w-auto object-contain" />
            <div className="flex flex-col">
              <h1 className="text-xl font-bold tracking-wide text-mtu-navy-900 leading-tight">{t('exam.printUniversity')}</h1>
              <span className="text-sm font-semibold text-mtu-turquoise-600">{t('exam.printSystem')}</span>
            </div>
          </div>
          <div className="flex flex-col items-end text-right">
            <span className="text-sm font-bold text-mtu-navy-900">{currentDate}</span>
            <span className="text-xs font-semibold text-gray-500 mt-0.5 max-w-[200px] leading-tight">{t('exam.printDraftNotice')}</span>
          </div>
        </div>

        {}
        <div className="relative overflow-hidden bg-mtu-navy-50 rounded-xl border border-mtu-navy-100 p-3 text-center shadow-sm shrink-0 mb-4" style={{ breakInside: 'avoid' }}>
          <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${themeGradient}`} />
          {facultyName && (
            <h2 className="text-md font-semibold tracking-wide text-mtu-navy-700 uppercase mb-1">
              {facultyName}
            </h2>
          )}
          <h2 className="text-lg font-bold tracking-widest text-mtu-navy-900 uppercase">
            {departmentName || t('exam.printNoDepartment')}
          </h2>
          <h3 className="text-sm font-bold text-mtu-navy-600 mt-1 uppercase tracking-wider">
            {semesterName} - {examLabels[examType]}
          </h3>
        </div>

        {}
        <div className="rounded-xl border border-gray-200 shadow-sm w-full relative overflow-hidden">
          <div className={`h-1 w-full bg-gradient-to-r ${themeGradient}`} />
          <table className="w-full text-center border-collapse text-[11px] leading-snug table-fixed">
            <thead className="bg-[#1a2b4c] text-white">
              <tr>
                <th className="py-2.5 w-16 uppercase tracking-widest border-r border-[#2d426d] font-bold text-[10px] text-mtu-gold-400">{t('exam.printDayHeader')}</th>
                <th className="py-2.5 uppercase tracking-widest border-r border-[#2d426d] font-semibold">{t('exam.printClass1')}</th>
                <th className="py-2.5 uppercase tracking-widest border-r border-[#2d426d] font-semibold">{t('exam.printClass2')}</th>
                <th className="py-2.5 uppercase tracking-widest border-r border-[#2d426d] font-semibold">{t('exam.printClass3')}</th>
                <th className="py-2.5 uppercase tracking-widest font-semibold">{t('exam.printClass4')}</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {exactDates.map((dateStr, idx) => {
  
                if (!dateStr) return null;
                const dateObj = new Date(dateStr);
                const dayName = dayNames[dateObj.getDay()];
                const formattedDate = dateObj.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' });
                const map = examsByDateClass.get(dateStr)!;

                let maxRows = 1;
                [1, 2, 3, 4].forEach(lvl => {
  
                  const count = map.get(lvl)?.length || 0;
                  if (count > maxRows) maxRows = count;
                });

                if (maxRows === 0) return null;

                const dayRowClass = idx % 2 === 0 ? "bg-white" : "bg-slate-50/60";

                const rows = [];
                for (let r = 0; r < maxRows; r++) {
                  rows.push(
                    <tr key={`${dateStr}-${r}`} className={dayRowClass + " border-b border-gray-100"} style={{ breakInside: 'avoid-page' }}>
                      {r === 0 && (
                        <td
                          rowSpan={maxRows}
                          className="border-r border-gray-200 bg-mtu-navy-50/50 text-mtu-navy-900 font-bold tracking-[0.2em] relative"
                        >
                          <div className="flex flex-col items-center justify-center p-2 h-full min-h-[60px]">
                            <span className="text-mtu-orange-600 mb-2 truncate text-[11px] font-extrabold">{formattedDate}</span>
                            <span style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', letterSpacing: '0.15em' }}>
                              {dayName}
                            </span>
                          </div>
                        </td>
                      )}

                      {[1, 2, 3, 4].map(level => {
  
                        const examsForLevel = map.get(level) || [];
                        const exam = examsForLevel[r];

                        if (exam && exam.startDateTime && exam.endDateTime) {
                          const startDt = new Date(exam.startDateTime);
                          const endDt = new Date(exam.endDateTime);
                          const startTimeStr = startDt.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
                          const endTimeStr = endDt.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
                          const diffMins = Math.round((endDt.getTime() - startDt.getTime()) / 60000);

                          return (
                            <td key={`${level}-filled`} className="border-r border-gray-100 px-1 py-1.5 align-middle overflow-hidden">
                              <div className="flex flex-col gap-1 my-0.5 justify-center items-center w-full max-w-full">
                                <div className="flex flex-col items-center justify-center mb-0.5" title="Sınav Süresi">
                                  <span className="text-[10px] font-bold text-mtu-turquoise-700 bg-mtu-turquoise-50 px-1.5 py-[1px] border border-mtu-turquoise-200 rounded shrink-0">{startTimeStr} - {endTimeStr}</span>
                                  <span className="text-[8px] font-bold text-mtu-navy-500 mt-0.5 bg-mtu-navy-50 px-1 rounded-sm">{diffMins} {t('exam.printDurationMinShort')}</span>
                                </div>
                                <span className="font-bold text-mtu-navy-900 w-full" style={{ wordBreak: 'break-word', overflowWrap: 'break-word', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{exam.courseCode} {exam.courseName}</span>
                                <div className="flex items-center justify-center gap-1.5 mt-0.5 w-full flex-wrap">
                                  <span className="text-[10px] font-bold text-mtu-orange-500 bg-mtu-orange-50 px-1.5 py-[1px] rounded uppercase shrink-0">{exam.classroomName}</span>
                                  <span className="text-[10px] font-medium text-gray-600 truncate max-w-full inline-block" title={exam.teacherName}>{exam.teacherName}</span>
                                </div>
                              </div>
                            </td>
                          );
                        } else {
                          return (
                            <td key={`${level}-empty`} className="border-r border-gray-100 p-1.5 align-middle">
                              <div className="min-h-[20px] w-full" />
                            </td>
                          );
                        }
                      })}
                    </tr>
                  );
                }
                return rows;
              })}
            </tbody>
          </table>
        </div>
        
        {}
        <div className="mt-auto flex justify-between items-center text-[10px] font-medium text-gray-400 border-t border-gray-200 pt-3 shrink-0" style={{ breakInside: 'avoid' }}>
          <span>{t('exam.printFooterSystem')}</span>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-mtu-navy-900"></span> MTÜ
            <span className="w-2 h-2 rounded-full bg-mtu-turquoise-400 ml-2"></span> {t('exam.printFooterAcademic')}
          </div>
        </div>
      </div>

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

