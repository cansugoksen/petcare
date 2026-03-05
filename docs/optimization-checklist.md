# PetCare Optimizasyon Uygulama Checklist'i

Bu liste `docs/optimization-report.md` temel alınarak güncellenmiştir.

## Faz 1 - P0 Stabilizasyon

- [x] 1. Global encoding temizliği (ilk tur)
  - Kontrol: `STRICT_MOJIBAKE=1 npm run qa:quick` geçti.

- [x] 2. `Pet Detayı` dosyasını parçalama (ilk adım)
  - Çıktı: `features/pet-detail/sections/*` modülleri.
  - Kabul kriteri: davranış korunarak lint temiz.

- [x] 3. Liste ekranlarında virtualization
  - Kapsam: sosyal akış ve pet detay uzun listeleri.
  - Not: `FlatList/SectionList` + temel liste optimizasyonları eklendi.

## Faz 2 - P1 Performans + Mimari

- [x] 4. `lib/petcare-db.js` modüler bölünme
  - Çıktılar:
    - `lib/db/pets.js`
    - `lib/db/reminders.js`
    - `lib/db/social.js`
    - `lib/db/documents.js`
    - `lib/db/shared-pets.js`
    - `lib/db/weights.js`
    - `lib/db/logs.js`
    - `lib/db/expenses.js`

- [x] 5. Sosyal feed performans iyileştirmesi
  - `memo/useCallback` optimizasyonları ve daha kontrollü render akışı uygulandı.

- [x] 6. Ortak loading/skeleton standardı (ilk sürüm)
  - Çıktılar:
    - `components/pc/skeleton-card.jsx`
    - `components/pc/list-skeleton.jsx`

## Faz 3 - P2 UI/UX Kalite

- [x] 7. UI sistem standardizasyonu dokümanı
  - Çıktı: `docs/design-tokens.md`

- [x] 8. Placeholder/bakım metinlerini üretim tonuna çekme (kritik alanlar)
  - Kapsam: sosyal ve pet oluşturma/doküman OCR kritik metinleri.

- [x] 9. Erişilebilirlik (a11y) turu
  - Kapsam: kritik `Pressable` bileşenlerinde `accessibilityLabel`, `accessibilityRole`, `hitSlop` uygulandı.

## Sürekli Kontrol

- [x] `npm run lint` temiz
- [x] Bozuk karakter taraması temiz (`STRICT_MOJIBAKE=1 npm run qa:quick`)
- [ ] Kritik akış testi (manuel)
  - Pet ekle/düzenle
  - Hatırlatma oluştur
  - Pet detay sekmeleri
  - Sosyal akış ve yorum
  - Belge kasası temel işlemler
