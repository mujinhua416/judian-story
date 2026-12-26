from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps
import os, math
ROOT='C:/Users/11840/Downloads/judian'
SERIF='C:/Windows/Fonts/STZHONGS.TTF'
BOLD='C:/Windows/Fonts/msyhbd.ttc'
BODY='C:/Windows/Fonts/msyh.ttc'
CREAM='#fbf4e3'; GOLD='#ecd8ae'; CORAL='#e2a696'
def font(path,size): return ImageFont.truetype(path,size)
def rounded(im, radius):
    mask=Image.new('L', im.size, 0); ImageDraw.Draw(mask).rounded_rectangle((0,0,im.size[0]-1,im.size[1]-1), radius=radius, fill=255)
    out=im.convert('RGBA'); out.putalpha(mask); return out
def gradient(w,h,top,bottom):
    a=Image.new('RGB',(w,h)); d=ImageDraw.Draw(a); t=tuple(int(top[i:i+2],16) for i in (1,3,5)); b=tuple(int(bottom[i:i+2],16) for i in (1,3,5))
    for y in range(h):
        k=y/max(1,h-1); d.line([(0,y),(w,y)], fill=tuple(int(t[i]+(b[i]-t[i])*k) for i in range(3)))
    return a.convert('RGBA')
def add_glow(im, cx, cy, r, color, alpha):
    col=tuple(int(color[i:i+2],16) for i in (1,3,5))+(alpha,)
    layer=Image.new('RGBA', im.size, (0,0,0,0)); d=ImageDraw.Draw(layer); d.ellipse((cx-r,cy-r,cx+r,cy+r), fill=col); layer=layer.filter(ImageFilter.GaussianBlur(r//2)); im.alpha_composite(layer)
def draw_phone(im, shot, x, y, target_w, radius=34, shadow=True):
    s=Image.open(shot).convert('RGB'); target_h=int(s.height*target_w/s.width); s=s.resize((target_w,target_h), Image.LANCZOS); s=rounded(s,radius)
    if shadow:
        sh=Image.new('RGBA', im.size, (0,0,0,0)); d=ImageDraw.Draw(sh); d.rounded_rectangle((x+10,y+20,x+target_w+10,y+target_h+20), radius=radius, fill=(0,0,0,120)); sh=sh.filter(ImageFilter.GaussianBlur(22)); im.alpha_composite(sh)
    border=rounded(Image.new('RGB',(target_w+12,target_h+12),'#f2ead9'), radius+6); im.alpha_composite(border,(x-6,y-6)); im.alpha_composite(s,(x,y)); return target_h
def cover_3x4():
    W,H=1080,1440; im=gradient(W,H,'#14231c','#2f3d31'); add_glow(im,950,180,420,'#d7b47a',115); add_glow(im,80,1350,390,'#6f8b72',110)
    d=ImageDraw.Draw(im)
    # subtle dot texture
    for gy in range(24, H, 34):
        for gx in range(20, W, 34):
            d.ellipse((gx,gy,gx+1,gy+1), fill=(251,244,227,18))
    icon=Image.open(ROOT+'/public/icon-192.png').convert('RGBA').resize((78,78), Image.LANCZOS); im.alpha_composite(icon,(64,58))
    d=ImageDraw.Draw(im); d.text((162,58),'句点物语',font=font(SERIF,42),fill=CREAM); d.text((164,110),'放课后的英语社 · English Club 304',font=font(BODY,23),fill=GOLD)
    d.text((68,215),'把英语，',font=font(SERIF,102),fill=CREAM)
    d.text((68,327),'说成你的故事。',font=font(SERIF,94),fill=CREAM)
    d.text((72,462),'一部可以玩的校园英语 Galgame',font=font(BOLD,35),fill=GOLD)
    # feature items left
    feats=['4 章原创故事 · 51 句英文选择','17 个选择点 · 3 条路线与结局','拆句台 · 口语跟读 · 语法特训','句点酒馆 · 声线工坊 · 主题工坊']
    yy=545
    for f in feats:
        d.ellipse((74,yy+15,86,yy+27), fill=CORAL); d.text((100,yy),f,font=font(BODY,27),fill=CREAM); yy+=55
    # phone at right
    draw_phone(im, ROOT+'/docs/screenshots/14-home-sakura.png', 650, 510, 360, 34)
    d=ImageDraw.Draw(im)
    d.text((72,1265),'开源 · 免费 · 无广告 · 无内购',font=font(BOLD,30),fill=GOLD)
    d.text((72,1317),'GitHub  mujinhua416/judian-story',font=font(BODY,25),fill=(251,244,227,220))
    d.text((72,1356),'爱发电  afdian.com/a/mujinhua416',font=font(BODY,25),fill=(251,244,227,220))
    # bottom footer strip
    d.rectangle((0,1410,W,H), fill=(13,24,19,255))
    out=ROOT+'/docs/screenshots/15-promo-cover-3x4.png'; im.convert('RGB').save(out,'PNG',optimize=True); print('saved',out,round(os.path.getsize(out)/1024),'KB')
def cover_16x9():
    W,H=1280,720; im=gradient(W,H,'#14231c','#2f3d31'); add_glow(im,1100,100,340,'#d7b47a',110); add_glow(im,80,700,300,'#6f8b72',100)
    d=ImageDraw.Draw(im)
    icon=Image.open(ROOT+'/public/icon-192.png').convert('RGBA').resize((64,64), Image.LANCZOS); im.alpha_composite(icon,(62,50))
    d=ImageDraw.Draw(im); d.text((144,48),'句点物语 · 放课后的英语社',font=font(SERIF,34),fill=CREAM)
    d.text((60,174),'把英语，',font=font(SERIF,86),fill=CREAM); d.text((60,268),'说成你的故事。',font=font(SERIF,80),fill=CREAM)
    d.text((64,385),'4 章原创故事 · 51 句英文选择 · 3 个结局',font=font(BOLD,29),fill=GOLD)
    d.text((64,440),'拆句台 / 口语跟读 / 句点酒馆 / 声线工坊 / 主题工坊',font=font(BODY,25),fill=CREAM)
    d.text((64,530),'开源 · 免费 · 无广告 · 无内购',font=font(BOLD,27),fill=GOLD)
    d.text((64,585),'GitHub  github.com/mujinhua416/judian-story',font=font(BODY,23),fill=(251,244,227,220))
    d.text((64,625),'爱发电  afdian.com/a/mujinhua416',font=font(BODY,23),fill=(251,244,227,220))
    draw_phone(im, ROOT+'/docs/screenshots/14-home-sakura.png', 920, 38, 300, 30)
    out=ROOT+'/docs/screenshots/16-promo-cover-16x9.png'; im.convert('RGB').save(out,'PNG',optimize=True); print('saved',out,round(os.path.getsize(out)/1024),'KB')
cover_3x4(); cover_16x9()
