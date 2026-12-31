@echo off
chcp 65001 >nul
echo 正在启动「厦门 · 海上花园微缩舆图」本地服务…
echo 浏览器打开 http://localhost:8088 后即可畅览（双击 index.html 亦可直接打开）
start "" http://localhost:8088
python -m http.server 8088
