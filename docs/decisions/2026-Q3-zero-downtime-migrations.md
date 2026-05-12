# Zero-Downtime DB Migrations — Expand-Migrate-Contract

> **Madde:** I-BL-2  
> **Sprint:** Q3 Sprint 2

---

## Pattern: Expand-Migrate-Contract (EMC)

Tek büyük migration yerine 3 aşamalı yaklaşım; her adım bağımsız deploy'lanabilir.

---

## Aşamalar

### Expand (Genişlet)

Yeni alan/tablo ekle, mevcut schema'yı bozmadan.

```csharp
// Expand migration: yeni nullable kolon
migrationBuilder.AddColumn<string>(
    name: "NewColumn",
    table: "StudentDevices",
    nullable: true);
```

- Eski uygulama kodu çalışmaya devam eder (NULL okur)
- Yeni uygulama kodu yeni kolonu yazar
- Her iki versiyon paralel çalışabilir

### Migrate (Veriyi Taşı)

Background job veya migration script ile mevcut kayıtları backfill et.

```sql
UPDATE StudentDevices
SET NewColumn = OldColumn
WHERE NewColumn IS NULL;
```

- Batch'ler halinde (1000'er satır), `WAITFOR DELAY '00:00:00.100'` ile throttle
- İşlem sırasında uygulama çalışır durumda

### Contract (Daralt)

Eski kolonu kaldır ve NOT NULL constraint ekle.

```csharp
// Contract migration: eski kolon kaldır
migrationBuilder.DropColumn(name: "OldColumn", table: "StudentDevices");

// nullable → NOT NULL
migrationBuilder.AlterColumn<string>(
    name: "NewColumn",
    nullable: false,
    defaultValue: "");
```

---

## Kaçınılacaklar

| Anti-pattern | Neden Tehlikeli |
|-------------|----------------|
| Kolon rename tek adımda | Eski kod yeni adı görmez → runtime error |
| NOT NULL ekleme mevcut tabloya (veri varken) | SQL Server lock escalation |
| `DROP TABLE` (tek adımda) | FK constraint ihlali |
| Index oluşturma online olmadan | Tablo lock → kesinti |

---

## Online Index

```sql
CREATE INDEX IX_StudentDevices_DeviceHash
ON StudentDevices (DeviceHash)
WITH (ONLINE = ON);
```

`ONLINE = ON` → tablo kullanılabilir kalır (SQL Server Enterprise veya Azure SQL).

---

## EF Core'da Uygulama

EF Core migration'ları default olarak transaction içinde çalışır. Büyük tablo için:

```csharp
protected override void Up(MigrationBuilder migrationBuilder)
{
    migrationBuilder.Sql("SET LOCK_TIMEOUT 5000;");
    migrationBuilder.Sql(@"
        CREATE INDEX IX_Example ON MyTable (Column)
        WITH (ONLINE = ON, MAXDOP = 4);
    ", suppressTransaction: true);
}
```

---

## Checklist (Her Migration İçin)

- [ ] Kaç satır etkileniyor? > 100K → batch olarak uygula
- [ ] Lock süresi tahmin et (`sp_lock`, `sys.dm_tran_locks`)
- [ ] Test ortamında timing ölç
- [ ] Rollback adımı var mı (Down() metodu)?
- [ ] Staging'de test et
