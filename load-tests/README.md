# Yük Testleri — k6

## Kurulum

```bash
# macOS
brew install k6

# Windows (Chocolatey)
choco install k6

# Docker
docker pull grafana/k6
```

## Test Senaryoları

| Dosya | Senaryo | Hedef Yük | Başarı Kriterleri |
|---|---|---|---|
| `k6-login.js` | 10.000 eş zamanlı login | 10k VU | P95 < 500ms, hata < %1 |
| `k6-qr-scan.js` | 1.000 eş zamanlı QR tarama | 1k VU | P95 < 500ms, hata < %2 |
| `k6-dashboard.js` | 100 admin dashboard yükleme | 100 VU | P95 < 500ms, hata < %1 |
| `k6-reports.js` | 500 rapor isteği | 500 VU | P95 < 500ms, hata < %1 |

## Çalıştırma

```bash
# Backend URL'i ayarla
export BASE_URL=http://localhost:5000

# Login testi
k6 run --env BASE_URL=$BASE_URL load-tests/k6-login.js

# QR tarama testi (oturum ID ve QR verisi gerekli)
k6 run \
  --env BASE_URL=$BASE_URL \
  --env SESSION_ID=42 \
  --env QR_DATA=<qr_payload> \
  load-tests/k6-qr-scan.js

# Dashboard testi
k6 run --env BASE_URL=$BASE_URL load-tests/k6-dashboard.js

# Raporlar testi
k6 run --env BASE_URL=$BASE_URL load-tests/k6-reports.js

# Tüm testleri sırayla çalıştır
for f in load-tests/k6-*.js; do
  echo "=== Running $f ==="
  k6 run --env BASE_URL=$BASE_URL "$f"
done
```

## Docker ile Çalıştırma

```bash
docker run --rm -i grafana/k6 run \
  --env BASE_URL=http://host.docker.internal:5000 \
  - < load-tests/k6-login.js
```

## Performans Hedefleri

- **P95 yanıt süresi:** < 500ms
- **P99 yanıt süresi:** < 2s
- **HTTP 5xx hata oranı:** 0
- **Login hata oranı:** < %1
- **DB connection pool tükenmesi:** 0

## Sonuçları İzleme

k6 çıktısını Grafana ile görselleştirmek için:

```bash
# InfluxDB + Grafana stack başlat
docker-compose -f load-tests/docker-compose.yml up -d

# k6'yı InfluxDB'ye bağla
k6 run --out influxdb=http://localhost:8086/k6 \
  --env BASE_URL=$BASE_URL \
  load-tests/k6-login.js
```

## Notlar

- Test kullanıcılarının (`STUDENT_TOKEN_*`, `ADMIN_TOKEN_*`) gerçek JWT token'larıyla değiştirilmesi gerekir.
- QR tarama testinde `SESSION_ID` ve `QR_DATA` önce `/api/attendance/start` endpoint'i ile alınmalıdır.
- Üretim testlerinde rate limiting (AspNetCoreRateLimit) geçici olarak artırılabilir.
