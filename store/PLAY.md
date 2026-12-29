# Google Play kaydı

Paket adı: `io.github.getdhikr` (ilk yüklemeden sonra değiştirilemez)

## Mağaza girişi (Türkçe)

**Uygulama adı:** GetDhikr: Sesli Zikirmatik

**Kısa açıklama:** Zikrinizi sesle veya dokunarak sayın. Ücretsiz, reklamsız ve çevrimdışı.

**Tam açıklama:**

GetDhikr, zikrinizi siz söyledikçe sayan dijital zikirmatiktir. Mikrofonu açın, seçtiğiniz zikri Arapça söyleyin, tekrarlar arasında kısa bir ara verin. Dilerseniz tesbihe dokunarak da sayabilirsiniz.

• Cihazda çalışan yapay zekâ ile sesli sayım
• İnternetsiz kullanım
• Arapça yazılışı ve anlamıyla hazır zikirler
• 100'lük zikirler ve namaz sonrası tesbihatı
• Kendi zikrinizi ve sıralamanızı ekleme
• Hedef, günlük geçmiş ve yedekleme
• Açık ve koyu temalar

Sesiniz telefonunuzdan çıkmaz, kaydedilmez. Hesap, reklam ve izleme yoktur.

Sesli sayım gürültüden ve telaffuzdan etkilenebilir. Eksik veya fazla sayımı dokunarak ya da Geri al ile düzeltebilirsiniz.

**Kategori:** Yaşam Tarzı

**Görseller:** `icon-512.png`, `tr/feature-1024x500.png`, `tr/1…4-*.png`

## Uygulama içeriği formları

| Form | Yanıt |
| --- | --- |
| Gizlilik politikası | https://getdhikr.github.io/privacy.html |
| Reklamlar | Hayır |
| Uygulama erişimi | Tüm işlevler özel erişim olmadan kullanılabilir |
| Hedef kitle | 13 yaş ve üzeri |
| Veri güvenliği | Veri toplanmıyor ve paylaşılmıyor. Ses yalnızca cihazda işlenir |
| Resmî kurum, finans, sağlık, haber | Hayır |
| İçerik derecelendirmesi | Anketi doldurun. Şiddet, kumar, kullanıcılar arası iletişim yok |

## Yeni sürüm

1. `android/app/build.gradle` içinde `versionCode` değerini artırın.
2. `npm run android`
3. `cd android && ./gradlew bundleRelease` (JDK 21 ve Android SDK gerekir)
4. `android/app/build/outputs/bundle/release/app-release.aab` dosyasını yükleyin.

İmza anahtarı depo dışındadır: `~/getdhikr-imza/`. Depoya eklemeyin.
