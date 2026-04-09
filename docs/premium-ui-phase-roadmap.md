# PetCare Premium UI Refactor Yol Haritası

## 1. Amaç

Bu yol haritasının amacı, mevcut PetCare uygulamasını işleyişi bozmadan, ekran sayısını azaltmadan ve mevcut veri/akış mantığını değiştirmeden referans tasarıma yakın, premium ve profesyonel bir görünüme taşımaktır.

Temel prensipler:

- Sadece UI katmanı refactor edilecek.
- Business logic, Firebase akışları, route mantığı ve state akışı korunacak.
- Geçiş tek seferde değil, faz faz yapılacak.
- Her faz sonunda görsel kalite + işlevsellik birlikte test edilecek.
- Stil sistemi `NativeWind`, bileşen altyapısı `GlueStack` olacak.
- Tüm yeni ekranlar ortak design system üzerinden inşa edilecek.

---

## 2. Referans Tasarım Analizi

İletilen görsellerde ortak tasarım dili net şekilde tanımlanmış durumda. Bu dili tüm uygulamaya kontrollü şekilde yayacağız.

### 2.1 Görsel Kimlik

Referans tasarımın temel karakteri:

- Üstte koyu lacivert bir uygulama barı
- Açık krem / kırık beyaz ana zemin
- Turuncu vurgu rengi
- Yuvarlak köşeli kartlar
- Hafif gölge, yumuşak ayrım çizgileri
- Kart bazlı bilgi mimarisi
- Basit ama premium his veren spacing düzeni
- iOS odaklı temiz ve dengeli oranlar

### 2.2 Referans Ekran Seti

Referans görsellerden çıkan ana ekranlar:

1. Splash / Loading
2. Dashboard / Ana Sayfa
3. Takvim
4. Kayıt Ol
5. Giriş Yap
6. Sol Menü / Drawer
7. Evcil Hayvan Ekle
8. Pet Profil
9. Randevularım

### 2.3 Tasarım Dili Kararları

Bu görsellere göre yeni UI dilinde şu kararlar sabitlenmelidir:

- Header her ana ekranda ortak davranmalı
- Alt sekme yapısı tek tip olmalı
- Kart yükseklikleri ve radius değerleri standardize edilmeli
- Form alanları tüm uygulamada aynı bileşen ailesinden gelmeli
- Liste kartları tekrar tekrar sıfırdan stil verilerek değil, reusable kart yapılarıyla üretilmeli
- iOS ve Android arasında safe area, keyboard ve shadow farkları ortak layout katmanında çözülmeli

---

## 3. Mevcut Uygulama Envanteri

Projedeki mevcut route yapısı korunacak. Sadece görsel katman dönüşecek.

### 3.1 Mevcut Ana Route'lar

- `app/(tabs)/index.jsx` → Ana Sayfa
- `app/(tabs)/pets.jsx` → Petlerim
- `app/(tabs)/social.jsx` → Sosyal
- `app/(tabs)/saved.jsx` → Kaydedilenler
- `app/settings-drawer.jsx` → Yan Menü
- `app/auth/index.jsx` → Giriş / Kayıt
- `app/pets/new.jsx` → Pet Ekle
- `app/pets/[petId].jsx` → Pet Detay
- `app/nearby/index.jsx` → Yakınımda
- `app/ai/index.jsx` → AI Asistan
- `app/premium/index.jsx` → Premium
- `app/rewards/index.jsx` → Hediye / Ödül
- `app/legal/index.jsx` → Yasal / Politikalar
- `app/release-readiness.jsx` → Yayına Hazırlık

### 3.2 Pet Alt Akışları

- `app/pets/[petId]/edit.jsx`
- `app/pets/[petId]/reminders/new.jsx`
- `app/pets/[petId]/reminders/[reminderId]/edit.jsx`
- `app/pets/[petId]/weights/new.jsx`
- `app/pets/[petId]/weights/[entryId]/edit.jsx`
- `app/pets/[petId]/logs/new.jsx`
- `app/pets/[petId]/logs/[logId]/edit.jsx`
- `app/pets/[petId]/expenses/new.jsx`
- `app/pets/[petId]/expenses/[expenseId]/edit.jsx`
- `app/pets/[petId]/documents/index.jsx`
- `app/pets/[petId]/documents/new.jsx`
- `app/pets/[petId]/documents/[documentId]/edit.jsx`
- `app/pets/[petId]/digital-id.jsx`
- `app/pets/[petId]/family-access.jsx`

### 3.3 Sosyal Akışlar

- `app/social/new.jsx`
- `app/social/[postId].jsx`

### 3.4 Yol Haritası İçin Kritik Sonuç

Referans tasarım yalnızca birkaç ekran göstermesine rağmen mevcut uygulama bundan daha büyük. Bu yüzden plan iki katmanlı ilerlemeli:

- Önce referansla birebir eşleşen çekirdek ekranlar
- Sonra mevcut ama referansta görünmeyen ekranların aynı design system ile premium uyarlanması

---

## 4. Hedef Teknik Mimari

## 4.1 Styling Katmanı

Tüm yeni UI katmanı `NativeWind` tabanlı olacak.

Hedef:

- Tekrar eden `StyleSheet` yükünü azaltmak
- Tasarım tokenlarını merkezi yönetmek
- Fazlar ilerledikçe ekran ekran kontrollü geçiş yapmak

Yapılacaklar:

- `tailwind.config` içine PetCare tokenları tanımlanacak
- spacing, radius, colors, shadows, typography standart hale getirilecek
- ekran container, section, card, button, input gibi yapılar utility-first hale getirilecek

## 4.2 Component Katmanı

Temel bileşenler `GlueStack` üzerine kurulacak ya da override edilerek kullanılacak.

Strateji:

- Doğrudan dağınık GlueStack kullanımı yerine `components/ui/pc-*` wrapper katmanı kurulacak
- Böylece tasarım değişiklikleri tek noktadan yönetilecek
- Uygulama genelinde aynı buton, input, header, card yapısı tekrar kullanılacak

## 4.3 İşleyiş Güvencesi

Dokunulmayacak alanlar:

- Firebase çağrıları
- subscribe / delete / create akışları
- mevcut route isimleri
- provider ve auth mantığı
- monetization / premium kuralları
- veri modeli

UI tarafında değişecek alanlar:

- layout
- spacing
- görsel hiyerarşi
- reusable components
- navigation chrome
- icon / chip / card sunumu
- topbar / drawer / tabbar görünümü

---

## 5. Hedef Design System

## 5.1 Renk Sistemi

Referans ekranlara göre önerilen ana palet:

```js
colors = {
  primary: '#1F3A5F',
  primarySoft: '#294971',
  secondary: '#F7F3EC',
  surface: '#FFFFFF',
  surfaceMuted: '#F4F6F8',
  accent: '#F28C38',
  accentSoft: '#FFE7D2',
  success: '#4CAF50',
  warning: '#FFA726',
  info: '#4A90A4',
  textPrimary: '#1A1A1A',
  textSecondary: '#6B7280',
  border: '#E5E7EB'
}
```

## 5.2 Spacing Sistemi

```js
spacing = [4, 8, 12, 16, 20, 24, 32]
```

## 5.3 Radius Sistemi

```js
radius = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  pill: 999
}
```

## 5.4 Typography Sistemi

Önerilen metin hiyerarşisi:

- `display` → splash / hero markalama
- `h1` → ana ekran başlıkları
- `h2` → section başlıkları
- `title` → kart başlıkları
- `body` → standart açıklamalar
- `caption` → tarih, meta, yardımcı bilgi
- `button` → CTA metinleri

## 5.5 Gölgeler

Tüm kartlar için üç gölge seviyesi yeterli olacak:

- `shadow-soft`
- `shadow-card`
- `shadow-floating`

Aşırı gölge kullanılmayacak. Referanstaki gibi yumuşak premium derinlik korunacak.

---

## 6. Kurulacak Reusable Component Kütüphanesi

Bu proje fazlara başlamadan önce ortak component ailesi kurulmalı. Fazlar bu yapı üzerinden ilerlemeli.

## 6.1 Layout Bileşenleri

- `AppShell`
- `AppHeader`
- `AppTopBar`
- `AppBottomTabBar`
- `DrawerPanel`
- `ScreenContainer`
- `ScrollScreen`
- `SectionBlock`
- `SectionHeader`

## 6.2 Kart Bileşenleri

- `PetStatusCard`
- `ServiceCard`
- `AppointmentCard`
- `InfoCard`
- `ProfileSummaryCard`
- `MetricCard`
- `QuickActionCard`
- `EmptyStateCard`

## 6.3 Form Bileşenleri

- `InputField`
- `PasswordField`
- `SelectField`
- `DateField`
- `RadioGroupField`
- `SegmentedField`
- `FormSection`
- `FormFooterActions`

## 6.4 Mikro Bileşenler

- `PrimaryButton`
- `SecondaryButton`
- `IconButton`
- `StatusBadge`
- `Avatar`
- `PetAvatar`
- `TabChip`
- `ListChevron`
- `SectionDivider`

## 6.5 iOS Stabilite Bileşenleri

- `KeyboardSafeScroll`
- `IosSafeHeaderSpacer`
- `BottomInsetSpacer`

Bu katman, daha önce yaşanan iOS header, safe area, keyboard ve drawer sorunlarının tekrar etmesini engelleyecek.

---

## 7. Ekran Eşleme Matrisi

## 7.1 Referans Ekran → Mevcut Route Eşleşmesi

| Referans Ekran | Mevcut Route | Durum | Not |
|---|---|---|---|
| Splash | `app/_layout.jsx` + provider loading akışı | Var | Görsel olarak yeniden yapılacak |
| Dashboard | `app/(tabs)/index.jsx` | Var | Referansa en kritik ekran |
| Takvim | Yeni görünüm ile `calendar` route veya mevcut reminder verisi üzerinden özel ekran | Kısmi | Route kararı Faz 3 sonunda netleştirilecek |
| Kayıt Ol | `app/auth/index.jsx` | Var | Login/Register görsel olarak ayrıştırılmalı |
| Giriş Yap | `app/auth/index.jsx` | Var | Ayrı kart / mod görünümü isteniyor |
| Drawer | `app/settings-drawer.jsx` | Var | Tam yeniden tasarlanacak |
| Evcil Hayvan Ekle | `app/pets/new.jsx` + wizard | Var | Step akışı korunup görünüm yenilenecek |
| Pet Profil | `app/pets/[petId].jsx` | Var | Hero alan + kartlı detay yapısı |
| Randevularım | Mevcut reminder/veri ekranlarından üretilecek yeni sunum | Kısmi | Görsel ekran olarak tasarlanacak |

## 7.2 Referansta Olmayan Ama Tasarım Diline Dahil Edilecek Ekranlar

- `app/(tabs)/pets.jsx`
- `app/(tabs)/social.jsx`
- `app/(tabs)/saved.jsx`
- `app/social/new.jsx`
- `app/social/[postId].jsx`
- `app/ai/index.jsx`
- `app/nearby/index.jsx`
- `app/premium/index.jsx`
- `app/rewards/index.jsx`
- `app/legal/index.jsx`
- `app/pets/[petId]/documents/*`
- `app/pets/[petId]/digital-id.jsx`
- `app/pets/[petId]/family-access.jsx`
- `app/pets/[petId]/reminders/*`
- `app/pets/[petId]/weights/*`
- `app/pets/[petId]/logs/*`
- `app/pets/[petId]/expenses/*`

Bu ekranlar referanstaki ana dil ile uyumlu hale getirilecek ama birebir kopya yerine “aynı tasarım sisteminin uzantısı” olarak çözülecek.

---

## 8. Faz Bazlı Uygulama Planı

## Faz 0 — Audit, Guardrails ve Altyapı Hazırlığı

Amaç:

- Tasarım geçişini güvenli hale getirmek
- iOS bozulmalarını en başta önlemek
- ortak UI iskeletini kurmak

Kapsam:

- mevcut route envanterinin dondurulması
- UTF-8 standartlaştırma kuralı
- NativeWind kurulum kontrolü
- GlueStack kurulum ve wrapper stratejisi
- design tokens oluşturulması
- ortak screenshot checklist oluşturulması
- iOS / Android / Web smoke test iskeleti oluşturulması

Teslimler:

- design token dosyaları
- ortak component klasör yapısı
- base screen/container yapısı
- encoding kontrol notu
- safe area / keyboard davranış standardı

Başarı kriteri:

- hiçbir ekran daha tasarlanmadan önce ortak altyapı hazır olmalı
- yeni yazılacak ekranlar aynı temel komponentlerle çıkmalı

---

## Faz 1 — App Shell ve Navigation Chrome

Amaç:

Uygulamanın iskeletini referans tasarıma yaklaştırmak.

Kapsam:

- Splash / Loading ekranı
- Top bar / AppHeader
- Bottom tab bar
- Drawer / side menu
- global background
- status bar renk yönetimi
- safe area standardı

Dokunulacak yerler:

- `app/_layout.jsx`
- `app/(tabs)/_layout.jsx`
- `app/settings-drawer.jsx`
- `providers/*` içindeki loading akışı
- yeni `AppHeader`, `AppBottomTabBar`, `DrawerPanel`

Hedef görünüm:

- referanstaki lacivert üst bar
- solda marka, sağda bildirim / avatar alanı
- alt tab bar premium kart formunda
- drawer soldan kaymalı ve kartlı profil alanı içermeli

Kritik not:

Bu fazda route yapısı değişmeyecek. Yalnızca navigation chrome görsel olarak değişecek.

Başarı kriteri:

- tüm tab ekranlarında topbar tutarlı görünmeli
- iOS'ta header taşması olmamalı
- drawer tüm cihazlarda stabil açılmalı
- alt sekme çubuğu tüm ekranlarda aynı davranmalı

---

## Faz 2 — Auth Deneyimi

Amaç:

Giriş ve kayıt ekranlarını referans görsellere yakın, premium ve temiz hale getirmek.

Kapsam:

- Login screen redesign
- Register screen redesign
- auth mod ayrımı
- CTA buton stili
- social login placeholder sunumu
- şifre görünürlük / yardımcı link yerleşimi

Dokunulacak yerler:

- `app/auth/index.jsx`
- auth için kullanılacak yeni form bileşenleri

Hedef görünüm:

- üstte markalı header
- ortalanmış auth card yapısı
- koyu birincil CTA
- turuncu secondary CTA
- e-posta / şifre alanlarında net focus state

Başarı kriteri:

- giriş yap / kayıt ol akışı işlevsel kalmalı
- buton, input ve helper text iOS'ta bozulmamalı
- keyboard açıldığında form düzeni bozulmamalı

---

## Faz 3 — Dashboard / Ana Sayfa

Amaç:

Ana sayfayı referans tasarıma mümkün olduğunca yakın hale getirmek.

Kapsam:

- greeting alanı
- PetStatusCard hero alanı
- Öne çıkan hizmetler grid'i
- randevu kartları
- hızlı durum özeti
- boş durum tasarımları

Dokunulacak yerler:

- `app/(tabs)/index.jsx`
- `PetStatusCard`
- `ServiceCard`
- `AppointmentCard`

Hedef görünüm:

- üstte greeting ve yumuşak spacing
- ortada büyük hero card
- altında 2x2 service grid
- randevu kartları alt bölümde

Veri davranışı:

- mevcut reminder ve pet verisi kullanılacak
- veri yoksa tasarıma uygun empty state / mock preview tasarımı gösterilecek

Başarı kriteri:

- veri olsa da olmasa da ekran dolu ve premium görünmeli
- kartlar eşit boşluklarla dizilmeli
- iOS ve Android render tutarlı olmalı

---

## Faz 4 — Takvim ve Randevular

Amaç:

Referanstaki takvim ekranı ve randevu listesi deneyimini uygulamaya uyarlamak.

Kapsam:

- özel takvim UI
- seçili gün vurgusu
- yaklaşan / geçmiş randevu listesi
- reminder verilerini randevu sunumuna çevirmek
- ayrı `Randevularım` görünümü

Dokunulacak yerler:

- yeni takvim ekranı route'u veya mevcut route entegrasyonu
- reminder verisinin görsel sunumu
- `AppointmentCard` genişletmesi

Karar notu:

Bu faz başlamadan önce iki seçenekten biri netleştirilmeli:

1. Takvim ayrı ana tab olacak
2. Takvim drawer / secondary navigation altında kalacak

Öneri:

Önce ayrı ekran olarak tasarlayalım, tab mimarisini daha sonra sabitleyelim.

Başarı kriteri:

- seçili gün + o güne ait randevular açık görünmeli
- yaklaşan / geçmiş ayrımı net olmalı
- mevcut reminder işleyişi bozulmamalı

---

## Faz 5 — Petlerim Listesi ve Pet Ekle

Amaç:

Pet listeleme ve yeni pet ekleme akışını referans tasarıma uyarlamak.

Kapsam:

- `Petlerim` ekranı redesign
- KPI alanlarının 2x2 standardı
- pet card standardı
- add pet form / wizard görsel refactor
- tür, cinsiyet, tarih ve giriş alanlarının yeni form bileşenlerine taşınması

Dokunulacak yerler:

- `app/(tabs)/pets.jsx`
- `app/pets/new.jsx`
- `features/pets/pet-create-wizard-screen.jsx`
- gerekirse `features/pets/pet-form-screen.jsx`

Hedef görünüm:

- liste ekranı daha premium ama daha sade
- hero summary üstte
- kartlar daha tutarlı
- pet ekleme ekranı referanstaki gibi temiz form bölümleriyle sunulmalı

Başarı kriteri:

- KPI kartları her cihazda 2x2 görünmeli
- wizard akışı bozulmamalı
- fotoğraf, tarih ve dropdown davranışı korunmalı

---

## Faz 6 — Pet Profil / Detay Ekranı

Amaç:

Pet detay ekranını referanstaki hero profil yapısına taşımak.

Kapsam:

- büyük pet görseli / hero alanı
- pet bilgi kartı
- durum, aktiviteler, sağlık sekmeleri için yeni sunum
- alt bölüm kartları
- mevcut tab mantığını bozmadan görsel katmanı yenilemek

Dokunulacak yerler:

- `app/pets/[petId].jsx`
- detay içi section bileşenleri

Hedef görünüm:

- üstte geniş hero görsel
- isim + kısa meta
- kartlı bilgi blokları
- takip bölümleri daha premium tab/segment yapısıyla

Kritik not:

Şu an detay ekranı veri açısından çok yoğun. Bu yüzden bu faz tek parça değil, kendi içinde iki alt parçaya bölünebilir:

- Faz 6A: Üst hero + genel iskelet
- Faz 6B: Timeline / reminder / logs / expenses section redesign

Başarı kriteri:

- hiçbir veri sekmesi kaybolmamalı
- ekranda aynı bilgi tekrar etmemeli
- uzun içerikte scroll ve sticky davranış stabil olmalı

---

## Faz 7 — Form Ekranları ve Alt CRUD Akışları

Amaç:

Pet detay altındaki tüm create/edit formlarını aynı premium form sistemiyle birleştirmek.

Kapsam:

- reminder new/edit
- weight new/edit
- log new/edit
- expense new/edit
- document new/edit
- pet edit

Dokunulacak yerler:

- `app/pets/[petId]/reminders/*`
- `app/pets/[petId]/weights/*`
- `app/pets/[petId]/logs/*`
- `app/pets/[petId]/expenses/*`
- `app/pets/[petId]/documents/*`
- `app/pets/[petId]/edit.jsx`
- ilişkili feature screen dosyaları

Hedef görünüm:

- tek tip form spacing
- tek tip CTA alanı
- tek tip tarih alanı
- tek tip input, segmented control, toggle, helper text yapısı

Başarı kriteri:

- iOS'ta keyboard açılınca alanlar çakışmamalı
- form hataları okunaklı görünmeli
- primary / secondary CTA'lar tüm formlarda aynı davranmalı

---

## Faz 8 — Referans Dışı Ama Çekirdek Ürün Ekranları

Amaç:

Referans görsellerde yer almayan ama ürün için önemli olan ekranları aynı tasarım sistemine taşımak.

Kapsam:

- Sosyal akış
- Kaydedilenler
- AI Asistan
- Yakınımda
- Dijital Kimlik / QR
- Sağlık Belgeleri
- Aile erişimi
- Premium / Rewards

Dokunulacak yerler:

- `app/(tabs)/social.jsx`
- `app/(tabs)/saved.jsx`
- `app/social/*`
- `app/ai/index.jsx`
- `app/nearby/index.jsx`
- `app/pets/[petId]/digital-id.jsx`
- `app/pets/[petId]/documents/*`
- `app/pets/[petId]/family-access.jsx`
- `app/premium/index.jsx`
- `app/rewards/index.jsx`

Strateji:

Bu fazda amaç referansa birebir kopya üretmek değil, faz 1-7'de kurulan design system'i bu ekranlara da düzgün uygulamak.

Başarı kriteri:

- ürünün geri kalanı “başka uygulamadan kalmış” gibi görünmemeli
- tüm ikincil ekranlar aynı marka dili içinde hissedilmeli

---

## Faz 9 — Yayın Kalitesi ve Son Parlatma

Amaç:

Tüm ekranlar tamamlandıktan sonra son kalite turunu yapmak.

Kapsam:

- spacing audit
- typography audit
- Türkçe karakter audit
- iOS safe area / keyboard audit
- dark/light contrast kontrolü
- scroll sorunları
- tekrar eden bilgi temizliği
- icon boyut tutarlılığı
- animation polish

Özel kalite kontrolleri:

- `UTF-8` dışı dosya bırakılmayacak
- görünür metinlerde mojibake olmayacak
- input, drawer, modal, tab bar ve topbar iOS'ta tek tek test edilecek
- boş durum ekranları da tasarıma dahil edilecek

Başarı kriteri:

- uygulama yalnızca güzel değil, stabil ve tutarlı görünmeli
- ekranlar arası kalite farkı hissedilmemeli

---

## 9. Faz Sırası Önerisi

Önerilen uygulama sırası:

1. Faz 0 — Audit ve foundation
2. Faz 1 — App shell
3. Faz 2 — Auth
4. Faz 3 — Dashboard
5. Faz 4 — Takvim ve Randevular
6. Faz 5 — Petlerim + Pet Ekle
7. Faz 6 — Pet Profil
8. Faz 7 — Tüm alt form ekranları
9. Faz 8 — Secondary ekranlar
10. Faz 9 — Polish ve release kalite turu

Bu sıra özellikle önemli, çünkü:

- önce iskelet çözülür
- sonra giriş ve ana akış çözülür
- sonra detay ve CRUD formlarına geçilir
- en son genişleyen modüller toparlanır

---

## 10. Her Faz İçin Zorunlu Teslim Standardı

Bir faz tamamlanmış sayılmadan önce şu dört kontrol yapılmalı:

### 10.1 Görsel Kontrol

- referans ile kıyaslama
- spacing / radius / renk / gölge uyumu
- iOS görünüm kontrolü

### 10.2 İşlevsel Kontrol

- route açılıyor mu
- CTA'lar çalışıyor mu
- mevcut veri akışı bozuldu mu

### 10.3 Çoklu Platform Kontrolü

- iOS
- Android
- mümkünse Web smoke test

### 10.4 Metin Kontrolü

- Türkçe karakterler doğru mu
- aynı bilgi iki kere gösteriliyor mu
- hata / boş durum / helper text tutarlı mı

---

## 11. Riskler ve Önleyici Kararlar

## 11.1 En Büyük Risk

UI refactor sırasında layout ile logic'in aynı anda değişmesi.

Önlem:

- her fazda yalnızca sunum katmanı değişecek
- veri fonksiyonları, provider'lar ve route yapısı korunacak

## 11.2 iOS Keyboard ve Safe Area Riski

Önlem:

- ortak `KeyboardSafeScroll` kullanımı
- her form ekranında aynı layout wrapper
- header ve tab bar için sabit safe area politikası

## 11.3 Türkçe Karakter / Encoding Riski

Önlem:

- tüm düzenlemeler UTF-8
- görünür metin taraması faz sonunda yapılacak
- terminal output ile dosya encoding'i karıştırılmayacak

## 11.4 Yarım Kalmış Görsel Geçiş Riski

Önlem:

- ekran ekran gitmek
- bir faz tamamlanmadan diğerine atlamamak
- ortak component katmanını önce kurmak

---

## 12. İlk Uygulama Sprint'i İçin Net Öneri

İlk tasarım kodlama fazına şu sırayla başlamamız en doğru yaklaşım olur:

### Sprint 1

- Faz 0 tamamlanır
- Faz 1 başlatılır

Çıktı:

- design system hazır
- NativeWind + GlueStack wrapper katmanı hazır
- Splash hazır
- topbar hazır
- bottom tab hazır
- drawer hazır

### Sprint 2

- Faz 2 tamamlanır
- Faz 3 başlatılır

Çıktı:

- login / register premium hale gelir
- dashboard referansa yaklaşır

### Sprint 3

- Faz 3 tamamlanır
- Faz 4 başlatılır

Çıktı:

- dashboard oturur
- takvim / randevular görünümü gelir

### Sprint 4

- Faz 5 başlatılır

Çıktı:

- pet listesi ve pet ekleme akışı premium hale gelir

### Sprint 5

- Faz 6 başlatılır

Çıktı:

- pet detay ana gövdesi dönüşür

### Sprint 6+

- Faz 7, Faz 8, Faz 9 kontrollü şekilde ilerler

---

## 13. Sonuç

Bu proje için doğru yaklaşım, tüm ekranları bir anda dönüştürmek değil; önce referanstaki çekirdek ekran dilini kurup sonra bütün uygulamayı o dilin içine almak olacaktır.

Bu yol haritası ile:

- işleyiş korunur
- ekran kaybı yaşanmaz
- iOS sorunları sistematik çözülür
- NativeWind + GlueStack geçişi güvenli olur
- uygulama parça parça değil, tek bir premium ürün gibi görünür

---

## 14. Önerilen Sonraki Adım

Kodlamaya başlarken ilk uygulanacak faz:

**Faz 0 + Faz 1**

Yani sıradaki işimiz:

- design token sistemi
- GlueStack wrapper bileşenleri
- ortak layout iskeleti
- splash
- topbar
- bottom tab
- drawer

Bu temel doğru kurulursa sonraki ekranlar çok daha temiz ve kontrollü ilerler.
