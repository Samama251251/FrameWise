set -eu
dir=$1
for key in tutorial route sort; do
  src="$dir/$key-silent.mp4"
  if [ "$key" = tutorial ]; then src="$dir/tutorial-original.webm"; fi
  ffmpeg -y -loglevel error -i "$dir/$key.wav" -af 'highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=8' -ar 48000 -b:a 144k "public/$key.mp3"
  ffmpeg -y -loglevel error -i "$src" -i "public/$key.mp3" -map 0:v -map 1:a -c:v libvpx-vp9 -threads 3 -row-mt 1 -deadline realtime -speed 5 -g 20 -crf 21 -b:v 0 -c:a libopus "public/$key.webm"
  ffmpeg -y -loglevel error -i "$src" -i "public/$key.mp3" -map 0:v -map 1:a -c:v libx264 -threads 3 -preset veryfast -crf 17 -g 20 -pix_fmt yuv420p -c:a aac -movflags +faststart "$dir/$key.mp4"
done
