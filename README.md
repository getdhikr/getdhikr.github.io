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
2. Ses tanıma dili Arapçadır. Ayarlar → Mikrofon testi ile deneyebilirsiniz. Testte üç defa Sübhanallah söyleyin. Gerçek sayaç değişmez.
3. Sesle say düğmesiyle dinlemeyi başlatın. Tarayıcının iznini onaylayın. Karma modda tesbihe dokunarak eksik tekrar ekleyebilirsiniz. Geri al son işlemi düzeltir. Sıfırla geçmişi silmez.
4. Ekran değiştirme veya sekmeyi gizleme dinlemeyi durdurur. Odak modu için genişletme simgesini kullanın. Ekranı açık tutma cihaz iznine bağlıdır.
5. Tarayıcı menüsünden ana ekrana ekleyebilirsiniz. İlk başarılı yüklemeden sonra manuel sayaç, ayarlar, kütüphane ve geçmiş çevrimdışı çalışır. Yeni sürüm eski sekmeler kapandıktan sonra devreye girer.

## NVIDIA ile yerel sesli sayım

**Sesle say** düğmesine dokunun ve tarayıcı isterse mikrofon izni verin. İlk kullanımda yaklaşık 143 MB otomatik indirilir. `/#voice` bağlantısı doğrudan bu düğmeye odaklanır. **Dinleniyor** mesajından sonra seçili zikri Arapça söyleyin. Tekrarlar arasında bir saniye bekleyin. Ayarlardan algılanan metni görüntüleyebilirsiniz. Kendi zikrinizi eklerken Arapça metni veya Arapça sesli ifadeyi girin.

Tek tanıma motoru [NVIDIA FastConformer Hybrid Large Arabic PCD v1.0](https://huggingface.co/nvidia/stt_ar_fastconformer_hybrid_large_pcd_v1.0) modelidir. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ile lisanslanmıştır. [OpenVoiceOS ONNX aktarımı](https://huggingface.co/OpenVoiceOS-Model-Exports/stt_ar_fastconformer_hybrid_large_pcd_v1.0_onnx/tree/c5f78db4d5a8da706ab74cad73481c18b8d736b9) içindeki `model.int8.onnx` ve `vocab.txt` kullanılır. Atıf ve değişiklikler `public/nvidia-v1/NOTICE.txt` içindedir.

- Mikrofon sesi 16 kHz tek kanala dönüştürülür. Web Worker 80 log-mel özelliği çıkarır ve ONNX Runtime Web ile WASM üzerinde CTC çıktısını çözer. Ses ve metin sunucuya gönderilmez veya kalıcı olarak saklanmaz. API anahtarı gerekmez.
- Sessizlik yalnızca ses bölümlerinin sınırlarını belirler. Sayaç seçilen ifadeyle eşleşen metinleri sayar. Konuşmacıyı ayırt etmez. Gürültü, telaffuz veya 12 saniyeden uzun kesintisiz konuşma eksik ya da fazla sayıma neden olabilir.
- GitHub Pages sürümünde servis çalışanı modeli ilk kullanımda önbelleğe alır. Önbellek silindiyse yeniden indirmek gerekir. İndirme veya model başlatma başarısız olursa mikrofon kapanır. Dokunarak saymaya devam edebilirsiniz.
- `npm run dev` ve `npm run build` WASM dosyalarını kurulu paketten kopyalar. Model GitHub dosya sınırları için üç parça halinde depodadır. Modeli tekrar üretmek için yukarıdaki sabit sürümden özgün dosyayı indirin. Python ortamında `onnx==1.20.1` ile `python3 convert-model.py model.int8.onnx` çalıştırın. Betik kaynak dosyayı doğrular ve 57 ConvInteger işlemini DequantizeLinear ile Conv kullanarak değiştirir. Model veya çalışma dosyalarını güncellerken önbellek sürümünü de değiştirin.
- Chromium testi yapay sesle farklı ifadelerin ayrımını, tekrar sayısını, mikrofonun kapanmasını ve çevrimdışı başlatmayı denetler. Fiziksel cihazda doğruluk konuşmacıya ve ortama göre değişir.

## Veriler

Tercihler ve mevcut sayaçlar localStorage içinde getdhikr-v2 anahtarıyla tutulur. İlk geçişte zikirmatik anahtarından altı eski sayaç alınır. Eski sayılar günlük istatistiğe eklenmez. Günlük sayımlar ve hedefler IndexedDB içindedir. Aktif süre bir dakikadan kısa ardışık sayım aralıklarından tahmin edilir. Geçmiş günlük toplamlardır. CSV tarih, kimlik, dokunma ve sesli sayıları içerir. JSON yedek tüm kayıtları taşır. Yedek yüklemek mevcut kayıtları değiştirir. Tarayıcı verilerini silmeden önce yedek alın.

## Android uygulaması

Android sürümü aynı kodu Capacitor ile paketler. Model uygulamanın içindedir ve internet gerektirmez. Android'e özgü kod native.js ve android/ içindedir. Derleme ve mağaza bilgileri store/PLAY.md dosyasındadır.

## Katkı

- library.js içinde yeni bir satırı sona ekleyin. Kalıcı kimlikler için mevcut sırayı koruyun. Alanlar okunuş, Arapça, Türkçe anlam, İngilizce anlam, dik çizgiyle ayrılmış varyantlar ve varsa ayet numarası ve seçildiğinde uygulanacak hedeftir. Kaynak ve dil kontrolü yapın. Kategoriler örnek listelerdir. Sayısal hedefler kişisel tercihtir.
- languages.js temel sayaç ve gezinmeyi 55 dilde sunar. locales.js eski çevirileri korur. words.js ek ekranları Türkçe, İngilizce ve Arapça içerir. Diğer dillerde İngilizce geri dönüş ve uyumlu cihazlarda isteğe bağlı tarayıcı çevirisi vardır. Çeviri yalnızca sabit arayüz ifadelerini işler. RTL dilleri için app.js içindeki yön seçimini güncelleyin.
- Değişikliklerle birlikte tests altına test ekleyin. Lucide simge lisansı public/lucide.txt içindedir. Bağımlılık lisansları kendi paketlerinde bulunur.

## Yayın

GitHub depo ayarlarında Pages kaynağı olarak GitHub Actions seçilmelidir. main dalına gönderim veya manuel workflow çalıştırması testlerden sonra dist içeriğini yayımlar. Kök dizinden doğrudan dal yayını kaynak uygulamayı derlemez. Statik bir sunucuya elle kurarken dist içeriğini kök dizine koyun. Anahtar veya kişisel erişim belirteci koda eklenmemelidir.

## Windows 10 ve 11

Sesli sayım için HTTPS veya localhost üzerinden web sürümünü açın. Tek dosyalık `dist/GetDhikr.html` yalnızca manuel sayım sunar ve sesli sayım için web sürümüne bağlantı verir.

Windows 11 ayarlarında Gizlilik ve güvenlik → Mikrofon, Windows 10 ayarlarında Gizlilik → Mikrofon altında cihazın ve masaüstü uygulamalarının erişimini kontrol edin. Ses düzeyi görünmüyorsa Sistem → Ses → Giriş bölümünden mikrofonu test edin. Kurumsal cihazlarda izinler yönetici tarafından kısıtlanabilir.

Yerel dosya açıldığında güncelleme ve PWA kurulumu yapılmaz. Dosyayı taşımak, yeniden adlandırmak veya farklı tarayıcı kullanmak geçmişin görünmemesine yol açabilir. Önce JSON yedeği alın.

GitHub Actions Windows koşucusunda Chrome ve Edge için ayrı testler tanımlıdır. Testler yapay ses akışı, tarayıcının sanal giriş cihazı ve izin hatalarını kapsar. Fiziksel mikrofon performansı ayrıca sınanmalıdır.

## Tesbih görünümü

Sayıya veya boncuklara dokunarak sayabilirsiniz. Altın boncuklar seçilen hedefteki ilerlemeyi gösterir. Varsayılan 33 hedefinde her tekrar bir boncuğu renklendirir. Farklı hedeflerde aynı dizi oransal ilerler. Dar ekranlarda tesbihin etkin boncuğu çevreleyen bölümü görünür. Odak modu manzarayı gizler. Kütüphane ve ilk kullanım rehberi menülerden açılabilir.
