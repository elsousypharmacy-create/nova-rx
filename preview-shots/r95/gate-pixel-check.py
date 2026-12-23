import json,glob,sys
from PIL import Image
bad=0
for d in sys.argv[1:]:
    for j in sorted(glob.glob(d+'/*gate-*.json')):
        m=json.load(open(j)); png=j[:-5]+'.png'
        im=Image.open(png).convert('RGB'); W,H=im.size; fx,fy,fw,fh=m['form']
        # screenshot is at device scale 1 for viewport
        px=im.load(); odd=0; tot=0
        for y in range(0,H,3):
            for x in range(0,W,3):
                if fx-4<=x<=fx+fw+4 and fy-4<=y<=fy+fh+4: continue
                if (x<14 or x>W-15) and (y<14 or y>H-15): continue
                tot+=1
                if px[x,y]!=(11,14,18): odd+=1
        # corners rounded in screenshot? ignore 4px border
        print(j.split('/')[-1], 'size',(W,H),'sampled',tot,'non-backdrop px',odd)
        bad+=odd>0
print('BAD',bad)
