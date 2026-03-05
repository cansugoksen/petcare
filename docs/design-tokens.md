# PetCare Design Tokens

Bu doküman uygulamadaki görsel dili sabitlemek için temel token setini tanımlar.

## Renkler

- `color.bg`: Ana arka plan
- `color.surface`: Kart/katman yüzeyi
- `color.surfaceAlt`: İkincil yüzey (chip/placeholder)
- `color.text`: Birincil metin
- `color.textMuted`: İkincil metin
- `color.border`: Varsayılan sınır
- `color.borderStrong`: Vurgulu sınır
- `color.primary`: Ana aksiyon rengi
- `color.primaryDark`: Ana aksiyon koyu tonu
- `color.primarySoft`: Ana aksiyon açık tonu
- `color.success`: Başarı
- `color.warning`: Uyarı
- `color.danger`: Hata

Not: Uygulama genelinde sabit hex yerine `PetCareTheme.colors.*` kullanılmalı.

## Tipografi

- `font.title`: 28-32 / 700-800
- `font.section`: 18-22 / 700
- `font.body`: 14-16 / 400-500
- `font.caption`: 11-13 / 500-600

## Radius

- `radius.sm`: küçük input/chip
- `radius.md`: buton/input
- `radius.lg`: kart
- `radius.pill`: tam yuvarlak chip/badge

Not: Kaynak değerler `PetCareTheme.radius` içinden alınmalı.

## Boşluk Sistemi

- `space.2`: çok sıkışık
- `space.4`: küçük aralık
- `space.8`: temel iç boşluk
- `space.12`: kart iç boşluğu
- `space.16`: section aralığı
- `space.24`: sayfa blok aralığı

## Bileşen Hiyerarşisi

- `Hero Card`: sayfa üstü özet + güçlü görsel vurgu
- `Section Card`: içerik bloğu (liste, form, özet)
- `Item Row`: bölüm içi tek satır içerik

## Buton Hiyerarşisi

- `Primary`: ana görev (kaydet, paylaş, oluştur)
- `Secondary`: ikincil görev (düzenle, filtrele)
- `Danger`: yıkıcı işlem (sil)

## Kullanım Kuralları

- Aynı ekranda en fazla 1 adet `Primary` buton vurgusu.
- Aynı satırda 2’den fazla farklı chip tonu kullanılmamalı.
- Placeholder ve bakım metinleri üretim tonunda olmalı:
  - Önerilen: `Bu özellik geliştirme aşamasında.`
  - Kaçınılacak: `Yakında`, `Bakımda`, belirsiz teknik notlar.
