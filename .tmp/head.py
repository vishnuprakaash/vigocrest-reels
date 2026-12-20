import subprocess, numpy as np
from faster_whisper import WhisperModel
raw=subprocess.run(["ffmpeg","-v","error","-i","work/voice.wav","-t","12","-ar","16000","-ac","1","-f","f32le","-"],check=True,capture_output=True).stdout
a=np.frombuffer(raw,dtype=np.float32)
m=WhisperModel('small',device='cpu',compute_type='int8')
for lang in ['en','hi']:
    segs,_=m.transcribe(a,language=lang,vad_filter=False)
    print(lang,[(round(s.start,1),round(s.end,1),s.text) for s in segs], flush=True)
