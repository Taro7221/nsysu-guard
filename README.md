# 西子灣校安日記

在校園裡巡邏的 3D 網頁小遊戲：抓違停、開單、叫拖車、用漆彈趕猴子、攔下晚上跑山的山道猴子、在海堤釣魚。

學生自製，非學校官方作品。

## 怎麼玩

用手機或電腦的瀏覽器打開網站就能玩。手機會自動轉成橫向。

| 動作 | 手機 | 電腦 |
| --- | --- | --- |
| 走路 | 左下搖桿 | WASD |
| 轉方向 | 滑動畫面 | 拖曳滑鼠 |
| 開單、拖吊 | 走到車子旁邊會出現按鈕 | E、R |
| 跳躍 | 跳 | 空白鍵 |
| 換指揮棒、漆彈槍 | 下方工具列 | 1、2 |
| 瞄準、發射（要先拿漆彈槍） | 瞄準、漆彈 | Q、點左鍵 |
| 騎車、下車 | 騎車 | F |
| 釣魚 | 走到海堤邊會出現按鈕 | G |
| 地圖、教學 | 右上角 | M、H |

## 在自己的電腦上執行

直接點開 `index.html` 會讀不到地圖，要先開一個本機伺服器。以下擇一：

```bash
npm start                      # 需要 Node.js
python3 -m http.server 8080    # 需要 Python；Windows 用 python -m http.server 8080
```

再打開 <http://localhost:8080>。遊戲需要網路，因為 Three.js 和字型是從外部網站載入的。

## 檔案

| 檔案 | 內容 |
| --- | --- |
| `index.html` | 畫面、按鈕、教學文字、樣式 |
| `game.js` | 遊戲程式 |
| `map.json` | 道路、建築、停車格、起點（`start`）、時間（`time`）、罰款（`fees`） |
| `terrain.json` | 地形高低、樓梯、平台 |
| `package.json` | 本機執行用的指令，網站本身用不到 |
| `.nojekyll` | 讓 GitHub Pages 直接使用這些檔案，不另外處理 |

`map.json` 和 `terrain.json` 的位置是互相對好的，移動道路或建築時兩個都要一起改。

## 資料來源

- 地圖資料 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，以 [ODbL](https://opendatacommons.org/licenses/odbl/) 授權。`map.json` 由這份資料改作，同樣以 ODbL 提供。
- 地形取自 Copernicus DEM，© DLR e.V. 2010–2014、© Airbus Defence and Space GmbH 2014–2018，由歐盟與 ESA 提供。
- 3D 引擎：[Three.js](https://threejs.org/)（MIT）。
- 樓高、紅線和部分停車格是估計的，不能當作實際停車規定的依據。
