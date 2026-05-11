# UniversiteYoklama Backend — Publish Kılavuzu

Bu not, backend'i production'a deploy eden kişiler içindir.

## Ön gereksinimler

- .NET 10.0 SDK (build için) — https://dotnet.microsoft.com/download
- SQL Server 2019+ (LocalDB üretime uygun **değildir**)
- (Linux + Docker deployment ise) Docker Engine + docker-compose
- (IIS deployment ise) Windows Server + IIS + ASP.NET Core Hosting Bundle

## 1. Ortam değişkenleri

`.env.production.example` dosyasını kopyala ve doldur:

```bash
cp .env.production.example .env.production
# İçini kendi değerlerinle doldur — özellikle JWT_SECRET, DB_CONNECTION_STRING,
# DEVICE_HASH_SALT, QR_HMAC_SECRET
```

**Gizli değişkenleri commit etme.** Deployment'ı yapan ortam (IIS / Docker / systemd) env var'ları iletmelidir.

`openssl rand -base64 64` ile güvenli `JWT_SECRET` üret.

## 2. CORS ayarı

`appsettings.Production.json` içindeki `CorsSettings.AllowedOrigins` dizisini production domain'e güncelle:

```json
"CorsSettings": {
  "AllowedOrigins": [
    "https://yoklama.ozal.edu.tr",
    "https://www.yoklama.ozal.edu.tr"
  ]
}
```

## 3. Build + Publish

```bash
cd backend/UniversiteYoklamaAPI
dotnet restore
dotnet build -c Release
dotnet publish -c Release -o ./publish
```

`./publish/` klasörü deploy edilecek hedefe kopyalanır.

## 4. Veritabanı migration

```bash
cd backend/UniversiteYoklamaAPI
# Production connection string env'de olmalı
dotnet ef database update -c ApplicationDbContext --no-build --configuration Release
```

Migration çalışmadan önce mutlaka **yedek al** (SQL Server Management Studio veya `sqlcmd`).

## 5. Deployment seçenekleri

### A. IIS (Windows Server)

1. `publish/` içeriğini IIS sitesine kopyala (örn. `C:\inetpub\wwwroot\yoklama-api`).
2. AppPool oluştur: **No Managed Code** + **Integrated** pipeline.
3. IIS binding: HTTPS, geçerli SSL sertifikası.
4. Env var'ları set et: `iis-config` veya `web.config` içinde `aspNetCore\environmentVariables`.
5. AppPool restart.

### B. Kestrel + nginx (Linux)

1. `publish/` → `/var/www/yoklama-api/`
2. systemd service dosyası:
   ```ini
   [Service]
   WorkingDirectory=/var/www/yoklama-api
   ExecStart=/usr/bin/dotnet /var/www/yoklama-api/UniversiteYoklamaAPI.dll
   EnvironmentFile=/etc/yoklama/.env.production
   Restart=always
   ```
3. nginx reverse proxy — örnek:
   ```nginx
   server {
     listen 443 ssl http2;
     server_name api.yoklama.ozal.edu.tr;
     ssl_certificate /etc/letsencrypt/live/yoklama.ozal.edu.tr/fullchain.pem;
     ssl_certificate_key /etc/letsencrypt/live/yoklama.ozal.edu.tr/privkey.pem;

     location / {
       proxy_pass http://127.0.0.1:5000;
       proxy_http_version 1.1;
       proxy_set_header Host $host;
       proxy_set_header X-Real-IP $remote_addr;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_set_header X-Forwarded-Proto $scheme;
       proxy_set_header Upgrade $http_upgrade;
       proxy_set_header Connection "upgrade";  # SignalR için
     }
   }
   ```

### C. Docker

Dockerfile bu repoda hazır değil; oluşturulması gerekirse multi-stage .NET 10 SDK → ASP.NET runtime pattern'i önerilir.

## 6. Deployment sonrası smoke test

- [ ] `GET https://api.yoklama.ozal.edu.tr/swagger` → Swagger UI açılıyor
- [ ] `POST /api/auth/login` → geçerli credentials ile 200 dönüyor
- [ ] Log dosyası yazılıyor: `/var/www/yoklama-api/Logs/backend-YYYY-MM-DD.log`
- [ ] HTTPS sertifikası geçerli ve güncel
- [ ] Rate limiting çalışıyor (`/api/auth/login` 5 kez yanlış → 429)
- [ ] CORS: sadece izin verilen origin'ler çalışıyor

## 7. İzleme + bakım

- Loglar: `Logs/backend-{Date}.log` (30 gün retention)
- Health endpoint: Swagger'dan erişilebilir; gelişmişi yoksa `/api/dashboard/...` çağrısı health-check niyetine kullanılabilir
- Şifre rotasyonu: `JWT_SECRET` değişirse tüm kullanıcılar re-login olur — planlı yapılmalı
