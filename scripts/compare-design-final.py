from PIL import Image
from pathlib import Path
base=Path('..')
a=Image.open(base/'design/selected-direction.png').convert('RGB')
b=Image.open(base/'evidence/home-desktop-final.png').convert('RGB')
w=900
ar=a.resize((w,round(a.height*w/a.width)))
br=b.resize((w,round(b.height*w/b.width)))
canvas=Image.new('RGB',(w*2,max(ar.height,br.height)),(235,235,235));canvas.paste(ar,(0,0));canvas.paste(br,(w,0));canvas.save(base/'evidence/design-comparison-final.jpg',quality=92)
print(a.size,b.size)

