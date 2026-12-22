# Kona Türkçe Yama 1.0

**Windows · Steam · Kona 3.2.6** · [Türkçe yamayı indir (ZIP)](https://github.com/silentchords/kona-turkce-yama-v1/archive/refs/heads/main.zip)

## Neler değişiyor?

Menüler, altyazılar, envanter, günlükler, belgeler ve nesnelerle etkileşime girince çıkan yazılar Türkçe oluyor. **İ, ı, Ğ, ğ, Ş, ş** harflerinin görünümü düzeliyor. Seslendirme değişmiyor.

<sub>Türkçe çeviriyi ChatGPT hazırladı. Proje sahibinin belirttiği model GPT 6.3 Astra.</sub>

## Nasıl kurulur?

**1. Yamayı indir ve aç.** Oyunu kapat. Yukarıdaki bağlantıdan yamayı indir. İndirdiğin ZIP dosyasına sağ tıkla ve **Tümünü ayıkla** seçeneğine bas. İçinde `yama.cjs` ve `turkce.json` olan klasörü aç. Burası **yama klasörü**. Açık kalsın.

**2. Oyun dosyasını bul.** Steam’de **Kütüphane** bölümünü aç. **Kona**’ya sağ tıkla ve **Yönet → Yerel dosyalara göz at** seçeneğine bas. Açılan pencerede `Kona_Data` klasörüne gir.

**3. Orijinal dosyayı kopyala.** `Kona_Data` içindeki `data.unity3d` dosyasına sağ tıkla ve **Kopyala**’yı seç. **Yama klasörüne** dön, boş bir yere sağ tıkla ve **Yapıştır**’ı seç. Bu kopya senin yedeğin.

**4. Türkçe dosyayı hazırla.** Bilgisayarında Node.js yoksa [Node.js sitesinden](https://nodejs.org/tr/download) Windows için **LTS** sürümünü indirip kur. Yama klasörünün üst kısmındaki adres çubuğuna tıkla, **Ctrl + A** ile adresi seç, `cmd` yaz ve **Enter**’a bas. Açılan pencereye aşağıdaki satırı aynen yapıştırıp **Enter**’a bas.

```text
node yama.cjs data.unity3d
```

**5. Türkçe dosyayı oyuna kopyala.** Yalnızca **“Doğrulama başarılı”** yazısını gördüğünde devam et. Yama klasöründe oluşan **`Turkce`** klasörünü aç. İçindeki `data.unity3d` dosyasını kopyala. Steam’den açtığın **`Kona_Data`** klasörüne yapıştır ve **Hedefteki dosyayı değiştir** seçeneğine bas.

**6. Oyunu aç.** Ayarlardan metin dilini **English** seç ve altyazıları aç. English seçiliyken yazılar Türkçe görünür.
