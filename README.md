# Kona Türkçe Yama 1.0

**Windows · Steam · Kona 3.2.6**  |  [Yamayı ZIP olarak indir](https://github.com/silentchords/kona-turkce-yama-v1/archive/refs/heads/main.zip)

Kona’yı Türkçe oynamak için hazırlanan bu topluluk yaması, İngilizce metin seçeneğini Türkçeye çevirir. Oyunun kurulu bir kopyası gerekir. Yama çevrimdışı çalışır ve orijinal dosyayı değiştirmeden ayrı bir kopya oluşturur.

## Neler Türkçe?

- Menüler, envanter, ipuçları ve oyun içi başarım metinleri
- İngilizce ve Fransızca seslendirmeler için ayrı Türkçe altyazılar
- Günlükler, belgeler ve nesnelerle etkileşime girince beliren yazılar

Araç, 4.734 metin kaydını değiştirir. **Ğ ğ İ ı Ş ş** karakterlerini oyunun kendi yazı tiplerinden üretir. Seslendirmeler, görsellerin içine basılmış yazılar ve Steam arayüzü değişmez.

## Kurulum

1. Kona’yı kapat. [Node.js](https://nodejs.org/) 22 veya daha yeni bir sürümün kurulu olduğundan emin ol. Ek paket kurman gerekmez. Yama ve yedek için toplam 3 GB boş alan ayır.
2. Yukarıdaki ZIP dosyasını indir ve oyun klasörünün dışında yazma iznin olan bir klasöre çıkar.
3. Steam’de Kona’ya sağ tıkla. **Yönet → Yerel dosyalara göz at** yolunu izle. Açılan klasördeki `Kona_Data` klasörünü bul.
4. ZIP’ten çıkardığın `yama.cjs` dosyasının bulunduğu klasörde sağ tıklayıp **Terminalde Aç** seçeneğini kullan. Aşağıdaki komutta örnek yolu kendi `Kona_Data` klasörünün yoluyla değiştir. Yolu tırnak içinde tut.

   ```powershell
   node .\yama.cjs "C:\Oyunlar\Kona\Kona_Data"
   ```

5. **Doğrulama başarılı** mesajını bekle. Bu mesajı görmediysen çıktıyı kullanma.
6. Oyunun `Kona_Data` klasöründeki mevcut `data.unity3d` dosyasını güvenli bir yere yedekle. Önceki yedekleri koru. Ardından yama klasöründeki `Turkce\data.unity3d` dosyasını `Kona_Data` içine kopyalayıp mevcut dosyayla değiştir.
7. Oyunu Steam’den başlat. Metin dilini **English** seç ve altyazıları aç.

İlk bölümde piknik masasıyla etkileşime girerek çeviriyi kontrol edebilirsin.

> Bu yol ne kadar sık kapanıyor ki girişine iki piknik masası koymuşlar?

## Geri alma ve sorun giderme

- **Geri dönmek için** oyunu kapat ve yedeğini `Kona_Data\data.unity3d` adıyla geri koy. Yedeğin yoksa Steam’in oyun dosyalarını doğrulama özelliğini kullanabilirsin. Bu işlem diğer modları da etkileyebilir.
- **Desteklenmeyen dosya** uyarısında araç durur. Desteklenen girdiler Steam Windows 3.2.6’nın özgün dosyası ile bu projenin 0.2 ve 0.3 sürümleridir. Steam güncellemesi dosyayı değiştirmiş olabilir.
- **Mevcut çıktı** uyarısında daha önce oluşturulan `Turkce` klasörünü başka bir yere taşı. Araç var olan dosyanın üzerine yazmaz.
- Oyun açılmazsa yedeği geri yükle. Sorun bildirirken hata mesajını ve sürümü yaz. Kişisel klasör yollarını, kayıt dosyalarını ve oyun arşivlerini paylaşma.

## Kaynak kodu ve doğrulama

`yama.cjs` yalnızca Node.js’in yerleşik modüllerini kullanır. Ağ bağlantısı kurmaz. `turkce.json` değişen metinleri sıra numarasıyla tutar ve hikâye ayrıntıları içerir. Araç, yerel UnityFS arşivinin SHA-256 değerini kontrol eder, metinleri ve yazı tiplerini işler, ardından yeni dosyayı tekrar doğrular.

| Dosya | SHA-256 |
| --- | --- |
| Steam 3.2.6 özgün girdi | `f7d30ded91a2790a409a59eec37520f3d229dd843b4b0e2838ec2f42a34381ca` |
| Türkçe 1.0 çıktısı | `03adf166b9f2317887140a0cf82a8359bfb249e5e9013f4662bc33987fe5ea8f` |

Çeviri önerilerinde ilgili kayıt numarasını ve sahneyi belirt. Biçim etiketlerini ve yer tutucuları koru. Çeviri değişiklikleri yeni bir çıktı özeti gerektirir. Bu sürüm yalnızca yukarıdaki Türkçe 1.0 çıktısını onaylar.

## Emeği geçenler ve lisans

Türkçe çeviriyi ChatGPT hazırladı. Proje sahibinin belirttiği modele göre arşiv yapısını ve Türkçe karakter sorunlarını **GPT 6.3 Astra** ile çözümledik. Proje sahibi yamayı oyun içinde deneyip geri bildirim sağladı.

Bu, resmî olmayan bir topluluk projesidir. Yama aracının kaynak kodu [MIT lisansı](LICENSE) ile paylaşılır. Oyun, oyun metinleri ve yazı tipleri üzerindeki haklar ilgili hak sahiplerine aittir. Depoda oyun arşivi veya özgün yazı tipi dosyaları bulunmaz.
