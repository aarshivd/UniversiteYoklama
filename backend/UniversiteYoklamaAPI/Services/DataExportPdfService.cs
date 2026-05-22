using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Services
{
    public class DataExportPdfService
    {
        private const string Navy = "#1B2A4A";
        private const string Turquoise = "#1CA9B5";
        private const string LightGray = "#F4F6F8";

        public byte[] Generate(PersonalDataExportDto data)
        {
            var document = Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4);
                    page.Margin(36);
                    page.DefaultTextStyle(x => x.FontSize(10).FontColor(Colors.Black));

                    page.Header().Element(c => ComposeHeader(c, data));
                    page.Content().Element(c => ComposeContent(c, data));
                    page.Footer().Element(ComposeFooter);
                });
            });

            return document.GeneratePdf();
        }

        private void ComposeHeader(IContainer container, PersonalDataExportDto data)
        {
            container.Column(col =>
            {
                col.Item().Text("Kişisel Veri Raporu")
                    .FontSize(18).Bold().FontColor(Navy);
                col.Item().Text($"{data.Profile.FirstName} {data.Profile.LastName}")
                    .FontSize(12).FontColor(Turquoise);
                col.Item().Text("Malatya Turgut Özal Üniversitesi — Yoklama Sistemi")
                    .FontSize(8).FontColor(Colors.Grey.Darken1);
                col.Item().Text($"Rapor tarihi: {data.ExportDate:dd.MM.yyyy HH:mm} UTC")
                    .FontSize(8).FontColor(Colors.Grey.Darken1);
                col.Item().PaddingTop(6).LineHorizontal(1).LineColor(Turquoise);
            });
        }

        private void ComposeContent(IContainer container, PersonalDataExportDto data)
        {
            container.PaddingVertical(10).Column(col =>
            {
                col.Spacing(14);

                col.Item().Element(c => SectionTitle(c, "1. Profil Bilgileri"));
                col.Item().Element(c => ComposeProfile(c, data.Profile));

                col.Item().Element(c => SectionTitle(c,
                    $"2. Yoklama Kayıtları ({data.AttendanceRecords.Count})"));
                col.Item().Element(c => ComposeAttendance(c, data.AttendanceRecords));

                col.Item().Element(c => SectionTitle(c,
                    $"3. Kayıtlı Cihazlar ({data.Devices.Count})"));
                col.Item().Element(c => ComposeDevices(c, data.Devices));

                col.Item().Element(c => SectionTitle(c,
                    $"4. Mazeret Talepleri ({data.Excuses.Count})"));
                col.Item().Element(c => ComposeExcuses(c, data.Excuses));
            });
        }

        private void SectionTitle(IContainer container, string title)
        {
            container.PaddingBottom(4).Text(title)
                .FontSize(12).Bold().FontColor(Navy);
        }

        private void ComposeProfile(IContainer container, PersonalDataProfileDto p)
        {
            container.Table(table =>
            {
                table.ColumnsDefinition(c => { c.ConstantColumn(160); c.RelativeColumn(); });
                void Row(string k, string v)
                {
                    table.Cell().Background(LightGray).Padding(4).Text(k).SemiBold();
                    table.Cell().Padding(4).Text(v);
                }
                Row("Ad Soyad", $"{p.FirstName} {p.LastName}");
                Row("E-posta", p.Email);
                Row("Öğrenci No", p.StudentNumber ?? "-");
                Row("Kullanıcı Tipi", p.UserType);
                Row("E-posta Doğrulandı", p.IsEmailVerified ? "Evet" : "Hayır");
                Row("Kayıt Tarihi", p.CreatedDate.ToString("dd.MM.yyyy"));
            });
        }

        private void ComposeAttendance(IContainer container, List<PersonalDataAttendanceDto> records)
        {
            if (records.Count == 0)
            {
                container.Text("Kayıt bulunamadı.").Italic().FontColor(Colors.Grey.Darken1);
                return;
            }

            container.Table(table =>
            {
                table.ColumnsDefinition(c =>
                {
                    c.ConstantColumn(70);
                    c.RelativeColumn();
                    c.ConstantColumn(70);
                    c.ConstantColumn(70);
                });
                table.Header(header =>
                {
                    void H(string t) => header.Cell().Background(Navy).Padding(4)
                        .Text(t).FontColor(Colors.White).SemiBold().FontSize(9);
                    H("Oturum"); H("Tarih"); H("Durum"); H("Mazeret");
                });
                foreach (var r in records)
                {
                    table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2)
                        .Padding(4).Text($"#{r.SessionId}").FontSize(9);
                    table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2)
                        .Padding(4).Text(r.Timestamp?.ToString("dd.MM.yyyy HH:mm") ?? "-").FontSize(9);
                    table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2)
                        .Padding(4).Text(r.IsPresent ? "Katıldı" : "Katılmadı").FontSize(9);
                    table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2)
                        .Padding(4).Text(r.IsExcused ? "Mazeretli" : "-").FontSize(9);
                }
            });
        }

        private void ComposeDevices(IContainer container, List<PersonalDataDeviceDto> devices)
        {
            if (devices.Count == 0)
            {
                container.Text("Kayıt bulunamadı.").Italic().FontColor(Colors.Grey.Darken1);
                return;
            }

            container.Table(table =>
            {
                table.ColumnsDefinition(c =>
                {
                    c.RelativeColumn();
                    c.ConstantColumn(70);
                    c.ConstantColumn(110);
                });
                table.Header(header =>
                {
                    void H(string t) => header.Cell().Background(Navy).Padding(4)
                        .Text(t).FontColor(Colors.White).SemiBold().FontSize(9);
                    H("Cihaz Adı"); H("Durum"); H("Kayıt Tarihi");
                });
                foreach (var d in devices)
                {
                    table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2)
                        .Padding(4).Text(d.DeviceName).FontSize(9);
                    table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2)
                        .Padding(4).Text(d.IsActive ? "Aktif" : "Pasif").FontSize(9);
                    table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2)
                        .Padding(4).Text(d.RegisteredAt.ToString("dd.MM.yyyy")).FontSize(9);
                }
            });
        }

        private void ComposeExcuses(IContainer container, List<PersonalDataExcuseDto> excuses)
        {
            if (excuses.Count == 0)
            {
                container.Text("Kayıt bulunamadı.").Italic().FontColor(Colors.Grey.Darken1);
                return;
            }

            container.Table(table =>
            {
                table.ColumnsDefinition(c =>
                {
                    c.RelativeColumn();
                    c.ConstantColumn(90);
                    c.ConstantColumn(110);
                });
                table.Header(header =>
                {
                    void H(string t) => header.Cell().Background(Navy).Padding(4)
                        .Text(t).FontColor(Colors.White).SemiBold().FontSize(9);
                    H("Sebep"); H("Durum"); H("Gönderim Tarihi");
                });
                foreach (var e in excuses)
                {
                    table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2)
                        .Padding(4).Text(e.Reason).FontSize(9);
                    table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2)
                        .Padding(4).Text(e.Status).FontSize(9);
                    table.Cell().BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2)
                        .Padding(4).Text(e.SubmittedAt.ToString("dd.MM.yyyy")).FontSize(9);
                }
            });
        }

        private void ComposeFooter(IContainer container)
        {
            container.Column(col =>
            {
                col.Item().PaddingTop(6).LineHorizontal(0.5f).LineColor(Colors.Grey.Lighten1);
                col.Item().Text(text =>
                {
                    text.DefaultTextStyle(x => x.FontSize(7).FontColor(Colors.Grey.Darken1));
                    text.Span("Bu belge KVKK m.11 kapsamında veri sahibinin erişim hakkı uyarınca düzenlenmiştir. ");
                    text.Span("Sayfa ");
                    text.CurrentPageNumber();
                    text.Span(" / ");
                    text.TotalPages();
                });
            });
        }
    }
}
