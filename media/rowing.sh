set -eu
ffmpeg -loglevel error -y -i "$1/rowing.wav" -af "highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=8" -ar 48000 -b:a 144k public/rowing.mp3
python3 media/rowing.py "$1"
ffmpeg -loglevel error -y -i Demos/rowing.mp4 -i public/rowing.mp3 -map 0:v -map 1:a -c:v libvpx-vp9 -row-mt 1 -threads 4 -deadline realtime -speed 5 -g 24 -crf 26 -b:v 1000k -c:a libopus public/rowing.webm
cp public/rowing.srt public/rowing.mp3 Demos/
