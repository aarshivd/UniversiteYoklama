using OfficeOpenXml;
using OfficeOpenXml.Style;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services.Reports
{
    public class ReportExportService : IReportExportService
    {
        private const string Navy = "#1B2A4A";
        private const string Turquoise = "#1CA9B5";
        private const string Gold = "#B99C71";
        private const string LightGray = "#F4F6F8";
        private const string Orange = "#EF7F1A";
        private const string Danger = "#DC2626";
        private const string Success = "#16A34A";

        public byte[] GenerateSessionAttendancePdf(SessionAttendanceReportDto report)
        {
            return Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4);
                    page.Margin(36);
                    page.DefaultTextStyle(x => x.FontSize(10).FontColor(Colors.Black));

                    page.Header().Element(c => ComposeHeader(c,
                        "Oturum Yoklama Raporu",
                        $"{report.CourseCode} â€” {report.CourseName}",
                        $"{report.SessionDate:dd.MM.yyyy} {report.StartTime}-{report.EndTime} Â· {report.ClassroomName}"));

                    page.Content().PaddingVertical(12).Column(col =>
                    {
                        col.Spacing(10);

                        col.Item().Element(c => KpiRow(c, new[] {
                            ("KayÄ±tlÄ±", report.EnrolledStudentsCount.ToString(), Navy),
                            ("KatÄ±lan", report.AttendedStudentsCount.ToString(), Success),
                            ("KatÄ±lmayan", report.AbsentStudentsCount.ToString(), Danger),
                            ("Mazeretli", report.ExcusedStudentsCount.ToString(), Gold),
                            ("SÄ±nÄ±f DÄ±ÅŸÄ±", report.OutOfClassStudentsCount.ToString(), Orange),
                            ($"% Oran", $"%{report.AttendanceRate:F1}", Turquoise),
                        }));

                        col.Item().PaddingTop(8).Text("Ã–ÄŸrenci Listesi").FontSize(12).Bold().FontColor(Navy);

                        col.Item().Table(table =>
                        {
                            table.ColumnsDefinition(columns =>
                            {
                                columns.ConstantColumn(80);
                                columns.RelativeColumn(3);
                                columns.RelativeColumn(2);
                                columns.RelativeColumn(2);
                                columns.RelativeColumn(2);
                            });
                            table.Header(h =>
                            {
                                h.Cell().Element(HeaderCell).Text("No");
                                h.Cell().Element(HeaderCell).Text("Ad Soyad");
                                h.Cell().Element(HeaderCell).Text("Durum");
                                h.Cell().Element(HeaderCell).Text("Saat");
                                h.Cell().Element(HeaderCell).Text("Mesafe (m)");
                            });
                            foreach (var s in report.StudentAttendances)
                            {
                                table.Cell().Element(DataCell).Text(s.StudentNumber);
                                table.Cell().Element(DataCell).Text(s.StudentName);
                                table.Cell().Element(DataCell).Text(s.AttendanceStatus);
                                table.Cell().Element(DataCell).Text(s.AttendanceTime?.ToString("HH:mm") ?? "-");
                                table.Cell().Element(DataCell).Text(s.DistanceFromClassroom?.ToString("F1") ?? "-");
                            }
                        });
                    });

                    page.Footer().Element(ComposeFooter);
                });
            }).GeneratePdf();
        }

        public byte[] GenerateStudentReportPdf(StudentAttendanceReportDto report)
        {
            return Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4);
                    page.Margin(36);
                    page.DefaultTextStyle(x => x.FontSize(10).FontColor(Colors.Black));

                    page.Header().Element(c => ComposeHeader(c,
                        "Ã–ÄŸrenci Devam Raporu",
                        $"{report.StudentName} ({report.StudentNumber})",
                        $"{report.CourseCode} â€” {report.CourseName} Â· {report.TeacherName}"));

                    page.Content().PaddingVertical(12).Column(col =>
                    {
                        col.Spacing(10);

                        col.Item().Element(c => KpiRow(c, new[] {
                            ("Toplam", report.TotalSessions.ToString(), Navy),
                            ("KatÄ±lan", report.AttendedSessions.ToString(), Success),
                            ("KaÃ§Ä±rÄ±lan", report.MissedSessions.ToString(), Danger),
                            ($"% Oran", $"%{report.AttendancePercentage:F1}", Turquoise),
                        }));

                        col.Item().Element(c => KpiRow(c, new[] {
                            ("Teorik %", $"%{report.TheoreticalAttendancePercentage:F1}", Navy),
                            ("Pratik %", $"%{report.PracticalAttendancePercentage:F1}", Navy),
                            ("Teorik Kalan", report.RemainingTheoreticalAbsences.ToString(), Gold),
                            ("Pratik Kalan", report.RemainingPracticalAbsences.ToString(), Gold),
                            ("Durum", report.Status, GetStatusColor(report.Status)),
                        }));

                        col.Item().PaddingTop(8).Text("Oturum DetaylarÄ±").FontSize(12).Bold().FontColor(Navy);

                        col.Item().Table(table =>
                        {
                            table.ColumnsDefinition(columns =>
                            {
                                columns.ConstantColumn(90);
                                columns.RelativeColumn(2);
                                columns.RelativeColumn(2);
                                columns.RelativeColumn(2);
                                columns.RelativeColumn(2);
                            });
                            table.Header(h =>
                            {
                                h.Cell().Element(HeaderCell).Text("Tarih");
                                h.Cell().Element(HeaderCell).Text("Tip");
                                h.Cell().Element(HeaderCell).Text("SÄ±nÄ±f");
                                h.Cell().Element(HeaderCell).Text("Durum");
                                h.Cell().Element(HeaderCell).Text("Saat");
                            });
                            foreach (var d in report.AttendanceDetails)
                            {
                                table.Cell().Element(DataCell).Text(d.SessionDate.ToString("dd.MM.yyyy"));
                                table.Cell().Element(DataCell).Text(d.SessionType);
                                table.Cell().Element(DataCell).Text(d.ClassroomName);
                                table.Cell().Element(DataCell).Text(d.Status);
                                table.Cell().Element(DataCell).Text(d.CheckinTime?.ToString("HH:mm") ?? "-");
                            }
                        });
                    });

                    page.Footer().Element(ComposeFooter);
                });
            }).GeneratePdf();
        }

        public byte[] GenerateExamAttendancePdf(List<ExamAttendanceReportDto> reports, string title)
        {
            return Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4.Landscape());
                    page.Margin(28);
                    page.DefaultTextStyle(x => x.FontSize(9).FontColor(Colors.Black));

                    page.Header().Element(c => ComposeHeader(c,
                        "SÄ±nav Yoklama Raporu",
                        title,
                        $"Toplam sÄ±nav: {reports.Count}"));

                    page.Content().PaddingVertical(12).Column(col =>
                    {
                        col.Item().Table(table =>
                        {
                            table.ColumnsDefinition(columns =>
                            {
                                columns.RelativeColumn(2);
                                columns.RelativeColumn(3);
                                columns.RelativeColumn(2);
                                columns.RelativeColumn(2);
                                columns.RelativeColumn(2);
                                columns.RelativeColumn(2);
                                columns.RelativeColumn(2);
                                columns.RelativeColumn(2);
                            });
                            table.Header(h =>
                            {
                                h.Cell().Element(HeaderCell).Text("Ders");
                                h.Cell().Element(HeaderCell).Text("AdÄ±");
                                h.Cell().Element(HeaderCell).Text("TÃ¼r");
                                h.Cell().Element(HeaderCell).Text("Tarih");
                                h.Cell().Element(HeaderCell).Text("SÄ±nÄ±f");
                                h.Cell().Element(HeaderCell).Text("KayÄ±tlÄ±");
                                h.Cell().Element(HeaderCell).Text("KatÄ±lan");
                                h.Cell().Element(HeaderCell).Text("% Oran");
                            });
                            foreach (var e in reports)
                            {
                                table.Cell().Element(DataCell).Text(e.CourseCode);
                                table.Cell().Element(DataCell).Text(e.CourseName);
                                table.Cell().Element(DataCell).Text(e.ExamTypeName);
                                table.Cell().Element(DataCell).Text($"{e.ExamDate} {e.TimeRange}");
                                table.Cell().Element(DataCell).Text(e.ClassroomName);
                                table.Cell().Element(DataCell).Text(e.EnrolledCount.ToString());
                                table.Cell().Element(DataCell).Text(e.AttendedCount.ToString());
                                table.Cell().Element(DataCell).Text($"%{e.AttendanceRate:F1}");
                            }
                        });
                    });

                    page.Footer().Element(ComposeFooter);
                });
            }).GeneratePdf();
        }

        public byte[] GenerateCourseSummaryPdf(CourseAttendanceReportDto report)
        {
            return Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4);
                    page.Margin(36);
                    page.DefaultTextStyle(x => x.FontSize(10).FontColor(Colors.Black));

                    page.Header().Element(c => ComposeHeader(c,
                        "Ders Devam Raporu",
                        $"{report.CourseCode} â€” {report.CourseName}",
                        $"{report.TeacherName} Â· {report.CourseType}"));

                    page.Content().PaddingVertical(12).Column(col =>
                    {
                        col.Spacing(10);

                        col.Item().Element(c => KpiRow(c, new[] {
                            ("Ã–ÄŸrenci", report.TotalStudents.ToString(), Navy),
                            ("Oturum", report.TotalSessions.ToString(), Navy),
                            ($"% Oran", $"%{report.AverageAttendanceRate:F1}", Turquoise),
                            ("Risk", report.StudentsAtRisk.ToString(), Danger),
                        }));

                        col.Item().PaddingTop(8).Text("Ã–ÄŸrenci Ã–zeti").FontSize(12).Bold().FontColor(Navy);
                        col.Item().Table(table =>
                        {
                            table.ColumnsDefinition(columns =>
                            {
                                columns.ConstantColumn(80);
                                columns.RelativeColumn(3);
                                columns.RelativeColumn(2);
                                columns.RelativeColumn(2);
                                columns.RelativeColumn(2);
                            });
                            table.Header(h =>
                            {
                                h.Cell().Element(HeaderCell).Text("No");
                                h.Cell().Element(HeaderCell).Text("Ad Soyad");
                                h.Cell().Element(HeaderCell).Text("KatÄ±lÄ±m");
                                h.Cell().Element(HeaderCell).Text("KaÃ§Ä±rma");
                                h.Cell().Element(HeaderCell).Text("% Oran");
                            });
                            foreach (var s in report.StudentSummaries)
                            {
                                table.Cell().Element(DataCell).Text(s.StudentNumber ?? "-");
                                table.Cell().Element(DataCell).Text(s.StudentName ?? "-");
                                table.Cell().Element(DataCell).Text(s.AttendedSessions.ToString());
                                table.Cell().Element(DataCell).Text((s.TotalSessions - s.AttendedSessions).ToString());
                                table.Cell().Element(DataCell).Text($"%{s.AttendancePercentage:F1}");
                            }
                        });
                    });

                    page.Footer().Element(ComposeFooter);
                });
            }).GeneratePdf();
        }

        public byte[] GenerateSessionAttendanceExcel(SessionAttendanceReportDto report)
        {
            using var package = new ExcelPackage();
            var ws = package.Workbook.Worksheets.Add("Oturum Raporu");

            ws.Cells[1, 1].Value = $"{report.CourseCode} â€” {report.CourseName}";
            ws.Cells[1, 1, 1, 6].Merge = true;
            ws.Cells[1, 1].Style.Font.Bold = true;
            ws.Cells[1, 1].Style.Font.Size = 14;

            ws.Cells[2, 1].Value = $"{report.SessionDate:dd.MM.yyyy} {report.StartTime}-{report.EndTime}";
            ws.Cells[3, 1].Value = $"SÄ±nÄ±f: {report.ClassroomName} Â· Ã–ÄŸretmen: {report.TeacherName}";

            string[] headers = { "No", "Ad Soyad", "Durum", "KatÄ±lÄ±m Saati", "Mesafe (m)", "Mazeret" };
            for (int i = 0; i < headers.Length; i++)
            {
                ws.Cells[5, i + 1].Value = headers[i];
                StyleHeaderCell(ws.Cells[5, i + 1]);
            }

            int row = 6;
            foreach (var s in report.StudentAttendances)
            {
                ws.Cells[row, 1].Value = s.StudentNumber;
                ws.Cells[row, 2].Value = s.StudentName;
                ws.Cells[row, 3].Value = s.AttendanceStatus;
                ws.Cells[row, 4].Value = s.AttendanceTime?.ToString("HH:mm");
                ws.Cells[row, 5].Value = s.DistanceFromClassroom;
                ws.Cells[row, 6].Value = s.ExcuseReason ?? "";
                row++;
            }

            ws.Cells.AutoFitColumns();
            return package.GetAsByteArray();
        }

        public byte[] GenerateStudentReportExcel(StudentAttendanceReportDto report)
        {
            using var package = new ExcelPackage();
            var ws = package.Workbook.Worksheets.Add("Ã–ÄŸrenci Raporu");

            ws.Cells[1, 1].Value = $"{report.StudentName} ({report.StudentNumber})";
            ws.Cells[1, 1, 1, 5].Merge = true;
            ws.Cells[1, 1].Style.Font.Bold = true;
            ws.Cells[1, 1].Style.Font.Size = 14;

            ws.Cells[2, 1].Value = $"{report.CourseCode} â€” {report.CourseName} Â· {report.TeacherName}";
            ws.Cells[3, 1].Value = $"Genel KatÄ±lÄ±m: %{report.AttendancePercentage:F1} Â· Durum: {report.Status}";

            string[] headers = { "Tarih", "Tip", "SÄ±nÄ±f", "Durum", "Saat" };
            for (int i = 0; i < headers.Length; i++)
            {
                ws.Cells[5, i + 1].Value = headers[i];
                StyleHeaderCell(ws.Cells[5, i + 1]);
            }

            int row = 6;
            foreach (var d in report.AttendanceDetails)
            {
                ws.Cells[row, 1].Value = d.SessionDate.ToString("dd.MM.yyyy");
                ws.Cells[row, 2].Value = d.SessionType;
                ws.Cells[row, 3].Value = d.ClassroomName;
                ws.Cells[row, 4].Value = d.Status;
                ws.Cells[row, 5].Value = d.CheckinTime?.ToString("HH:mm");
                row++;
            }

            ws.Cells.AutoFitColumns();
            return package.GetAsByteArray();
        }

        public byte[] GenerateExamAttendanceExcel(List<ExamAttendanceReportDto> reports, string title)
        {
            using var package = new ExcelPackage();
            var ws = package.Workbook.Worksheets.Add("SÄ±nav Raporu");

            ws.Cells[1, 1].Value = title;
            ws.Cells[1, 1, 1, 8].Merge = true;
            ws.Cells[1, 1].Style.Font.Bold = true;
            ws.Cells[1, 1].Style.Font.Size = 14;

            string[] headers = { "Ders Kodu", "Ders AdÄ±", "SÄ±nav TÃ¼rÃ¼", "Tarih", "SÄ±nÄ±f", "KayÄ±tlÄ±", "KatÄ±lan", "% Oran" };
            for (int i = 0; i < headers.Length; i++)
            {
                ws.Cells[3, i + 1].Value = headers[i];
                StyleHeaderCell(ws.Cells[3, i + 1]);
            }

            int row = 4;
            foreach (var e in reports)
            {
                ws.Cells[row, 1].Value = e.CourseCode;
                ws.Cells[row, 2].Value = e.CourseName;
                ws.Cells[row, 3].Value = e.ExamTypeName;
                ws.Cells[row, 4].Value = $"{e.ExamDate} {e.TimeRange}";
                ws.Cells[row, 5].Value = e.ClassroomName;
                ws.Cells[row, 6].Value = e.EnrolledCount;
                ws.Cells[row, 7].Value = e.AttendedCount;
                ws.Cells[row, 8].Value = e.AttendanceRate / 100.0;
                ws.Cells[row, 8].Style.Numberformat.Format = "0.0%";
                row++;
            }

            ws.Cells.AutoFitColumns();
            return package.GetAsByteArray();
        }

        public byte[] GenerateCourseSummaryExcel(CourseAttendanceReportDto report)
        {
            using var package = new ExcelPackage();
            var ws = package.Workbook.Worksheets.Add("Ders Raporu");

            ws.Cells[1, 1].Value = $"{report.CourseCode} â€” {report.CourseName}";
            ws.Cells[1, 1, 1, 5].Merge = true;
            ws.Cells[1, 1].Style.Font.Bold = true;
            ws.Cells[1, 1].Style.Font.Size = 14;

            ws.Cells[2, 1].Value = $"{report.TeacherName} Â· {report.CourseType}";
            ws.Cells[3, 1].Value = $"Ã–ÄŸrenci: {report.TotalStudents} Â· Oturum: {report.TotalSessions} Â· Genel Oran: %{report.AverageAttendanceRate:F1}";

            string[] headers = { "No", "Ad Soyad", "KatÄ±lÄ±m", "KaÃ§Ä±rma", "% Oran" };
            for (int i = 0; i < headers.Length; i++)
            {
                ws.Cells[5, i + 1].Value = headers[i];
                StyleHeaderCell(ws.Cells[5, i + 1]);
            }

            int row = 6;
            foreach (var s in report.StudentSummaries)
            {
                ws.Cells[row, 1].Value = s.StudentNumber ?? "-";
                ws.Cells[row, 2].Value = s.StudentName ?? "-";
                ws.Cells[row, 3].Value = s.AttendedSessions;
                ws.Cells[row, 4].Value = s.TotalSessions - s.AttendedSessions;
                ws.Cells[row, 5].Value = s.AttendancePercentage / 100.0;
                ws.Cells[row, 5].Style.Numberformat.Format = "0.0%";
                row++;
            }

            ws.Cells.AutoFitColumns();
            return package.GetAsByteArray();
        }

        // â”€â”€â”€ PDF helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        private void ComposeHeader(IContainer container, string title, string subtitle, string meta)
        {
            container.Column(col =>
            {
                col.Item().Text(title).FontSize(18).Bold().FontColor(Navy);
                col.Item().Text(subtitle).FontSize(12).FontColor(Turquoise);
                col.Item().Text(meta).FontSize(8).FontColor(Colors.Grey.Darken1);
                col.Item().Text("Malatya Turgut Ã–zal Ãœniversitesi â€” Yoklama Sistemi")
                    .FontSize(8).FontColor(Colors.Grey.Darken2);
                col.Item().Text($"Rapor tarihi: {UniversiteYoklamaAPI.Helpers.TimeHelper.Now:dd.MM.yyyy HH:mm} UTC")
                    .FontSize(8).FontColor(Colors.Grey.Darken1);
                col.Item().PaddingTop(6).LineHorizontal(1).LineColor(Turquoise);
            });
        }

        private void ComposeFooter(IContainer container)
        {
            container.Row(row =>
            {
                row.RelativeItem().Text("MTÃœ Yoklama Sistemi").FontSize(8).FontColor(Colors.Grey.Darken1);
                row.ConstantItem(100).AlignRight().Text(x =>
                {
                    x.Span("Sayfa ").FontSize(8).FontColor(Colors.Grey.Darken1);
                    x.CurrentPageNumber().FontSize(8).FontColor(Colors.Grey.Darken1);
                    x.Span(" / ").FontSize(8).FontColor(Colors.Grey.Darken1);
                    x.TotalPages().FontSize(8).FontColor(Colors.Grey.Darken1);
                });
            });
        }

        private void KpiRow(IContainer container, (string label, string value, string color)[] kpis)
        {
            container.Row(row =>
            {
                foreach (var (label, value, color) in kpis)
                {
                    row.RelativeItem().PaddingHorizontal(4).Background(LightGray).Padding(10).Column(col =>
                    {
                        col.Item().Text(value).FontSize(14).Bold().FontColor(color);
                        col.Item().Text(label).FontSize(8).FontColor(Colors.Grey.Darken2);
                    });
                }
            });
        }

        private IContainer HeaderCell(IContainer container) =>
            container.Background(Navy).Padding(4).DefaultTextStyle(x => x.FontColor(Colors.White).Bold().FontSize(9));

        private IContainer DataCell(IContainer container) =>
            container.BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(4).DefaultTextStyle(x => x.FontSize(9));

        private string GetStatusColor(string status) => status switch
        {
            "Risk" or "Kalan Hak Yok" or "DevamsÄ±z" => Danger,
            "UyarÄ±" or "Dikkat" => Gold,
            "GÃ¼vende" or "BaÅŸarÄ±lÄ±" => Success,
            _ => Navy,
        };

        // â”€â”€â”€ Excel helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        private void StyleHeaderCell(ExcelRange cell)
        {
            cell.Style.Font.Bold = true;
            cell.Style.Font.Color.SetColor(System.Drawing.Color.White);
            cell.Style.Fill.PatternType = ExcelFillStyle.Solid;
            cell.Style.Fill.BackgroundColor.SetColor(System.Drawing.ColorTranslator.FromHtml(Navy));
            cell.Style.HorizontalAlignment = ExcelHorizontalAlignment.Center;
        }
    }
}
