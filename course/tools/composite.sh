#!/bin/bash
# 把講者錄影放進影片右上角的講者卡片，並用講者錄影的聲音當旁白。
# 用法：./composite.sh videos/step01.mp4 講者錄影.mov 輸出.mp4
#  - 一般錄影：自動裁切填滿卡片（以畫面中央為準）
#  - 去背錄影（含透明通道的 .mov / .webm）：人物直接站在卡片的色塊背景上
set -e
BASE="$1"; CAM="$2"; OUT="$3"
ffmpeg -v error -y -i "$BASE" -i "$CAM" -loop 1 -i cam_mask.png -filter_complex \
 "[1:v]fps=30,scale=200:226:force_original_aspect_ratio=increase,crop=200:226,format=rgba,split[a][b];[a]alphaextract[ca];[2:v]format=gray[m];[ca][m]blend=all_mode=multiply[am];[b][am]alphamerge[c];[0:v][c]overlay=1035:35:shortest=1[v]" \
 -map "[v]" -map 1:a -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -c:a aac -b:a 160k -shortest -movflags +faststart "$OUT"
