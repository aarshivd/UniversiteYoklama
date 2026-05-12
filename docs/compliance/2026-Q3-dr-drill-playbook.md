# Disaster Recovery Drill Playbook — Q3 2026

> **Madde:** I-BL-3  
> **Sprint:** Q3 Sprint 3  
> **Hedef:** RPO ≤ 1 saat, RTO ≤ 4 saat

---

## Amaç

DB full-restore + secrets rotation simülasyonu. Üretim ortamına dokunmadan test ortamında DR yetkinliğini doğrulamak.

---

## Senaryo: DB Corruption + Secret Leak

**Trigger:** SQL Server MDF corruption + JWT secret exposure (varsayımsal).

---

## Drill Adımları

### Faz 1: Tespit & İzolasyon (0–15 dk)

1. [ ] Olay bildir: `security@ozal.edu.tr` + on-call channel
2. [ ] Backend servisini durdur: `systemctl stop UniversiteYoklamaAPI` (veya Azure App Service stop)
3. [ ] DB'yi read-only moda al:
   ```sql
   ALTER DATABASE UniversiteYoklama SET READ_ONLY WITH ROLLBACK IMMEDIATE;
   ```
4. [ ] Etkilenen secret'ı revoke et (JWT SecretKey, DPoP nonce anahtarı)

### Faz 2: Backup Restore (15–90 dk)

5. [ ] Son tam backup'ı bul (Azure Backup veya local MSSQL backup):
   ```bash
   # Azure SQL Backup listesi
   az sql db list-backups --resource-group rg-yoklama --server yoklama-sql --database UniversiteYoklama
   ```
6. [ ] Test ortamında restore:
   ```sql
   RESTORE DATABASE UniversiteYoklama_DR
   FROM DISK = 'backup.bak'
   WITH RECOVERY, MOVE 'UniversiteYoklama' TO '/data/UniversiteYoklama_DR.mdf';
   ```
7. [ ] Veri bütünlüğü kontrolü:
   ```sql
   SELECT COUNT(*) FROM Users WHERE IsActive = 1;
   SELECT MAX(CreatedAt) FROM AuditLogs;
   SELECT MAX(CreatedAt) FROM AttendanceLogs;
   ```
8. [ ] RPO ölç: `MAX(AttendanceLogs.CreatedAt)` vs backup zamanı

### Faz 3: Secrets Rotation (90–120 dk)

9. [ ] Yeni JWT SecretKey üret (32 byte random → base64):
   ```bash
   openssl rand -base64 32
   ```
10. [ ] `appsettings.Production.json` → `Jwt:Secret` güncelle
11. [ ] DPoP nonce store temizle (Redis flush veya in-memory restart)
12. [ ] Token version'ları increment et (tüm aktif kullanıcılar için):
    ```sql
    UPDATE Users SET TokenVersion = TokenVersion + 1 WHERE IsActive = 1;
    ```

### Faz 4: Servis Başlatma & Smoke Test (120–180 dk)

13. [ ] Backend servisi başlat
14. [ ] `/api/health` → 200 OK
15. [ ] Test admin hesabıyla login → success
16. [ ] Test öğrenci hesabıyla login → success + DPoP flow
17. [ ] Mobile app bağlantı testi

### Faz 5: Post-Drill (180–240 dk)

18. [ ] RTO ölç: servis stop → servis up arasındaki süre
19. [ ] Gap analizi: nerede zaman kaybedildi?
20. [ ] Runbook güncelle

---

## Başarı Kriterleri

| Metrik | Hedef | Gerçekleşen |
|--------|-------|------------|
| RPO | ≤ 1 saat | — |
| RTO | ≤ 4 saat | — |
| Veri bütünlüğü | %100 | — |
| Sıfır gerçek kesinti | ✅ | — |

---

## Drill Takvimi

- **İlk drill:** Q3 Sprint 3 (Eylül 2026)
- **Sonraki drill:** Q1 2027
