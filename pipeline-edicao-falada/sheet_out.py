import subprocess,sys
from PIL import Image
vid=sys.argv[1]; out=sys.argv[2]; ts=[float(x) for x in sys.argv[3].split(",")]
ims=[]
for t in ts:
    subprocess.run(["ffmpeg","-v","error","-y","-ss",str(t),"-i",vid,"-frames:v","1","-vf","scale=270:480","chk_f.png"],check=True)
    ims.append(Image.open("chk_f.png").convert("RGB").copy())
cols=9; rows=(len(ims)+cols-1)//cols
sh=Image.new("RGB",(270*cols,480*rows))
for i,im in enumerate(ims): sh.paste(im,((i%cols)*270,(i//cols)*480))
sh.save(out,quality=85)
