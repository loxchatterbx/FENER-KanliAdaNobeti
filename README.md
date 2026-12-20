# FENER — Kanlı Ada Nöbeti

Karanlık, fırtınalı bir adada geçen, tek sayfalık web tabanlı korku **clicker** oyunu. Bağımlılık yoktur; tarayıcıda doğrudan açılır.

> 1874. Kanlı Ada’nın feneri sönmek üzere. Sis her gece yükseliyor ve denizden gelenler ışığa doğru yürüyor. Yedi gece boyunca kandili ayakta tut; şafak sökene kadar fitili körükle, gölgeleri ışınla.

**Canlı oyna:** <https://loxchatterbx.github.io/FENER-KanliAdaNobeti/>

## Nasıl oynanır?

1. **Fitili körükle:** Fenere tıkla (veya `Boşluk`). Her dokunuş **Kor** kazandırır ve **Işık**’ı yükseltir. Peş peşe tıklamak **Alevci** çarpanını büyütür.
2. **Gölgeleri ışınla:** Karanlıktan yaklaşan silüetlere tıkla. Kandile ulaşırlarsa Işık’ı emerler. Fısıldayan yaşadıkça ışığı emer; İkiz ölünce ikiye ayrılır; Kaptan öfkelendikçe yanına sürünen çağırır.
3. **Atölyeyi kullan:** Korlarını **Bakım Defteri**’ndeki yükseltmelere harca. Kalan Kor, defterin sağ üstünde de yazar; gece sonu ekranı açıkken bakiyeni oradan görürsün. Işık sıfıra düşerse karanlık içeri sızar. Yedi geceyi de atlatırsan şafağı görürsün.

İpucu: Işık azaldığında nabız hızlanır. Fenere tıklarken gölgeleri de takip et; ışınını boşa harcama.

### Kontroller

| Girdi | İşlev |
| --- | --- |
| Fenerin üzerine tıkla / `Boşluk` | Fitili körükle |
| Gölgeye tıkla | Işınla |
| `1` – `7` | İlgili yükseltmeyi satın al |
| `Esc` / `P` | Duraklat / devam et / açık pencereyi kapat |
| Sağ üstteki ses simgesi | Sesi aç / kapat |

Dokunmatik ekranlarda tıklama doğrudan çalışır.

## Özellikler

- **7 gece, 6 düşman türü (biri final patronu):** Boğulmuş, Sürünen, Fısıldayan, Kör Denizci, İkiz ve Boğulan Kaptan.
- **7 yükseltme:** Kalın Fitil, Pirinç Mercek, Ziftli Yağ, Tuz Halkası, Odaklanmış Hüzme, Çatallı Alev, Kurmalı Düzenek.
- **Tamamen prosedürel görsel ve ses:** Canvas ile çizilen Fresnel lambası, yağmur, şimşek, dönen hüzme, sis ve gölgeler; Web Audio ile üretilen dalga/rüzgâr ambiyansı, kalp atışı, çan ve korku efektleri. Harici görsel, ses veya kütüphane yoktur.
- **Türkçe arayüz ve anlatı:** Nöbet defteri kayıtları, gece geçiş metinleri, final ekranı.
- **Duyarlı tasarım:** Masaüstü, tablet ve telefon düzenleri.
- **Erişilebilirlik:** Klavye kısayolları, odak halkaları, `aria` etiketleri, `prefers-reduced-motion` desteği.
- **Yerel kayıt:** Ses tercihi `localStorage` içinde tutulur. Oyun ilerlemesi sekme kapanınca sıfırlanır.

## Çalıştırma

Kurulum gerekmez. `index.html` dosyasına çift tıklaman yeterli.

İstersen basit bir yerel sunucuyla da açabilirsin:

```bash
python3 -m http.server 8000
# http://localhost:8000
```

## Dosyalar

```text
index.html            Ana ekran, oyun iskeleti, final ekranı, SVG başlık illüstrasyonu
styles.css            Tüm arayüz, animasyonlar ve duyarlı düzen
game.js               Oyun mantığı, Canvas sahneleri, Web Audio ses motoru, arayüz
assets/fonts/         Yerel olarak paketlenmiş yazı tipleri (Cinzel, Cormorant Garamond, Manrope, Special Elite)
```

## Geliştirici notları

- Oyun döngüsü `requestAnimationFrame` üzerinde çalışır; mantık `update(dt)`, çizim `render()` ve arayüz `updateHUD()` olarak ayrılmıştır.
- Denge testleri için konsolda `window.__FENER__` köprüsü bulunur (`state`, `layout()`, `clickLamp`, `strikeEnemy`, `buyUpgrade`, `update` vb.). Bu köprü normal oynanışı etkilemez.
- Gece kuralları `NIGHTS`, düşmanlar `ENEMIES`, yükseltmeler `UPGRADES` sabitlerinden değiştirilebilir.
- Yeni bir düşman türü eklemek için `ENEMIES` içine tanım, `draw...` fonksiyonu ve `ENEMY_DRAWERS` eşlemesi eklemek yeterlidir.
