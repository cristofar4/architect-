#!/bin/sh
# encode.sh "<frames pattern>" <fps>: turns the rendered frames into the loop in the round window (needs ffmpeg)
O="$(dirname "$0")/../../public/film"; mkdir -p "$O"
ffmpeg -y -v error -framerate "$2" -i "$1" -c:v libx264 -profile:v high -preset slow -crf 23 -pix_fmt yuv420p -movflags +faststart -an "$O/gable.mp4"
ffmpeg -y -v error -framerate "$2" -i "$1" -c:v libvpx-vp9 -crf 34 -b:v 0 -row-mt 1 -deadline good -cpu-used 2 -pix_fmt yuv420p -an "$O/gable.webm"
