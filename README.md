**Türkçe** / [English](README.en.md)

# Elemental Sandbox

[![Canlı demo · Vercel](https://img.shields.io/badge/Canl%C4%B1%20demo-Vercel-171717?style=for-the-badge&logo=vercel&logoColor=white)](https://elemental-sandbox-three.vercel.app)

`main` dalına yapılan her push, Vercel üzerinden mevcut canlı demo adresine otomatik olarak dağıtılır.

[Proje portföyünü aç ↗](https://egemen-portfoy.vercel.app)

TypeScript ile yazılmış, tarayıcıda çalışan etkileşimli bir parçacık fiziği laboratuvarı. Kumun birikmesini, lavın suyla karşılaştığında taş ve buhar oluşturmasını, elektriğin bir devrede ilerlemesini aynı ızgara üzerinde deneyebilirsin.

![Elemental Sandbox arayüzünde Yanardağ sahnesi](docs/screenshots/yanardag.png)

## Neden yaptık?

Küçük ve anlaşılır hücre kurallarından akış, ısı yayılımı ve zincirleme tepkime gibi davranışların nasıl ortaya çıktığını görselleştirmek istedik. Proje, aynı zamanda **82.944 hücreyi** tarayıcıda işlerken bellek kullanımını denetlemenin ve kare süresini düşük tutmanın pratik bir örneği.

## Neler yapabilirsin?

- **14 elementle çiz.** Kum, su, taş, ahşap, ateş, lav, barut, asit, buz, buhar, duman, metal, elektrik ve bitki.
- **Tepkimeleri gözlemle.** Lav suyu buharlaştırırken taşa dönüşür. Ateş barutu tutuşturur. Patlamanın basınç dalgası hareketli parçacıkları iter ve yakındaki barutu tetikleyebilir. Asit taş, metal ve ahşabı aşındırır. Metal ve su elektrik iletir, bitki suyla büyür.
- **Deneyi duraklat.** Fırça yarıçapını ayarla, silgiyle sahneyi düzenle veya tek kare ilerleyerek tepkimeyi adım adım izle.
- **Sahneyi kaydet.** JSON hücreleri ve simülasyon durumunu saklar. PNG, seçili görüntü modundaki 384 × 216 piksel tuvali dışa aktarır.
- **Isıyı izle.** Termal görünüm sıcaklık alanını ayrı bir renk paletiyle gösterir. Arayüz, FPS ve dolu hücre sayısını canlı günceller.

## Hazır deneyler

| Sahne | Neyi gözlemleyebilirsin? |
| --- | --- |
| **Yanardağ** | Lavın akışını ve soğumasını izle. Kratere su çizerek taş ve buhar oluştur. |
| **Baraj** | Ahşap seti silgiyle açarak suyun boşalmasını ve bitkilere ulaşmasını izle. |
| **Elektrik Devresi** | Metal hatta Elektrik fırçasıyla darbe ver. Yükün metal ve su boyunca yayılmasını izle. |

| Termal kamera | Baraj | Elektrik devresi |
| --- | --- | --- |
| ![Yanardağın sıcaklık haritası](docs/screenshots/termal.png) | ![Su ve ahşap set bulunan Baraj sahnesi](docs/screenshots/baraj.png) | ![Metal ve su yollarından oluşan Elektrik Devresi sahnesi](docs/screenshots/elektrik-devresi.png) |

## Yerelde çalıştır

Node.js **20.19+** veya **22.12+** ve npm gerekir.

```bash
git clone https://github.com/egemenulutas123-wq/elemental-sandbox.git
cd elemental-sandbox
npm ci
npm run dev
```

Vite’ın terminalde gösterdiği adresi tarayıcıda aç. Üretim sürümünü oluşturmak ve yerelde önizlemek için:

```bash
npm run build
npm run preview
```

| Kısayol | İşlem |
| --- | --- |
| `Space` | Duraklat veya oynat |
| `.` | Duraklat ve bir kare ilerlet |
| `T` | Normal ve termal görünüm arasında geçiş yap |

## Motor nasıl çalışıyor?

**TypeScript** simülasyonu ve arayüzü, **Vite** geliştirme sunucusunu ve üretim derlemesini sağlar. Arayüz DOM ve CSS ile oluşturulur. Çizim, tarayıcının **Canvas 2D** API’sini kullanır.

1. Malzeme, ömür, elektrik yükü ve renk varyasyonu `Uint8Array` dizilerinde saklanır. Sıcaklık ve basınç alanları için `Float32Array` kullanılır. Ziyaret işaretleri, hareket eden parçacığın aynı adımda yeniden işlenmesini önler.
2. Sıcaklık dört komşudan hesaplanıp ikinci tampona yazılır. Basınç dalgası, önceki ve mevcut alanı kullanan sönümlü bir dalga güncellemesiyle ilerler. Elektrik yükü de ayrı bir geçişte komşulara aktarılır.
3. Hücreler aşağıdan yukarı taranır. Tanecikler yoğunluğa göre düşer veya yer değiştirir, sıvılar yana yayılır ve gazlar yükselir. Yatay tarama yönü her adımda değişir.
4. Renderer, renk tablolarından seçtiği pikselleri tek bir `ImageData` tamponuna yazar. Hem normal hem termal görünüm aynı tamponu kullanır. Çekirdek adım içinde dizi veya parçacık nesnesi oluşturulmaz.

## Karşılaştığımız sorunlar

| Sorun | Çözüm |
| --- | --- |
| Aynı satırdaki su, lav işlenmeden önce hareket edebiliyordu. | Su ve lav temasını iki taraftan da kontrol ettik. Başlangıçta yan yana olan çiftin taşa ve buhara dönüşmesini test ettik. |
| Elektrik sinyali örnek devrenin su koluna ulaşmadan sönüyordu. | İlk darbenin gücünü ve hücre başına yük kaybını ayarladık, başlangıç darbesini su koluna yaklaştırdık. |
| Sandbox içinden npm kayıt defteri çözümlenemedi. | Bağımlılıkları ağ erişimi olan bir çalıştırmada kurduk, ardından TypeScript ve Vite derlemesini tamamladık. Sürümleri `package-lock.json` ile sabitledik. |

## Performans ve doğrulama

İlk tarayıcı kontrolünde **60 FPS** ölçüldü. 82.944 hücrenin kum veya suyla doldurulduğu ayrı Node.js ölçümünde 600 adımın ortalaması **10,28 ms/adım** oldu. Bu ikinci ölçüm yalnızca fizik adımını kapsar. Sonuçlar cihaz, tarayıcı ve sahnenin içeriğiyle değişebilir.

TypeScript tür denetimi ve Vite üretim derlemesi geçti. Çekirdek kontrolleri lav-su tepkimesini, basınç dalgasını, asidi, elektrik iletimini, bitki büyümesini ve JSON durumunu kapsadı. Chrome kontrolünde çizim, kare ilerletme, termal mod, sahne seçimi, dar ekran yerleşimi ve JSON/PNG indirmeleri doğrulandı.

## Klasör yapısı

```text
elemental-sandbox/
├── docs/screenshots/   # README’deki gerçek uygulama görüntüleri
├── src/
│   ├── engine.ts       # Malzemeler, fizik kuralları ve durum tamponları
│   ├── renderer.ts     # Canvas piksel tamponu ve termal renk tablosu
│   ├── scenes.ts      # Yanardağ, Baraj ve Elektrik Devresi
│   ├── main.ts        # Arayüz, fırça, kare döngüsü ve dışa aktarma
│   └── style.css      # Yerleşim ve görsel stiller
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
└── vite.config.ts
```
