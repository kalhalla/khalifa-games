#!/bin/bash
set -e
ffmpeg -hide_banner -loglevel error -y -threads 4 -framerate 24 -i test/frames/%04d.jpg -i test/score.wav -vf "scale=1920:1080:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,hqdn3d=1.65:1.45:2.5:2.5,fade=out:st=26.55:d=0.45" -c:v libx264 -preset medium -crf 19.5 -maxrate 12M -bufsize 18M -threads 6 -movflags +faststart -c:a aac -b:a 192k -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -metadata title="Gilgamek M-34 | Gate of Uruk" -shortest out/Gilgamek-Gate-of-Uruk.mp4
ffprobe -loglevel error -show_entries stream=width,height,duration,nb_frames,codec_name,sample_rate,channels out/Gilgamek-Gate-of-Uruk.mp4
