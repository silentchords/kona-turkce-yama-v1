# Kona Türkçe Yama 1.0

**Windows · Steam · Kona 3.2.6** · [Türkçe yamayı indir (ZIP)](https://github.com/silentchords/kona-turkce-yama-v1/archive/refs/heads/main.zip)

## Neler değişiyor?

Menüler, altyazılar, envanter, günlükler, belgeler ve nesnelerle etkileşime girince çıkan yazılar Türkçe oluyor. **İ, ı, Ğ, ğ, Ş, ş** harflerinin görünümü düzeliyor. Seslendirme değişmiyor.

<sub>Türkçe çeviriyi ChatGPT hazırladı. Proje sahibinin belirttiği model GPT 6.3 Astra.</sub>

## Yama nasıl çalışıyor?

`data.unity3d` oyunun kendi içeriğini de taşıdığı için ZIP’e eklenmedi. İndirdiğin pakette Türkçe metinler (`turkce.json`) ve bunları oyuna uygulayan bir program (`yama.cjs`) var. **Node.js bu programı çalıştırır. Kod düzenlemen veya dosya adı değiştirmen gerekmez.**

Programa oyunun `Kona_Data` klasörünü gösterdiğinde içindeki `data.unity3d` dosyasını okur. Metinleri ve yazı tiplerini otomatik olarak düzenleyip **ayrı bir Türkçe kopya** oluşturur. Oyun dosyan ancak son adımda bu kopyayı yerine koyduğunda değişir.

## Nasıl kurulur?

### 1. Yamayı hazırla

- Oyunu kapat. Bilgisayarında Node.js yoksa [Windows için Node.js LTS sürümünü](https://nodejs.org/tr/download) indirip kur.
- [Yamayı indir](https://github.com/silentchords/kona-turkce-yama-v1/archive/refs/heads/main.zip). ZIP dosyasına sağ tıkla ve **Tümünü ayıkla** seçeneğini kullan.
- `yama.cjs` ve `turkce.json` dosyalarının bulunduğu klasörü aç. Burası **yama klasörü**. Pencereyi açık bırak.

### 2. Oyun dosyanı yedekle

Steam’de **Kütüphane → Kona’ya sağ tık → Yönet → Yerel dosyalara göz at** yolunu izle. `Kona_Data` klasörünü aç. İçindeki `data.unity3d` dosyasını masaüstünde oluşturacağın **Kona Yedek** klasörüne kopyala.

### 3. Programa oyunun yerini göster

1. **Yama klasörüne** dön. Üstte klasörün adresinin yazdığı yere tıkla, `cmd` yaz ve **Enter**’a bas.
2. Açılan pencereye `node yama.cjs` yaz. Sonuna **bir boşluk** koy. Henüz Enter’a basma.
3. Steam’den açtığın pencereye dön. Bir klasör geri git. **Shift** tuşunu basılı tutarak `Kona_Data` klasörüne sağ tıkla ve **Yol olarak kopyala** seçeneğini seç.
4. Komut penceresine dön. **Ctrl + V** ile yolu yapıştır ve **Enter**’a bas.

**Örnek** · Klasör yolu bilgisayarına göre değişir.

```text
node yama.cjs "C:\Oyunlar\Kona\Kona_Data"
```

### 4. Türkçe dosyayı oyuna kopyala

**“Doğrulama başarılı” mesajını görmeden devam etme.**

- **Yama klasöründe** oluşan `Turkce` klasörünü aç. İçindeki **`data.unity3d`** dosyasını kopyala.
- **Oyunun `Kona_Data` klasörüne** yapıştır ve **Hedefteki dosyayı değiştir** seçeneğine bas.
- Oyunu aç. Metin dilini **English** seç ve altyazıları aç. Yama İngilizce seçeneğini Türkçeye çevirir.
