import sys
from PIL import Image
p,out,*n=sys.argv[1:]
ims=[Image.open(f'shots/{p}{x}.jpg') for x in n]; w,h=ims[0].size; r=(len(n)+1)//2
W=Image.new('RGB',(w*2,h*r))
for i,m in enumerate(ims): W.paste(m,((i%2)*w,(i//2)*h))
s=1800/(w*2); W.resize((1800,int(h*r*s))).save(f'shots/{out}.jpg',quality=85)
