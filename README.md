# Daily Zen

Өдөр тутмын зуршил, ажлаа тэмдэглэж, долоо хоногийн ахицаа харах PWA.

## Локал хөгжүүлэлт

Next.js 16 ажиллуулахад Node.js 20.9 буюу түүнээс дээш хувилбар шаардлагатай.

```bash
npm install
npm run dev
```

Эхний удаа нээхэд эрэгтэй эсвэл эмэгтэй аватараа сонгоно. Жагсаалтад өдөр тутмын зуршил, ажил нэмээд биелүүлснээ тэмдэглэж болно. Тайлан хэсэгт сүүлийн 7 хоногийн биелэлт харагдана. Толгой хэсгийн сар/нарны товчоор харанхуй/гэрэлтэй горимыг сольж болно; сонголт төхөөрөмжид хадгалагдана.

Өгөгдлийг SQLite файлд хадгална. SQLite файл нь Git-д нэмэгдэхгүй.

Сануулагч асаахад зөвшөөрсөн хөтөч дээр апп нээлттэй байх хугацаанд 30 минут тутамд мэдэгдэл илгээнэ. Хаалттай үед мэдэгдэл илгээхийн тулд push notification сервер болон push үйлчилгээ нэмж тохируулах шаардлагатай. PWA-г суулгахын тулд HTTPS ашиглана.

## Docker

Docker Compose нь аппыг `http://localhost:3000` дээр ажиллуулж, SQLite өгөгдлийг `daily-zen-data` нэртэй байнгын volume-д хадгална.

```bash
docker compose up --build -d
docker compose logs -f app
```

Өгөгдлөө хадгалж зогсоох:

```bash
docker compose down
```

Өгөгдлийн volume-ийг зориудаар устгахгүй бол SQLite мэдээлэл үлдэнэ.

## GitHub CI/CD

`main` руу pull request болон push хийхэд GitHub Actions lint, typecheck, production build шалгана. Pull request дээр Docker image-ийг publish хийхгүйгээр build-ээр шалгана. `main` руу push хийх болон `v*` tag гаргах үед шалгалт амжилттай бол Docker image-ийг GitHub Container Registry-д нийтэлнэ (`ghcr.io/munkhbatgh/daily-zen`).

Production сервер дээр уг image-ийг татаж ажиллуулахын тулд GitHub Container Registry-д нэвтрэх эрх болон серверийн тохиргоо хэрэгтэй. Одоогийн workflow image нийтэлдэг; тодорхой host заагаагүй тул алсын серверт шууд deploy хийх SSH алхам оруулаагүй.

GitHub Pages нь Next.js API/SQLite-г ажиллуулахгүй; байнгын SQLite volume холбож болох Docker/Node.js сервер шаардлагатай.