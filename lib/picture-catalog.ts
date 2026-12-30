export type PracticePicture={id:string;label:string;words:string[];src:string;pngSrc:string;width:number;height:number;alt:string};
export const PICTURE_CATALOG:readonly PracticePicture[]=[
 {
  "id": "apple",
  "label": "蘋果",
  "words": [
   "蘋果"
  ],
  "src": "/pictures/apple.svg",
  "pngSrc": "/pictures/apple.png",
  "width": 640,
  "height": 480,
  "alt": "紅色圓形果實，上方有短梗和綠葉。"
 },
 {
  "id": "banana",
  "label": "香蕉",
  "words": [
   "香蕉"
  ],
  "src": "/pictures/banana.svg",
  "pngSrc": "/pictures/banana.png",
  "width": 640,
  "height": 480,
  "alt": "彎彎的黃色果實，一端有果柄。"
 },
 {
  "id": "umbrella",
  "label": "雨傘",
  "words": [
   "雨傘"
  ],
  "src": "/pictures/umbrella.svg",
  "pngSrc": "/pictures/umbrella.png",
  "width": 640,
  "height": 480,
  "alt": "圓弧形的傘面下方連著長柄和彎鉤。"
 },
 {
  "id": "pencil",
  "label": "鉛筆",
  "words": [
   "鉛筆"
  ],
  "src": "/pictures/pencil.svg",
  "pngSrc": "/pictures/pencil.png",
  "width": 640,
  "height": 480,
  "alt": "長條形文具，一端有削尖的筆芯。"
 },
 {
  "id": "eraser",
  "label": "橡皮擦",
  "words": [
   "橡皮擦"
  ],
  "src": "/pictures/eraser.svg",
  "pngSrc": "/pictures/eraser.png",
  "width": 640,
  "height": 480,
  "alt": "粉紅色和白色相接的長方形文具。"
 },
 {
  "id": "broom",
  "label": "掃把",
  "words": [
   "掃把"
  ],
  "src": "/pictures/broom.svg",
  "pngSrc": "/pictures/broom.png",
  "width": 640,
  "height": 480,
  "alt": "長柄下端連著一束展開的刷毛。"
 },
 {
  "id": "nail",
  "label": "釘子",
  "words": [
   "釘子"
  ],
  "src": "/pictures/nail.svg",
  "pngSrc": "/pictures/nail.png",
  "width": 640,
  "height": 480,
  "alt": "有扁平圓頭、細長金屬身和尖端的物品。"
 },
 {
  "id": "crab",
  "label": "螃蟹",
  "words": [
   "螃蟹"
  ],
  "src": "/pictures/crab.svg",
  "pngSrc": "/pictures/crab.png",
  "width": 640,
  "height": 480,
  "alt": "身體兩旁有多隻腳，前方有兩隻大鉗子。"
 },
 {
  "id": "butterfly",
  "label": "蝴蝶",
  "words": [
   "蝴蝶"
  ],
  "src": "/pictures/butterfly.svg",
  "pngSrc": "/pictures/butterfly.png",
  "width": 640,
  "height": 480,
  "alt": "細長身體兩側有對稱的大翅膀，上方有觸角。"
 },
 {
  "id": "sun",
  "label": "太陽",
  "words": [
   "太陽"
  ],
  "src": "/pictures/sun.svg",
  "pngSrc": "/pictures/sun.png",
  "width": 640,
  "height": 480,
  "alt": "圓形中心外圍向四周伸出光芒。"
 },
 {
  "id": "moon",
  "label": "月亮",
  "words": [
   "月亮"
  ],
  "src": "/pictures/moon.svg",
  "pngSrc": "/pictures/moon.png",
  "width": 640,
  "height": 480,
  "alt": "深色夜空中有彎彎的淡黃色形狀。"
 },
 {
  "id": "star",
  "label": "星星",
  "words": [
   "星星"
  ],
  "src": "/pictures/star.svg",
  "pngSrc": "/pictures/star.png",
  "width": 640,
  "height": 480,
  "alt": "黃色的五角形狀，四周有短短的光芒。"
 },
 {
  "id": "rainbow",
  "label": "彩虹",
  "words": [
   "彩虹"
  ],
  "src": "/pictures/rainbow.svg",
  "pngSrc": "/pictures/rainbow.png",
  "width": 640,
  "height": 480,
  "alt": "天空中有多層不同顏色的圓弧，兩端接近白雲。"
 },
 {
  "id": "boat",
  "label": "小船",
  "words": [
   "小船",
   "船"
  ],
  "src": "/pictures/boat.svg",
  "pngSrc": "/pictures/boat.png",
  "width": 640,
  "height": 480,
  "alt": "水面上有小型船身，上方立著帆。"
 },
 {
  "id": "airplane",
  "label": "飛機",
  "words": [
   "飛機"
  ],
  "src": "/pictures/airplane.svg",
  "pngSrc": "/pictures/airplane.png",
  "width": 640,
  "height": 480,
  "alt": "細長機身兩側有機翼，後方有尾翼。"
 },
 {
  "id": "train",
  "label": "火車",
  "words": [
   "火車"
  ],
  "src": "/pictures/train.svg",
  "pngSrc": "/pictures/train.png",
  "width": 640,
  "height": 480,
  "alt": "有車頭和相連車廂，車輪排列在兩條軌道上。"
 }
];
export const getPracticePicture=(id:unknown)=>PICTURE_CATALOG.find(picture=>picture.id===id);
