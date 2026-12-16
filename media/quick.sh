set -eu
dir=$1
python3 media/mars.py "$dir"
ffmpeg -loglevel error -y -i "$dir/mars.wav" -af "highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=8" -ar 48000 -b:a 144k public/quick.mp3
ffmpeg -loglevel error -y -f concat -safe 0 -i "$dir/cuts.txt" -i public/quick.mp3 -c:v copy -c:a aac -movflags +faststart Demos/quick.mp4
ffmpeg -loglevel error -y -i Demos/quick.mp4 -i public/quick.mp3 -map 0:v -map 1:a -c:v libvpx-vp9 -row-mt 1 -threads 4 -deadline realtime -speed 5 -g 20 -crf 28 -b:v 1450k -c:a libopus public/quick.webm
ffmpeg -loglevel error -y -i public/quick.webm -frames:v 1 -q:v 3 public/poster.jpg
cp public/quick.srt public/quick.mp3 Demos/
