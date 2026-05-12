# KVKK / GDPR Compliance Audit — Q3 2026

> **Madde:** I-BL-6  
> **Sprint:** Q3 Sprint 2  
> **Yasal çerçeve:** KVKK (6698 sayılı Kanun) + GDPR (AB 2016/679)

---

## Veri Envanteri

| Veri Kategorisi | Depolama | Saklama Süresi | Yasal Dayanak |
|-----------------|----------|----------------|---------------|
| Kimlik (ad, soyad, e-posta) | Users tablosu | Öğrencilik süresince + 5 yıl | KVKK Madde 5/2(c) |
| Yoklama kayıtları | AttendanceLogs | 5 yıl | Eğitim kurumu yükümlülüğü |
| Cihaz parmak izi (hash) | StudentDevices | Aktif cihaz + 1 yıl | Meşru menfaat (güvenlik) |
| IP adresi / UA | AuditLogs | 3 ay aktif + 6 ay arşiv | Güvenlik/teknik | 
| Lokasyon verisi | — (koordinat saklanmıyor, sadece kontrol) | — | Anlık, kalıcı değil |
| Biyometrik (WebAuthn credential) | WebAuthnCredentials | Cihaz aktif iken | Açık rıza |

---

## Haklar Matrisi

### Madde 11 (KVKK) / Madde 15-22 (GDPR)

| Hak | Uygulama | Endpoint |
|-----|----------|---------|
| Bilgi talep hakkı | Admin panel öğrenci export | `GET /api/users/{id}` |
| Düzeltme hakkı | Admin kullanıcı güncelle | `PUT /api/users/{id}` |
| Silme hakkı | Soft-delete + PII anonimleştirme | `DELETE /api/users/{id}` |
| İşleme itiraz hakkı | Talep formu → IT | Manuel süreç |
| Veri taşınabilirliği | Export (henüz yok) | Q4 backlog |

### Silme (Right to Erasure) Uygulaması

`DELETE /api/users/{id}` çağrıldığında:
1. `Users.IsActive = false` (soft delete)
2. `AuditLogs` + `AuditLogArchives`: `IpAddress`, `UserAgent`, `DeviceHash` → NULL, `IsAnonymized = true`
3. `StudentDevices.IsActive = false`, `DeactivatedAt = now`

Yoklama kayıtları KVKK/eğitim mevzuatı gereği saklanır (PII olmayan kayıt).

---

## Teknik Kontroller

| Kontrol | Durum | Notlar |
|---------|-------|--------|
| Veri şifreleme (rest) | ⚠️ Partial | SQL Server TDE — plan Q4 |
| Veri şifreleme (transit) | ✅ | TLS 1.3 + cert pin |
| PII redaction in logs | ✅ | PiiRedactionEnricher (T+0) |
| Audit log retention policy | ✅ | 3+6 ay (T+2) |
| IsAnonymized flag | ✅ | Migration 20260511200000 |
| Device fingerprint: sadece hash | ✅ | SHA-256 one-way |
| Lokasyon: saklanmıyor | ✅ | Koordinat DB'ye yazılmıyor |
| Cookie: kullanılmıyor | ✅ | JWT Bearer + DPoP |

---

## Açık Maddeler

| # | Bulgu | Öncelik | Hedef |
|---|-------|---------|-------|
| 1 | Veri taşınabilirliği export endpoint yok | P2 | Q4 Sprint 3 |
| 2 | SQL Server TDE aktif değil | P2 | Q4 Sprint 2 |
| 3 | KVKK Aydınlatma Metni web'de güncel değil | P1 | Q3 Sprint 2 |
| 4 | Açık rıza formu WebAuthn kayıt için eksik | P1 | Q3 Sprint 2 |

---

## Audit Trail

Bu belge I-BL-6 kapsamında oluşturulmuş ilk versiyon. Sonraki review: Q1 2027.
