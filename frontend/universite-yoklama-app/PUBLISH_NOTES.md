# UniversiteYoklama Web Frontend — Publish Kılavuzu

Bu not, web frontend'i production'a deploy eden kişiler içindir.

## Ön gereksinimler

- Node.js >=18
- npm >=9

## 1. Ortam değişkenleri

```bash
cp .env.production.example .env.production
# VITE_API_BASE_URL'i backend'in prod URL'ine göre ayarla
```

- **Backend ile aynı sunucuda** (tek domain): `VITE_API_BASE_URL=/api`
- **Ayrı subdomain**: `VITE_API_BASE_URL=https://api.yoklama.ozal.edu.tr/api`

## 2. Build

```bash
cd frontend/universite-yoklama-app
npm ci
npm run type-check    # 0 hata vermeli
npm run lint          # 0 hata vermeli
npm run build         # ./dist/ klasörü üretir
```

Çıktı: `dist/` — static HTML/CSS/JS. Hash'li dosya adları, gzip-dostu boyutlar.

## 3. Deployment (tek domain, backend ile aynı sunucu)

### nginx örnek konfig

```nginx
server {
  listen 443 ssl http2;
  server_name yoklama.ozal.edu.tr;

  ssl_certificate /etc/letsencrypt/live/yoklama.ozal.edu.tr/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/yoklama.ozal.edu.tr/privkey.pem;

  # Web SPA
  root /var/www/yoklama-web/dist;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;   # SPA routing
  }

  # Static asset cache (hash'li dosyalar)
  location ~* \.(js|css|png|jpg|jpeg|svg|woff2?)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
  }

  # Backend API reverse proxy
  location /api/ {
    proxy_pass http://127.0.0.1:5000/api/;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }

  # SignalR WebSocket
  location /hubs/ {
    proxy_pass http://127.0.0.1:5000/hubs/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_read_timeout 86400s;
  }
}

# HTTP → HTTPS redirect
server {
  listen 80;
  server_name yoklama.ozal.edu.tr;
  return 301 https://$host$request_uri;
}
```

### IIS alternatifi

`dist/` klasörünü IIS site root'una kopyala. `web.config` içinde URL Rewrite kuralı (SPA routing için):

```xml
<?xml version="1.0"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="SPA" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
            <add input="{REQUEST_URI}" pattern="^/api/" negate="true" />
            <add input="{REQUEST_URI}" pattern="^/hubs/" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
```

`/api/` ve `/hubs/` rotaları için backend'e reverse proxy kural ekle.

## 4. Deployment sonrası smoke test

- [ ] https://yoklama.ozal.edu.tr açılıyor, login sayfası render oluyor
- [ ] DevTools Network tab'da `/api/auth/login` isteği başarılı
- [ ] Statik asset'ler 200 + cache header'ları doğru
- [ ] Admin paneline girerek bir sayfa render edilebiliyor
- [ ] Öğretmen `ActiveSession` sayfasında SignalR `/hubs/` bağlantısı çalışıyor (WebSocket upgrade)
- [ ] 4 dil (TR/EN/FR/AR) arasında geçiş + RTL Arabic layout

## 5. Bakım

- `npm run build` her yeni release için tekrar çalıştırılmalı, `dist/` kopyalanmalı.
- Cache bypass: `dist/index.html` her build'de değişir (hash'li chunk'lar) — manuel cache temizlemeye gerek yok.
- Backend API değişimi olursa sadece `.env.production`'daki `VITE_API_BASE_URL` güncellenir (nadir) + yeni build alınır.
