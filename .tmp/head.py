import subprocess, sys
from faster_whisper import WhisperModel
subprocess.run(["ffmpeg","-v","error","-y","-i","work/voice.wav","-t","12","-ar","16000","-ac","1","/tmp/head.wav"],check=True)
m=WhisperModel('small',device='cpu',compute_type='int8')
for lang in ['en','hi']:
    segs,_=m.transcribe('/tmp/head.wav',language=lang,vad_filter=False)
    print(lang,[(round(s.start,1),round(s.end,1),s.text) for s in segs], flush=True)
