#!/bin/sh
# choques y colisiones: la grabación de choque de Jorge (tools/sfx/fuentes/choque_principal.mp3)
S=tools/sfx/fuentes/choque_principal.mp3
F="-ac 1 -ar 44100 -b:a 128k"
ffmpeg -v error -y -i $S -af "atrim=0:1.1,loudnorm=I=-14:TP=-1.5,afade=t=out:st=0.8:d=0.3" $F assets/sfx/race/choque.mp3
ffmpeg -v error -y -i $S -af "atrim=0:0.5,loudnorm=I=-14:TP=-1.5,afade=t=out:st=0.3:d=0.2" $F assets/sfx/race/choque_corto.mp3
cp assets/sfx/race/choque_corto.mp3 assets/sfx/race/topeton.mp3
cp assets/sfx/race/choque.mp3 assets/sfx/arena/choque.mp3
ffmpeg -v error -y -i $S -af "atrim=0:1.1,asetrate=44100*0.88,aresample=44100,loudnorm=I=-14:TP=-1.5,afade=t=out:st=0.9:d=0.3" $F assets/sfx/arena/choque2.mp3
ffmpeg -v error -y -i $S -af "atrim=0:0.4,asetrate=44100*0.8,aresample=44100,loudnorm=I=-14:TP=-1.5,afade=t=out:st=0.25:d=0.2" $F assets/sfx/arena/golpe.mp3
