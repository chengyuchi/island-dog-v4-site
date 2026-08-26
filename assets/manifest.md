# 資產對照表（assets/manifest.md）

站體所有圖片皆為**實體複製**（不使用 symlink），檔名一律轉為英數，避免 `file://` 下的
URL 編碼與跨平台檔名問題。頁面 HTML 內的 `<img src>` 已全數改寫為 `../../assets/<新檔名>`。

## 壓縮格式說明

原規劃使用 WebP。實測本機 `sips` 對 `org.webmproject.webp` **僅支援讀取、不支援寫出**
（`Error: Can't write format: org.webmproject.webp`），故依備案改用
`sips -s format jpeg -s formatOptions 88` 產生壓縮版，**原始 PNG 全數保留**於同目錄，
可隨時切換回無損版本。

- 原始 PNG 合計：約 23 MB
- 壓縮 JPG 合計：約 5.9 MB（頁面實際載入者）

## 對照表

「引用處」欄同時涵蓋簡報模式的 23 頁複本（`deck/pages/`）與情境模擬（`sim/`）、
三站戲劇場（`scenario/`）兩個模式重繪畫面的取用。

| # | 來源路徑 | 站內原檔（PNG，保留） | 站內壓縮版（實際引用） | 像素 | 引用處 |
|---|---|---|---|---|---|
| 1 | `_v3/assets_v3/吉卜力_封面山海鐵道_概念示意.png` | `assets/ghibli-cover.png` | `assets/ghibli-cover.jpg` | 1086×1448 | 頁01 |
| 2 | `_v3/assets_v3/吉卜力_山林巨木_概念示意.png` | `assets/ghibli-forest.png` | `assets/ghibli-forest.jpg` | 1086×1448 | 頁05 |
| 3 | `_v3/assets_v3/吉卜力_月台等車_概念示意.png` | `assets/ghibli-platform-wait.png` | `assets/ghibli-platform-wait.jpg` | 1672×941 | 頁05、附A1、**sim 屏一**、**scenario 01 節** |
| 4 | `_v3/assets_v3/吉卜力_月台阿嬤相遇_概念示意.png` | `assets/ghibli-platform-granny.png` | `assets/ghibli-platform-granny.jpg` | 1536×1024 | 頁06、**scenario 02 節** |
| 5 | `_v3/assets_v3/吉卜力_玄關出發_概念示意.png` | `assets/ghibli-entrance.png` | `assets/ghibli-entrance.jpg` | 1024×1536 | 附A5、**scenario 00 節** |
| 6 | `_v3/assets_v3/吉卜力_糖廠五分車_概念示意.png` | `assets/ghibli-sugar-train.png` | `assets/ghibli-sugar-train.jpg` | 1536×1024 | 頁05 |
| 7 | `_v3/assets_v3/吉卜力_車窗海景_概念示意.png` | `assets/ghibli-seaview.png` | `assets/ghibli-seaview.jpg` | 1536×1024 | 頁05、頁08、附A2、附A5、**sim 屏二**、**scenario 03 節** |
| 8 | `_v3/assets_v3/吉卜力_都會暮色_概念示意.png` | `assets/ghibli-city-dusk.png` | `assets/ghibli-city-dusk.jpg` | 1086×1448 | 頁05 |
| 9 | `assets/米克斯_本人實拍.png` | `assets/mikusi-photo.png` | `assets/mikusi-photo.jpg` | 900×740 | 頁04 |
| 10 | `assets/網站QR.png` | `assets/site-qr.png` | 同左（QR 維持 PNG 無損） | 444×444 | 頁18 |

三站戲劇場各節配圖依《劇場腳本.md》指定：00 玄關出發、01 月台等車、02 月台阿嬤相遇、
03 車窗海景（腳本 §4 已載明選圖理由：遷徙主題與附A2「核心碎片亮起／遷徙 · 核心記憶」
共用同一畫面語言）。

QR 碼為線條圖，JPEG 壓縮會產生振鈴雜訊影響掃描率，故**維持 PNG 無損**，不另產壓縮版。

## 目錄縮圖 `assets/thumbs/`

由 `_v4/rendered_v4/*.png` 經 `sips -Z 320 -s format jpeg -s formatOptions 82` 產生，
供簡報模式 `T` 目錄浮層使用。

| 檔名 | 對應頁 |
|---|---|
| `p01.jpg` – `p18.jpg` | 頁01 – 頁18 |
| `a1.jpg` – `a5.jpg` | 附A1 – 附A5 |

合計 23 張，約 408 KB。

## 改寫紀錄（14 處 `<img src>`）

```
頁01  ../assets_v3/吉卜力_封面山海鐵道_概念示意.png   -> ../../assets/ghibli-cover.jpg
頁04  ../../assets/米克斯_本人實拍.png                -> ../../assets/mikusi-photo.jpg
頁05  ../assets_v3/吉卜力_山林巨木_概念示意.png       -> ../../assets/ghibli-forest.jpg
頁05  ../assets_v3/吉卜力_車窗海景_概念示意.png       -> ../../assets/ghibli-seaview.jpg
頁05  ../assets_v3/吉卜力_糖廠五分車_概念示意.png     -> ../../assets/ghibli-sugar-train.jpg
頁05  ../assets_v3/吉卜力_月台等車_概念示意.png       -> ../../assets/ghibli-platform-wait.jpg
頁05  ../assets_v3/吉卜力_都會暮色_概念示意.png       -> ../../assets/ghibli-city-dusk.jpg
頁06  ../assets_v3/吉卜力_月台阿嬤相遇_概念示意.png   -> ../../assets/ghibli-platform-granny.jpg
頁08  ../assets_v3/吉卜力_車窗海景_概念示意.png       -> ../../assets/ghibli-seaview.jpg
頁18  ../../assets/網站QR.png                         -> ../../assets/site-qr.png
附A1  ../../_v3/assets_v3/吉卜力_月台等車_概念示意.png -> ../../assets/ghibli-platform-wait.jpg
附A2  ../../_v3/assets_v3/吉卜力_車窗海景_概念示意.png -> ../../assets/ghibli-seaview.jpg
附A5  ../../_v3/assets_v3/吉卜力_車窗海景_概念示意.png -> ../../assets/ghibli-seaview.jpg
附A5  ../../_v3/assets_v3/吉卜力_玄關出發_概念示意.png -> ../../assets/ghibli-entrance.jpg
```

除 `<img src>` 外，`deck/pages/` 內 23 份 HTML 複本的版面、內嵌樣式與文字**一字未改**。
