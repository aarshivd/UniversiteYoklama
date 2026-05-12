# Bug Bounty Program — Q4 2026

> **Madde:** S-BL-2  
> **Sprint:** Q4 Sprint 1  
> **Platform:** HackerOne (kurumsal)

---

## Program Özeti

UniversiteYoklama güvenlik açıklarını sorumlu açıklama (responsible disclosure) çerçevesinde kabul eder.

---

## Kapsam (In-Scope)

- `yoklama.ozal.edu.tr` (Production API)
- Mobile app: `tr.ozal.mtu.yoklama` (iOS App Store + Google Play)
- Admin panel: `yoklama.ozal.edu.tr/admin`

**Out-of-scope:** DoS/DDoS, social engineering, physical attacks, spam, rate-limit bypass (report ama ödül yok).

---

## Ödül Skalası

| Seviye | CVSS | Ödül |
|--------|------|------|
| Critical | 9.0–10.0 | 5.000–15.000 TL |
| High | 7.0–8.9 | 2.000–5.000 TL |
| Medium | 4.0–6.9 | 500–2.000 TL |
| Low | 0.1–3.9 | Teşekkür + Hall of Fame |

---

## Odak Alanları (Yüksek Öncelik)

1. DPoP/JWT token theft veya bypass
2. WebAuthn credential cloning / replay
3. Device fingerprint spoof ile kitlesel yoklama manipülasyonu
4. Admin panel auth bypass
5. PII data leakage (öğrenci bilgisi)

---

## SLA

- İlk yanıt: 5 iş günü
- Triaj: 10 iş günü
- Fix: Critical 7 gün, High 30 gün, Medium 90 gün

---

## Lansman Önkoşulları

- [ ] S-BL-1 pen test tamamlandı (Q3 Sprint 2)
- [ ] Kritik bulgular kapatıldı
- [ ] HackerOne program sayfası onaylandı
- [ ] Legal: responsible disclosure policy hazır
- [ ] IT: dedicated `security@ozal.edu.tr` mailbox aktif
