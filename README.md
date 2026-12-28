# GetDhikr

Sesinizle veya tesbihe dokunarak zikir sayın. Hesap gerekmez. Bu sürüm GitHub Pages kök adresi için hazırlanmış bir Vite uygulamasıdır.

## Çalıştırma

Node.js 24 ve npm gerekir.

```sh
npm ci
npm run dev
npm run lint
npm test
npm run build
npx playwright install chromium
npm run e2e
npm run preview
```

Kurulu Chromium kullanmak için `CHROME=/usr/bin/chromium npm run e2e` çalıştırın. Mikrofon ve servis çalışanı için HTTPS veya localhost kullanın. Kaynak index.html dosyasını doğrudan açmak yerine derlenmiş dist dizinini sunun.

## Kullanım

1. Zikir adına dokunup bir ifade veya sıralama seçin. Hedef düğmesi tekrar sayısını değiştirir. Sıralamalar kendi hedeflerini kullanır.
2. Ayarlar altında ses tanıma dilini seçin. Türkçe ve Arapça seçeneklerini mikrofon testiyle deneyebilirsiniz. Testte üç defa Sübhanallah söyleyin. Gerçek sayaç değişmez.
3. Sesle say düğmesiyle dinlemeyi başlatın. Tarayıcının iznini onaylayın. Karma modda tesbihe dokunarak eksik tekrar ekleyebilirsiniz. Geri al son işlemi düzeltir. Sıfırla geçmişi silmez.
4. Ekran değiştirme veya sekmeyi gizleme dinlemeyi durdurur. Odak modu için genişletme simgesini kullanın. Ekranı açık tutma cihaz iznine bağlıdır.
5. Tarayıcı menüsünden ana ekrana ekleyebilirsiniz. İlk başarılı yüklemeden sonra manuel sayaç, ayarlar, kütüphane ve geçmiş çevrimdışı çalışır. Yeni sürüm eski sekmeler kapandıktan sonra devreye girer.

## Yerel yapay zekâ ile sayım

HTTPS üzerinden `/#ai` adresini açın veya Ayarlar → **Yerel yapay zekâ ile say** seçeneğine dokunun. Başlatıp mikrofon izni verin. **Yapay zekâ dinliyor** mesajını bekleyin. Her tekrardan sonra bir saniye durun. İlk tekrar da sayılır. Bu seçim sonraki kullanımlar için hatırlanır.

- Silero VAD konuşma ile sessizliği ayırır. Aynı nefeste durmadan söylenen birkaç tekrar tek sayılabilir. Diğer kişilerin konuşmaları da sayılabilir. Belirli bir zikrin sesine göre filtreleme için **Sesimi öğret** modunu seçin.
- İlk çalıştırmada model ve ONNX Runtime Web aynı siteden yüklenir (toplam yaklaşık 13 MB). Mikrofon sesi cihazda işlenir. API anahtarı, hesap veya harici konuşma servisi gerekmez.
- GitHub Pages sürümü bu dosyaları kullanım sırasında önbelleğe alır. Önbellek silinirse internet bağlantısıyla tekrar açın. Tek dosyalık `GetDhikr.html` sürümünde model bulunmaz.
- Model [Silero VAD v6.2](https://github.com/snakers4/silero-vad/blob/v6.2/src/silero_vad/data/silero_vad_16k_op15.onnx) dosyasının aynısıdır. Depodaki yolu `public/ai-v1/silero.onnx` ve SHA-256 değeri `7ed98ddbad84ccac4cd0aeb3099049280713df825c610a8ed34543318f1b2c49`. `npm run dev` ve `npm run build` çalıştırma dosyalarını kurulu [ONNX Runtime Web](https://github.com/microsoft/onnxruntime/tree/v1.22.0/js/web) paketinden kopyalar. Her iki lisans da model dizinindedir. Model veya çalışma ortamı değiştiğinde önbellek ve dizin sürümünü birlikte artırın.

## Tanıma ve mahremiyet

speech.js Web Speech API kullanır. iPhone ve iPad’de tarayıcı tanıması mikrofonu tek başına kullanır. Diğer cihazlarda Web Audio API ayrı bir akışta ses seviyesi gösterir. Gürültü azaltma isteğinin tanıma motoruna uygulanması garanti edilemez. Tarayıcı, sesi kendi çevrimiçi tanıma servisine gönderebilir. GetDhikr ses veya konuşma dökümü kaydetmez. Uygulama konuşmacı kimliği doğrulamaz.

Destek varsa ayarlardan tarayıcı dil paketini kurup yalnızca cihazda işlemeyi açabilirsiniz. Bu mod çevrimiçi motora kendiliğinden geçmez. Paket boyutu ve kaldırma tarayıcının denetimindedir. Bağımsız Whisper veya Vosk paketi yoktur. Tanıma kullanılamazsa karma veya dokunma modunu seçin.

recognition.ts kesinleşmiş sonuçları oturumdaki sıra numarasına göre bir kez işler. Eşleşmeler tam kelime dizileri üzerinden yapılır. Geçici dökümler kaydedilmez. Tarayıcı aynı sesi ayrı kesin sonuçlar halinde döndürürse fazladan sayım olabilir. Benzer telaffuzlar, ortam konuşmaları ve hızlı tekrarlar sonucu etkiler. Tarayıcı testlerinde tanıma olayları simüle edilir. Gerçek cihaz doğruluğu için sessiz ve gürültülü ortamlarda bilinen sayıda tekrar, eksik ve fazla sayım, gecikme ve uzun oturumların ayrıca ölçülmesi gerekir.

## Veriler

Tercihler ve mevcut sayaçlar localStorage içinde getdhikr-v2 anahtarıyla tutulur. İlk geçişte zikirmatik anahtarından altı eski sayaç alınır. Eski sayılar günlük istatistiğe eklenmez. Günlük sayımlar ve hedefler IndexedDB içindedir. Aktif süre bir dakikadan kısa ardışık sayım aralıklarından tahmin edilir. Geçmiş günlük toplamlardır. CSV tarih, kimlik, dokunma ve sesli sayıları içerir. JSON yedek tüm kayıtları taşır. Yedek yüklemek mevcut kayıtları değiştirir. Tarayıcı verilerini silmeden önce yedek alın.

## Katkı

- library.js içinde yeni bir satırı sona ekleyin. Kalıcı kimlikler için mevcut sırayı koruyun. Alanlar okunuş, Arapça, Türkçe anlam, İngilizce anlam, dik çizgiyle ayrılmış varyantlar ve varsa ayet numarasıdır. Kaynak ve dil kontrolü yapın. Kategoriler örnek listelerdir. Sayısal hedefler kişisel tercihtir.
- languages.js temel sayaç ve gezinmeyi 55 dilde sunar. locales.js eski çevirileri korur. words.js ek ekranları Türkçe, İngilizce ve Arapça içerir. Diğer dillerde İngilizce geri dönüş ve uyumlu cihazlarda isteğe bağlı tarayıcı çevirisi vardır. Çeviri yalnızca sabit arayüz ifadelerini işler. RTL dilleri için app.js içindeki yön seçimini güncelleyin.
- Değişikliklerle birlikte tests altına test ekleyin. Lucide simge lisansı public/lucide.txt içindedir. Bağımlılık lisansları kendi paketlerinde bulunur.

## Yayın

GitHub depo ayarlarında Pages kaynağı olarak GitHub Actions seçilmelidir. main dalına gönderim veya manuel workflow çalıştırması testlerden sonra dist içeriğini yayımlar. Kök dizinden doğrudan dal yayını kaynak uygulamayı derlemez. Statik bir sunucuya elle kurarken dist içeriğini kök dizine koyun. Anahtar veya kişisel erişim belirteci koda eklenmemelidir.

## Tarayıcı konuşma tanımadığında

iPhone ve iPad’de ilk kullanımda mikrofon düğmesi **Sesimi öğret** ekranını açar. Diğer cihazlarda ana sayfaya `/#voice` ile girin veya Ayarlar menüsünden **Sesimi öğret** seçeneğini açın. Sayıma başlamak için düğmeye dokunun. Bu mod mikrofon izni ve güvenli bir adres gerektirir. AudioWorklet yüklenemezse tarayıcı destekliyorsa ScriptProcessorNode kullanılır. Web Speech API, dil paketi veya çevrimiçi bir tanıma hizmeti gerekmez.

Her zikir için ilk üç söyleyiş örnektir. Her söyleyişten sonra bir saniye bekleyin. Hazır mesajından sonra tekrarlar sayılır. Mikrofon testi ekranında örneklerden sonra üç tekrar daha yapın. Test gerçek sayacı değiştirmez. Yeni bir zikre geçerseniz o zikri de öğretin.

Deneysel eşleştirme, 20 ms ses karelerinin frekans dağılımlarını dinamik zaman bükme yöntemiyle karşılaştırır. Sözcükleri veya konuşmacının kimliğini doğrulamaz. Birbirine benzer sesler, arka plan gürültüsü, uzun ifadeler ve duraksamadan yapılan tekrarlar hataya neden olabilir. Yaklaşık 10 saniyeden uzun bir söyleyiş desteklenmez. Ham ses diske yazılmaz. Öğrenilen örneklerin sayısal özellikleri sadece sekme belleğinde kalır. Ayarlardan temizleyin veya sayfayı yenileyin. Tarayıcı tanımasına geri dönmek için Ayarlar menüsünü kullanın.

Testler eSpeak ile önceden üretilmiş, kişisel veri içermeyen Türkçe ses örneklerini tests/fixtures/speech.json.gz dosyasından okur. Playwright farklı hızlarda yapay Türkçe konuşmayı Web Audio akışına gönderir. Fiziksel mikrofon gerekmez.

## Windows 10 ve 11

Web sürümünde HTTPS kullanın. Uygulamayı yerel sunucu kurmadan denemek için derlemeden çıkan `dist/GetDhikr.html` dosyasını bilgisayara kaydedip Chrome veya Edge ile açın. Sesimi öğret modunda işleme cihazda yapılır. Tarayıcıdan mikrofon izni verin ve açılır giriş listesinden doğru mikrofonu seçin. Stereo Mix sistemin oynattığı sesi alabilir.

Windows 11 ayarlarında Gizlilik ve güvenlik → Mikrofon, Windows 10 ayarlarında Gizlilik → Mikrofon altında cihazın ve masaüstü uygulamalarının erişimini kontrol edin. Ses düzeyi görünmüyorsa Sistem → Ses → Giriş bölümünden mikrofonu test edin. Kurumsal cihazlarda izinler yönetici tarafından kısıtlanabilir.

Yerel dosya açıldığında güncelleme ve PWA kurulumu yapılmaz. Dosyayı taşımak, yeniden adlandırmak veya farklı tarayıcı kullanmak geçmişin görünmemesine yol açabilir. Önce JSON yedeği alın.

GitHub Actions Windows koşucusunda Chrome ve Edge için ayrı testler tanımlıdır. Testler yapay ses akışı, tarayıcının sanal giriş cihazı ve izin hatalarını kapsar. Fiziksel mikrofon performansı ayrıca sınanmalıdır.

## Tesbih görünümü

Sayıya veya boncuklara dokunarak sayabilirsiniz. Altın boncuklar seçilen hedefteki ilerlemeyi gösterir. Varsayılan 33 hedefinde her tekrar bir boncuğu renklendirir. Farklı hedeflerde aynı dizi oransal ilerler. Dar ekranlarda tesbihin etkin boncuğu çevreleyen bölümü görünür. Odak modu manzarayı gizler. Kütüphane ve ilk kullanım rehberi menülerden açılabilir.
