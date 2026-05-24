using UniversiteYoklamaAPI.Models;
using UniversiteYoklamaAPI.Models.Enums;

namespace UniversiteYoklamaAPI.Services.Validators
{
    public interface ISemesterValidator
    {
        SemesterValidationResult Validate(Semester semester);
    }

    public class SemesterValidationResult
    {
        public bool IsValid => Errors.Count == 0;
        public List<string> Errors { get; set; } = new();

        public static SemesterValidationResult Success() => new();
        public static SemesterValidationResult Fail(params string[] errors)
            => new() { Errors = errors.ToList() };
    }

    public class SemesterValidator : ISemesterValidator
    {
        public SemesterValidationResult Validate(Semester s)
        {
            var errors = new List<string>();

            // 1. Temel tarih sırası
            if (s.EndDate <= s.StartDate)
                errors.Add("semester.validation.endBeforeStart");

            // 2. Süre üst sınırı (M2 fix: 100-yıl semester DoS önleme)
            var span = (s.EndDate - s.StartDate).TotalDays;
            if (span < 28 || span > 366)
                errors.Add("semester.validation.durationCap");

            // 3. Sınav tarih sıralama (H6): Vize < Final < Bütünleme
            if (s.MidtermEndDate.HasValue && s.FinalStartDate.HasValue
                && s.MidtermEndDate.Value > s.FinalStartDate.Value)
                errors.Add("semester.validation.midtermAfterFinal");

            if (s.FinalEndDate.HasValue && s.MakeupStartDate.HasValue
                && s.FinalEndDate.Value > s.MakeupStartDate.Value)
                errors.Add("semester.validation.finalAfterMakeup");

            // 4. Sınav tarihleri kendi içinde tutarlı (start < end) ve dönem aralığında
            ValidateExamRange("midterm", s.MidtermStartDate, s.MidtermEndDate, s.StartDate, s.EndDate, errors);
            ValidateExamRange("final", s.FinalStartDate, s.FinalEndDate, s.StartDate, s.EndDate, errors);
            ValidateExamRange("makeup", s.MakeupStartDate, s.MakeupEndDate, s.StartDate, s.EndDate, errors);

            // 5. SemesterBreak dönem aralığında
            if (s.SemesterBreakStart.HasValue && s.SemesterBreakEnd.HasValue)
            {
                if (s.SemesterBreakStart.Value >= s.SemesterBreakEnd.Value)
                    errors.Add("semester.validation.breakEndBeforeStart");
                else if (s.SemesterBreakStart.Value < s.StartDate || s.SemesterBreakEnd.Value > s.EndDate)
                    errors.Add("semester.validation.breakOutsideRange");
            }
            else if (s.SemesterBreakStart.HasValue != s.SemesterBreakEnd.HasValue)
            {
                errors.Add("semester.validation.breakRangeIncomplete");
            }

            // 6. TeachingWeeks aralığı
            if (s.TeachingWeeks < 5 || s.TeachingWeeks > 20)
                errors.Add("semester.validation.teachingWeeksOutOfRange");

            // 7. Devam eşiği aralığı
            if (s.AttendanceThresholdTheory < 50m || s.AttendanceThresholdTheory > 100m)
                errors.Add("semester.validation.thresholdTheoryOutOfRange");
            if (s.AttendanceThresholdPractice < 50m || s.AttendanceThresholdPractice > 100m)
                errors.Add("semester.validation.thresholdPracticeOutOfRange");

            // 8. Term-AcademicYear tutarlılığı (Fall: Aug-Nov start; Spring: Jan-Apr start)
            if (!IsTermConsistentWithStartMonth(s.Term, s.StartDate.Month))
                errors.Add("semester.validation.termDateMismatch");

            return errors.Count == 0
                ? SemesterValidationResult.Success()
                : new SemesterValidationResult { Errors = errors };
        }

        private static void ValidateExamRange(string examKey, DateTime? start, DateTime? end,
            DateTime semesterStart, DateTime semesterEnd, List<string> errors)
        {
            // Her ikisi de null → atla (opsiyonel)
            if (!start.HasValue && !end.HasValue) return;

            // Sadece biri girilmiş → eksik
            if (start.HasValue != end.HasValue)
            {
                errors.Add($"semester.validation.{examKey}RangeIncomplete");
                return;
            }

            if (end!.Value <= start!.Value)
                errors.Add($"semester.validation.{examKey}EndBeforeStart");

            // Inclusive boundary (SEM-MED-03 fix): exam can be on first/last day of semester
            if (start.Value < semesterStart || end.Value > semesterEnd)
                errors.Add($"semester.validation.{examKey}OutsideSemester");
        }

        private static bool IsTermConsistentWithStartMonth(Term term, int month)
        {
            return term switch
            {
                Term.Fall => month >= 8 && month <= 11,
                Term.Spring => month >= 1 && month <= 4,
                _ => true
            };
        }
    }
}
