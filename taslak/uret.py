import json, os, datetime, re
root=os.path.dirname(os.path.abspath(__file__))
P=os.path.join(root,'project'); os.makedirs(P,exist_ok=True)

INK='#1E2430'; MUT='#565E6C'; BG='#F4F5F6'; CARD='#FFFFFF'; LINE='#E0E2E6'
ACC='#3A404A'; SOFT='#E9EBEE'; OK='#1D6B45'; OKS='#E3F1E9'; WARN='#8A5300'; WARNS='#FFF0CC'
HF="font-family:'Barlow Semi Condensed',sans-serif"

def svg(d,s=22):
    return f'<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{d}"/></svg>'
I={'ev':'M3 11l9-8 9 8M5 10v10h14V10','is':'M4 7h16v13H4zM9 7V4h6v3','arti':'M12 5v14M5 12h14','ara':'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
'kisi':'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1-4 4-6 8-6s7 2 8 6','msj':'M4 5h16v11H9l-5 4z','tl':'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
'kutu':'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8','geri':'M15 5l-7 7 7 7','tel':'M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z'}

I.update({'yalitim':'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5','elektrik':'M13 2L4 14h6l-1 8 9-12h-6z','tesisat':'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',
 'boya':'M4 4h13v6H4zM17 6h3v6h-8v3M10 15h4v6h-4z','seramik':'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z','bina':'M5 21V4h10v17M15 9h4v12M3 21h18M8 8h4M8 12h4M8 16h4',
 'kamera':'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z','ok':'M9 5l7 7-7 7'})
def tile(ad,s=44):
    a=ad.lower()
    k,bg,fg=('bina','#E6E8EE','#2F3A52')
    for anahtar,v in [('mantolama',('yalitim','#E9EBEE','#3A404A')),('yalıtım',('yalitim','#E9EBEE','#3A404A')),('elektrik',('elektrik','#FFF0CC','#7A4B00')),('tesisat',('tesisat','#E9EBEE','#3A404A')),('boya',('boya','#E3F1E9','#1D6B45')),('seramik',('seramik','#E9EBEE','#3A404A'))]:
        if anahtar in a: k,bg,fg=v; break
    return f'<span aria-hidden="true" style="width:{s}px;height:{s}px;border-radius:12px;background:{bg};color:{fg};display:flex;align-items:center;justify-content:center;flex:none">{svg(I[k],int(s*.52))}</span>'
def av(ad,s=44):
    harf=''.join(w[0] for w in ad.split()[:2]).upper()
    renk=['#2F3A52','#3A404A','#1D6B45','#3A404A','#3A404A'][sum(map(ord,ad))%5]
    return f'<span aria-hidden="true" style="width:{s}px;height:{s}px;border-radius:50%;background:{renk};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:{int(s*.36)}px;flex:none">{harf}</span>'
def yan(sol,metin): return f'<span style="display:flex;gap:12px;align-items:center">{sol}<span style="display:block;min-width:0">{metin}</span></span>'
def tabs(kind,active):
    sets={'firma':[('Projelerim','is','FirmaProjeler'),('İş aç','arti','FirmaYeniIs'),('Ara','ara','FirmaAra'),('Profil','kisi','FirmaProfil')],
          'usta':[('İşler','is','UstaIsler'),('Tekliflerim','tl','UstaTekliflerim'),('Mesajlar','msj','UstaMesajlar'),('Profil','kisi','UstaProfil')],
          'malzemeci':[('Talepler','is','MalzemeTalepler'),('Tekliflerim','tl','MalzemeTekliflerim'),('Mesajlar','msj','MalzemeciMesajlar'),('Profil','kisi','MalzemeciProfil')]}
    out=f'<nav aria-label="Alt menü" style="display:flex;background:{CARD};border-top:1px solid {LINE};flex:none;padding:0 4px">'
    for name,ic,to in sets[kind]:
        on=name==active; c=ACC if on else MUT
        hap=f'<span style="width:52px;height:30px;border-radius:999px;display:flex;align-items:center;justify-content:center;background:{SOFT if on else CARD}">{svg(I[ic])}</span>'
        out+=f'<a href="{to}.dc.html" style="flex:1;height:66px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:{c};font-size:12px;font-weight:{700 if on else 500};text-decoration:none">{hap}<span>{name}</span></a>'
    return out+'</nav>'

def header(title,sub='',back=None,right=''):
    ana=title in ('Projelerim','Sana uygun işler','Gelen talepler','Ara','Akış')
    yazi=INK; alt=MUT
    b=f'<a href="{back}.dc.html" aria-label="Geri" style="width:44px;height:44px;border-radius:12px;background:{CARD};border:1px solid {LINE};box-sizing:border-box;display:flex;align-items:center;justify-content:center;color:{INK};flex:none;margin-right:4px">{svg(I["geri"])}</a>' if back else ''
    s_=f'<div style="font-size:14px;color:{alt}">{sub}</div>' if sub else ''
    adim=re.search(r'(?:Adım )?(\d) / (\d)',sub)
    cizgi=''
    if adim:
        n,m=int(adim[1]),int(adim[2])
        cizgi='<div aria-hidden="true" style="display:flex;gap:6px;width:100%">'+''.join(f'<span style="flex:1;height:5px;border-radius:999px;background:{ACC if i<n else LINE}"></span>' for i in range(m))+'</div>'
    stil=f'background:{CARD};border-bottom:1px solid {LINE};margin-bottom:12px;padding:18px 20px 14px'
    return f'<header style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;flex:none;{stil}">{b}<div style="flex:1;min-width:0"><h1 style="{HF};font-size:{28 if ana else 24}px;font-weight:700;margin:0;line-height:1.15;color:{yazi}">{title}</h1>{s_}</div>{right}{cizgi}</header>'

def card(inner,extra=''):
    return f'<div style="background:{CARD};border:1px solid {LINE};border-radius:18px;box-shadow:0 2px 8px rgba(30,36,72,.05);padding:14px;display:flex;flex-direction:column;gap:8px;{extra}">{inner}</div>'
def row(a,b,extra=''):
    return f'<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;{extra}"><div>{a}</div><div style="text-align:right">{b}</div></div>'
def t(x,s=15,c=INK,w=400): return f'<div style="font-size:{s}px;color:{c};font-weight:{w};line-height:1.35">{x}</div>'
def chip(x,bg=SOFT,c=ACC): return f'<span style="display:inline-block;background:{bg};color:{c};font-size:13px;font-weight:600;border-radius:999px;padding:4px 10px;white-space:nowrap">{x}</span>'
def chips(xs): return '<div style="display:flex;gap:6px;flex-wrap:wrap">'+''.join(xs)+'</div>'
def btn(x,to=None,primary=True):
    st=f'display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;border-radius:14px;font-size:16px;font-weight:700;text-decoration:none;box-sizing:border-box;width:100%;font-family:inherit;'
    st+=f'background:{ACC};color:#fff;border:1px solid {ACC};box-shadow:0 4px 12px rgba(58,64,74,.20)' if primary else f'background:{CARD};color:{INK};border:1px solid {LINE}'
    return f'<a href="{to}.dc.html" style="{st}">{x}</a>' if to else f'<button type="button" style="{st}">{x}</button>'
def field(i,label,value):
    return f'<div style="display:flex;flex-direction:column;gap:4px;flex:1;min-width:0"><label for="{i}" style="font-size:13px;color:{MUT};font-weight:600">{label}</label><input id="{i}" value="{value}" style="height:48px;border:1px solid #E0E2E6;border-radius:12px;padding:0 14px;font-size:16px;font-family:inherit;color:{INK};background:{CARD};width:100%;box-sizing:border-box"></div>'

screens={}
I['zil']='M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20h4'
I['ayar']='M5 12h.01M12 12h.01M19 12h.01'
def ikon(to,ic,label): return f'<a href="{to}.dc.html" aria-label="{label}" style="width:44px;height:44px;display:flex;align-items:center;justify-content:center;color:{INK}">{svg(I[ic])}</a>'
TOP='<div style="display:flex">'+ikon('Mesajlar','msj','Mesajlar')+ikon('Bildirimler','zil','Bildirimler')+'</div>'
def seg(aktif):
    out='<div style="display:flex;gap:8px">'
    for ad,to in [('İşçilik','FirmaTeklifler'),('Malzeme','FirmaMalzemeTeklifleri')]:
        st=f'background:{SOFT};color:#23272E;border:1px solid {ACC}' if ad==aktif else f'background:{CARD};color:{INK};border:1px solid {LINE}'
        out+=f'<a href="{to}.dc.html" style="flex:1;min-height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-weight:700;text-decoration:none;{st}">{ad}</a>'
    return out+'</div>'
def check(i,label,on=False):
    return f'<label for="{i}" style="display:flex;gap:10px;align-items:center;min-height:44px;font-size:15px"><input id="{i}" type="checkbox" {"checked" if on else ""} style="width:22px;height:22px;accent-color:{ACC};flex:none"><span>{label}</span></label>'
def screen(name,title,body,bottom='',gap=10,js='renderVals() { return {}; }'):
    def slot(m): return f'<div data-picture-slot {m[1]}background:#E9EBEE;color:{MUT};display:flex;flex-direction:column;gap:6px;{m[2]}">{svg(I["kamera"],26)}<span>{m[3]}</span></div>'
    body=tuple(re.sub(r'<div data-picture-slot (style="[^"]*?)background:%s;(?:color:%s;)?display:flex;([^"]*)">([^<]*)</div>'%(LINE,INK),slot,x) for x in body)
    screens[name]=f'''<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&amp;family=Barlow+Semi+Condensed:wght@600;700&amp;display=swap">
<style>body{{margin:0}}main>*{{flex:none!important}}a{{color:{ACC}}}a:hover{{color:#23272E}}</style>
</helmet>
<div style="width:390px;height:844px;display:flex;flex-direction:column;background:{BG};color:{INK};font-family:Barlow,sans-serif;overflow:hidden">
{body[0]}
<main style="flex:1;min-height:0;overflow:auto;padding:0 20px 12px;display:flex;flex-direction:column;gap:{gap}px">
{body[1]}
</main>
{bottom}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":844}}}}'>
class Component extends DCLogic {{
{js}
}}
</script>
</body>
</html>
'''
def cta(x): return f'<div style="padding:12px 20px 20px;flex:none;display:flex;flex-direction:column;gap:8px">{x}</div>'
def tl(n): return f'{n:,}'.replace(',','.')+' TL'

# ---- etkileşimli yardımcılar ----
class Pick:
    """Dokununca seçilen düğmeler. single=True: gruptan yalnız biri."""
    def __init__(self): self.on=[]; self.groups=[]
    def group(self,options,selected=(),single=False):
        g=len(self.groups); ids=[]; out='<div style="display:flex;gap:8px;flex-wrap:wrap">'
        for o in options:
            i=len(self.on); ids.append(i); self.on.append(1 if o in selected else 0)
            out+=f'<button type="button" aria-pressed="{{{{p{i}}}}}" onClick="{{{{t{i}}}}}" style="min-height:44px;border-radius:999px;padding:0 14px;font-family:inherit;font-size:15px;font-weight:600;{{{{s{i}}}}}">{o}</button>'
        self.groups.append((ids,single))
        return out+'</div>'
    def js(self,extra_state='',extra_vals='',extra_methods=''):
        sel=f'background:{SOFT};color:#23272E;border:1px solid {ACC}'; no=f'background:{CARD};color:{INK};border:1px solid {LINE}'
        return f"""state = {{ on: {json.dumps(self.on)}{extra_state} }};
{extra_methods}
renderVals() {{
const groups = {json.dumps([[a,b] for a,b in self.groups])};
const v = {{}};
groups.forEach(([ids, single]) => ids.forEach((i) => {{
v['s'+i] = this.state.on[i] ? '{sel}' : '{no}';
v['p'+i] = this.state.on[i] ? 'true' : 'false';
v['t'+i] = () => this.setState((st) => {{ const on = st.on.slice(); if (single) {{ ids.forEach((k) => on[k] = 0); on[i] = 1; }} else {{ on[i] = on[i] ? 0 : 1; }} return {{ on }}; }});
}}));
{extra_vals}
return v;
}}"""
def baslik(x): return t(x,14,MUT,600)
BILGI=t('Sadece bilgi içindir. Ödeme uygulamadan yapılmaz.',14,MUT)
def stepper(key,label):
    b=f'width:48px;height:48px;border-radius:10px;border:1px solid {LINE};background:{CARD};color:{INK};font-size:24px;font-family:inherit'
    return card(row(t(label,16,INK,700),f'<div style="display:flex;align-items:center;gap:8px"><button type="button" aria-label="{label}: azalt" onClick="{{{{{key}dec}}}}" style="{b}">−</button><span style="min-width:30px;text-align:center;font-size:20px;font-weight:700">{{{{{key}}}}}</span><button type="button" aria-label="{label}: artır" onClick="{{{{{key}inc}}}}" style="{b}">+</button></div>'),'padding:8px 12px')

# 1 Rol seçimi
def role(to,ic,name,desc):
    return f'<a href="{to}.dc.html" style="display:flex;gap:14px;align-items:center;background:{CARD};border:1px solid {LINE};border-radius:16px;padding:18px;text-decoration:none;color:{INK}"><span style="width:56px;height:56px;border-radius:16px;background:{ACC};color:#fff;display:flex;align-items:center;justify-content:center;flex:none">{svg(I[ic],28)}</span><span style="flex:1"><span style="display:block;{HF};font-size:21px;font-weight:700">{name}</span><span style="display:block;font-size:15px;color:{MUT}">{desc}</span></span><span style="color:{MUT};display:flex">{svg(I["ok"],20)}</span></a>'
screen('Main','Rol seçimi',(
 f'<header style="padding:56px 20px 24px;flex:none"><span aria-hidden="true" style="width:64px;height:64px;border-radius:18px;background:{ACC};color:#fff;display:flex;align-items:center;justify-content:center;margin-bottom:20px">{svg(I["bina"],34)}</span><h1 style="{HF};font-size:38px;line-height:1.1;margin:0 0 8px">Sen kimsin?</h1>{t("Sana özel ekranı hazırlayalım.",17,MUT)}</header>',
 role('FirmaKayit','is','İnşaat firması','İş aç, teklifleri topla')+role('ProfilOlustur','kisi','Usta','İşleri gör, fiyat ver')+role('MalzemeciKayit','kutu','Malzemeci','Malzeme taleplerine fiyat ver')+''),gap=12)

# 2 Firma projeler
def proj(name,loc,items,st,to=None):
    c=card(row(yan(tile(name),t(name,18,INK,700)+t(loc,14,MUT)),st)+chips([chip(x,BG,INK) for x in items]))
    return f'<a href="{to}.dc.html" style="text-decoration:none;color:{INK}">{c}</a>' if to else c
screen('FirmaProjeler','Firma: Projelerim',(
 header('Projelerim','Örnek Yapı İnşaat',right=TOP),
 proj('Yıldız Apartmanı','Nilüfer, Bursa · 8 daire',['Elektrik','Tesisat','Mantolama','Boya'],chip('6 yeni teklif'),'FirmaProjeDetay')
 +proj('Çamlık Villaları','Mudanya, Bursa · 3 villa',['Seramik','Alçı'],chip('Teklife açık',OKS,OK))
 +proj('Merkez İş Hanı','Osmangazi, Bursa · 1.200 m²',['Çatı yalıtımı'],chip('Taslak',BG,MUT))),
 cta(btn(svg(I['arti'])+'Yeni iş aç','FirmaYeniIs'))+tabs('firma','Projelerim'))

# 3 İş aç
def item(n,q,who):
    return card(row(yan(tile(n),t(n,17,INK,700)+t(q,15,MUT)),chip(who)))
screen('FirmaIsAc','Firma: İş aç',(
 header('Yeni iş','Adım 2 / 4 · İş kalemleri','FirmaYeniIs'),
 item('Elektrik tesisatı','240 nokta','İşçilik + malzeme')+item('Sıhhi tesisat','8 daire','İşçilik + malzeme')+item('Mantolama','850 m² · 6 cm','İşçilik + malzeme')+item('İç cephe boya','1.900 m² · 2 kat','Sadece işçilik')
 +btn(svg(I['arti'])+'İş kalemi ekle','KategoriSec',False)
 +'<div style="display:flex;gap:10px">'+field('son','Son teklif tarihi','15.01.2027')+field('bas','İşe başlama','Şubat 2027')+'</div>'
 +btn('Fotoğraf ve çizim ekle',primary=False)),
 cta(btn('Devam et','FirmaMalzemeListesi')))

# 4 Teklifler
def quote(n,info,total,unit,note,sel=False):
    actions=f'<div style="display:flex;gap:8px"><div style="flex:1">{btn("✓ Seçildi" if sel else "Seç",primary=sel)}</div><div style="flex:1">{btn(svg(I["tel"],18)+"Ara",primary=False)}</div><div style="flex:1">{btn("Mesaj","Mesaj",False)}</div></div>'
    return card(row(yan(av(n),t('<a href="UstaVitrin.dc.html" style="display:inline-flex;align-items:center;min-height:44px">'+n+' ›</a>',17,INK,700)+t(info,14,MUT)),t(tl(total),19,INK,700)+t(unit,14,MUT))+note+actions, f'border:2px solid {ACC}' if sel else '')
screen('FirmaTeklifler','Firma: Teklifleri karşılaştır',(
 header('Mantolama','850 m² · Fiyatlar KDV hariç','FirmaProjeler'),
 seg('İşçilik')+
 quote('Yılmaz Yalıtım','6 kişi · 25 gün',297500,'350 TL/m²',chips([chip('İskele dahil',OKS,OK),chip('15 Ocak’a kadar geçerli',BG,INK)]),True)
 +quote('Demir Usta Ekibi','4 kişi · 30 gün',331500,'390 TL/m²',chips([chip('İskele dahil',OKS,OK),chip('2 yıl garanti',BG,INK)]))
 +quote('Kaya Mantolama','8 kişi · 20 gün',272000,'320 TL/m²',chips([chip('Dikkat: iskele dahil değil',WARNS,WARN)]))),
 cta(btn('Proje maliyetini gör','FirmaMaliyet'))+tabs('firma','Projelerim'))

# 5 Maliyet
items=[('Elektrik tesisatı',96000,74000),('Sıhhi tesisat',88000,112000),('Mantolama',297500,283665)]
ls=sum(x[1] for x in items); ms=sum(x[2] for x in items)
body=card(t('Seçilen teklifler · KDV hariç',15,'#23272E',600)+f'<div style="{HF};font-size:36px;font-weight:700;color:{INK}">{tl(ls+ms)}</div>'+row(t('İşçilik '+tl(ls),15,INK),t('Malzeme '+tl(ms),15,INK)),f'background:{SOFT};border-color:#E0E2E6')
for n,a,b in items: body+=card(row(yan(tile(n,36),t(n,17,INK,700)),t(tl(a+b),17,INK,700))+row(t('İşçilik',14,MUT),t(tl(a),14,MUT))+row(t('Malzeme',14,MUT),t(tl(b),14,MUT)))
body+=card(row(t('İç cephe boya',17,INK,700),chip('Teklif bekliyor',WARNS,WARN))+t('Toplama dahil değil',14,MUT))
screen('FirmaMaliyet','Firma: Proje maliyeti',(header('Proje maliyeti','Yıldız Apartmanı','FirmaTeklifler'),body),tabs('firma','Projelerim'))

# 6 Usta işler
def job(n,loc,q,tags,to=None):
    return card(row(yan(tile(n),t(n,18,INK,700)+t(loc,14,MUT)),t(q,17,INK,700))+chips(tags)+(btn('İşi incele',to,True) if to else btn('İncele',primary=False)))
flt=Pick()
screen('UstaIsler','Usta: İş fırsatları',(
 header('Sana uygun işler','Bursa · Mantolama, boya',right=ikon('UstaBildirimler','zil','Bildirimler')),
 flt.group(['Tümü', 'Mantolama', 'Boya'],['Tümü'],True).replace('flex-wrap:wrap','flex-wrap:nowrap;overflow-x:auto').replace('padding:0 14px;font-family:inherit;font-size:15px','padding:0 9px;white-space:nowrap;font-family:inherit;font-size:14px')
 +job('Mantolama','Nilüfer · Örnek Yapı · 12 km','850 m²',[chip('Son 3 gün',WARNS,WARN),chip('Şubat başlangıç',BG,INK)],'UstaIsDetay')
 +job('İç cephe boya','Nilüfer · Örnek Yapı · 12 km','1.900 m²',[chip('2 kat',BG,INK)])
 +job('Dış cephe boya','Osmangazi · Nova Yapı · 6 km','620 m²',[chip('İskele var',OKS,OK)])),
 tabs('usta','İşler'),js=flt.js())
# 7 Usta teklif
p=Pick()
screen('UstaTeklif','Usta: Teklif ver',(
 header('Teklif ver','Mantolama · 850 m² · Nilüfer','UstaIsDetay'),
 '<div style="display:flex;gap:10px">'+field('bf','Birim fiyat (TL/m²)','350')+field('sure','Süre (gün)','25')+'</div>'
 +card(row(t('Toplam işçilik',15,MUT,600),t(tl(297500),24,INK,700)))
 +t('Fiyata dahil olanlar',14,MUT,600)+p.group(['İskele','Sarf malzeme','Nakliye','Yemek'],['İskele','Sarf malzeme'])
 +check('kdv','Fiyatıma KDV dahil')
 +'<div style="display:flex;gap:10px">'+field('basla','Başlayabileceğim tarih','01.02.2027')+field('gec','Teklif geçerlilik','15.01.2027')+'</div>'
 +field('gar','Garanti (isteğe bağlı)','2 yıl')
 +field('not','Not (isteğe bağlı)','Keşfe hafta içi gelebilirim.')
 +btn('Malzeme listesi ekle',primary=False)),
 cta(btn('Teklifi gönder','UstaTekliflerim')+t('Firma numaranı görür ve seni arayabilir.',14,MUT)),gap=12,js=p.js())

# 8 Usta profil
def ph(x): return f'<div data-picture-slot style="height:104px;border-radius:12px;background:{LINE};color:{INK};display:flex;align-items:center;justify-content:center;font-size:14px">{x}</div>'
screen('UstaProfil','Usta: Profil',(
 header('Ahmet Yılmaz','Yılmaz Yalıtım · Nilüfer, Bursa'),
 card(row(t('14 yıl',26,INK,700)+t('deneyim',14,MUT),t('6 kişi',26,INK,700)+t('ekip',14,MUT)))
 +chips([chip('Mantolama'),chip('Çatı yalıtımı'),chip('Dış boya'),chip('Şubatta müsait',OKS,OK)])
 +t('Isı yalıtımı yapıyoruz. Bursa merkez ve Mudanya’ya gideriz.',16)
 +t('İşlerimden',15,MUT,600)+'<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">'+ph('Önce')+ph('Sonra')+ph('Çatı işi')+ph('Cephe işi')+'</div>'
 +btn(svg(I['arti'])+'Yaptığım işi ekle','IsEkle')+btn('Bilgilerimi düzenle','UstaDuzenle',False)+btn('Başkaları nasıl görüyor?','UstaVitrin',False)+btn('Ayarlar ve hesap','UstaAyarlar',False)),
 tabs('usta','Profil'),gap=12)

# 9 Malzemeci talepler
def req(n,loc,s,to=None):
    return card(row(yan(tile(n),t(n,17,INK,700)+t(loc,14,MUT)),s)+(btn('Fiyat gir',to) if to else btn('İncele',primary=False)))
screen('MalzemeTalepler','Malzemeci: Gelen talepler',(
 header('Gelen talepler','Örnek Yapı Market · Bursa',right='<div style="display:flex">'+ikon('MalzemeciBildirimler','zil','Bildirimler')+'</div>'),
 req('Mantolama seti, 850 m²','Örnek Yapı · Nilüfer · 5 kalem',chip('Yeni'),'MalzemeTeklif')
 +req('Elektrik malzemesi, 240 nokta','Örnek Yapı · Nilüfer · 14 kalem',chip('Yeni'))
 +req('Seramik, 320 m²','Nova Yapı · Mudanya · 3 kalem',chip('Son 2 gün',WARNS,WARN))),
 tabs('malzemeci','Talepler'))

# 10 Malzeme teklifi
mats=[('Yalıtım levhası 6 cm','893 m²',893,180,'m²'),('Yapıştırıcı 25 kg','170 torba',170,200,'torba'),('Sıva 25 kg','170 torba',170,225,'torba'),('Dübel','5.100 adet',5100,3,'adet'),('Donatı filesi','935 m²',935,25,'m²')]
sub_t=sum(q*p for _,_,q,p,_ in mats); ship=12000
assert sub_t+ship==283665
body=field('marka','Marka / model','[MARKA]')
for i,(n,ql,q,p,u) in enumerate(mats):
    inp=f'<input aria-label="{n} birim fiyatı" value="{p}" style="width:76px;height:44px;border:1px solid {LINE};border-radius:10px;padding:0 10px;font-size:16px;font-family:inherit;color:{INK};box-sizing:border-box">'
    body+=card(row(t(n,16,INK,700)+t(ql+' · '+tl(q*p),14,MUT),f'<div style="display:flex;align-items:center;gap:6px">{inp}<span style="font-size:13px;color:{MUT};width:44px;text-align:left">TL/{u}</span></div>'),'padding:8px 12px')
body+='<div style="display:flex;gap:10px">'+field('nak','Nakliye (TL)','12.000')+field('tes','Teslim (gün)','4')+'</div>'
body+=field('mgec','Teklif geçerlilik tarihi','05.01.2027')+check('mkdv','Fiyatlara KDV dahil')
screen('MalzemeTeklif','Malzemeci: Fiyat gir',(header('Fiyat gir','Mantolama seti · 850 m²','MalzemeTalepler'),body),
 cta(row(t('Genel toplam (KDV hariç)',15,MUT,600),t(tl(sub_t+ship),22,INK,700))+btn('Teklifi gönder','MalzemeTalepler')),gap=8)

screen('Giris','Telefonla giriş',(
 f'<header style="padding:72px 20px 24px;flex:none"><span aria-hidden="true" style="width:64px;height:64px;border-radius:18px;background:{ACC};color:#fff;display:flex;align-items:center;justify-content:center;margin-bottom:20px">{svg(I["bina"],34)}</span><h1 style="{HF};font-size:36px;line-height:1.1;margin:0 0 8px">Telefon numaranla gir</h1>{t("Sana SMS ile kod göndereceğiz.",17,MUT)}</header>',
 field('tel','Cep telefonu','05XX XXX XX XX')+check('kvkk','Aydınlatma metnini ve kullanım şartlarını okudum')+btn('Kod gönder','SmsKod')),gap=14)

p=Pick()
screen('ProfilOlustur','Usta: Kayıt',(
 header('Seni tanıyalım','Sadece 3 bilgi','Main'),
 field('ad','Ad soyad / ekip adı','Ahmet Yılmaz')+t('Mesleğin',14,MUT,600)+p.group(['Mantolama','Dış boya','Elektrik','Tesisat','Seramik','Alçı'],['Mantolama','Dış boya'])
 +t('Şehrin',14,MUT,600)+btn('Bursa · değiştir','SehirSec',False)
 +t('Ekip, fotoğraf ve belgeleri sonra profilinden ekleyebilirsin.',15,MUT)),cta(btn('Kaydet ve işleri gör','UstaIsler')),gap=12,js=p.js())

def mline(n,q): return card(row(t(n,16,INK,700),f'<input aria-label="{n} miktarı" value="{q}" style="width:120px;height:44px;border:1px solid {LINE};border-radius:10px;padding:0 10px;font-size:16px;font-family:inherit;color:{INK};box-sizing:border-box">'),'padding:8px 12px')
screen('FirmaMalzemeListesi','Firma: Malzeme listesi',(
 header('Malzeme listesi','Adım 3 / 4 · Mantolama 850 m²','FirmaIsAc'),
 t('Metraja göre hesaplandı. Değiştirebilirsin.',15,MUT)
 +mline('Yalıtım levhası 6 cm','893 m²')+mline('Yapıştırıcı 25 kg','170 torba')+mline('Sıva 25 kg','170 torba')+mline('Dübel','5.100 adet')+mline('Donatı filesi','935 m²')
 +btn(svg(I['arti'])+'Satır ekle',primary=False)
 +card(t('Elektrik ve tesisat',16,INK,700)+t('Liste otomatik çıkmaz. Kendi listeni yükle ya da ustadan iste.',14,MUT)+btn('Liste yükle (foto, PDF, Excel)',primary=False))),
 cta(btn('Devam et','FirmaSartlar')),gap=8)

def mquote(n,info,total,note,sel=False):
    a=f'<div style="display:flex;gap:8px"><div style="flex:1">{btn("✓ Seçildi" if sel else "Seç",primary=sel)}</div><div style="flex:1">{btn(svg(I["tel"],18)+"Ara",primary=False)}</div><div style="flex:1">{btn("Mesaj","Mesaj",False)}</div></div>'
    return card(row(yan(av(n),t('<a href="MalzemeciVitrin.dc.html" style="display:inline-flex;align-items:center;min-height:44px">'+n+' ›</a>',17,INK,700)+t(info,14,MUT)),t(tl(total),19,INK,700))+note+a, f'border:2px solid {ACC}' if sel else '')
screen('FirmaMalzemeTeklifleri','Firma: Malzeme teklifleri',(
 header('Mantolama','Nakliye dahil · KDV hariç','FirmaProjeler'),
 seg('Malzeme')
 +mquote('Örnek Yapı Market','5/5 kalem · 4 günde teslim',283665,chips([chip('05.01’e kadar geçerli',BG,INK)]),True)
 +mquote('Marmara Yapı','5/5 kalem · 2 günde teslim',301200,chips([chip('10.01’e kadar geçerli',BG,INK)]))
 +mquote('Bursa İzolasyon','4/5 kalem · 6 günde teslim',271400,chips([chip('Dikkat: dübel fiyatı yok',WARNS,WARN)]))),
 cta(btn('Proje maliyetini gör','FirmaMaliyet'))+tabs('firma','Projelerim'))

def person(n,info,tags): return card(row(yan(av(n),t(n,17,INK,700)+t(info,14,MUT)),'')+chips(tags)+'<div style="display:flex;gap:8px"><div style="flex:1">'+btn('Profili gör','UstaVitrin',False)+'</div><div style="flex:1">'+btn('İşime davet et')+'</div></div>')
flt=Pick()
screen('FirmaAra','Firma: Usta ve malzemeci ara',(
 header('Ara','Bursa',right=TOP),
 field('q','Meslek, isim veya malzeme','Mantolama')+flt.group(['Usta', 'Malzemeci'],['Usta'],True).replace('flex-wrap:wrap','flex-wrap:nowrap;overflow-x:auto').replace('padding:0 14px;font-family:inherit;font-size:15px','padding:0 9px;white-space:nowrap;font-family:inherit;font-size:14px')
 +person('Yılmaz Yalıtım','6 kişilik ekip · 12 km',[chip('Mantolama'),chip('Şubatta müsait',OKS,OK)])
 +person('Demir Usta Ekibi','4 kişilik ekip · 8 km',[chip('Mantolama'),chip('Alçı')])),
 tabs('firma','Ara'),js=flt.js())
screen('UstaIsDetay','Usta: İş detayı',(
 header('Mantolama','Örnek Yapı · Nilüfer','UstaIsler'),
 '<div data-picture-slot style="height:150px;border-radius:12px;background:'+LINE+';display:flex;align-items:center;justify-content:center;font-size:14px;flex:none">Bina fotoğrafı</div>'
 +btn('Firmayı tanı: Örnek Yapı','FirmaVitrin',False)
 +card(t('Ödeme: aşamalı (bilgi)',15,INK,700)+t('Elektrik ve su firmadan · İskeleyi usta kurar',14,MUT))
 +card(row(t('Metraj',14,MUT),t('850 m²',16,INK,700))+row(t('Kalınlık',14,MUT),t('6 cm (projeye göre)',16,INK,700))+row(t('Bina',14,MUT),t('8 daire, 4 kat',16,INK,700))+row(t('Başlangıç',14,MUT),t('Şubat 2027',16,INK,700))+row(t('Son teklif',14,MUT),t('15.01.2027',16,INK,700)))),
 cta(btn('Teklif ver','UstaTeklif')+btn('Firmaya mesajla sor','UstaMesaj',False)))

def mine(n,info,price,st,extra): return card(row(t(n,17,INK,700)+t(info,14,MUT),t(price,17,INK,700))+chips([st])+extra)
screen('UstaTekliflerim','Usta: Tekliflerim',(
 header('Tekliflerim','Yılmaz Yalıtım'),
 mine('Mantolama · 850 m²','Örnek Yapı · Nilüfer',tl(297500),chip('Seçildin',OKS,OK),'<div style="display:flex;gap:8px"><div style="flex:1">'+btn(svg(I['tel'],18)+'Firmayı ara')+'</div><div style="flex:1">'+btn('Mesaj','UstaMesaj',False)+'</div></div>')
 +mine('Dış boya · 620 m²','Nova Yapı · Osmangazi','[FİYAT]',chip('Bekliyor',BG,INK),'<div style="display:flex;gap:8px"><div style="flex:1">'+btn('Güncelle',primary=False)+'</div><div style="flex:1">'+btn('Geri çek',primary=False)+'</div></div>')
 +mine('Çatı yalıtımı · 300 m²','Merkez İnşaat · Mudanya','[FİYAT]',chip('Süresi doldu',WARNS,WARN),btn('Yeniden teklif ver','UstaTeklif',False))
 +mine('İç cephe boya · 400 m²','Nova Yapı · Nilüfer','[FİYAT]',chip('Başkası seçildi',BG,MUT),'')),
 tabs('usta','Tekliflerim'))

def bubble(x,me=False):
    return f'<div style="align-self:{"flex-end" if me else "flex-start"};max-width:78%;background:{ACC if me else CARD};color:{"#fff" if me else INK};border:1px solid {ACC if me else LINE};border-radius:{"18px 18px 4px 18px" if me else "18px 18px 18px 4px"};padding:10px 14px;font-size:16px">{x}</div>'
screen('Mesaj','Mesajlaşma',(
 header('Yılmaz Yalıtım','Mantolama · Yıldız Apartmanı','Mesajlar',ikon('Sikayet','ayar','Şikayet et veya engelle')),
 bubble('Merhaba, iskele fiyata dahil mi?',True)+bubble('Dahil. Cuma günü keşfe gelebilirim.')+bubble('Cuma 10:00 uygun.',True)+bubble('Tamam, gelmeden ararım.')),
 '<div style="display:flex;gap:8px;padding:0 20px 8px">'+'<div style="flex:1">'+btn(svg(I['tel'],18)+'Ara',primary=False)+'</div><div style="flex:1">'+btn('WhatsApp',primary=False)+'</div></div>'
 +cta('<div style="display:flex;gap:8px;align-items:flex-end">'+field('msg','Mesaj','')+'<div style="width:96px">'+btn('Gönder')+'</div></div>'))

def note(a,b,to): return f'<a href="{to}.dc.html" style="text-decoration:none;color:{INK}">'+card(t(a,16,INK,700)+t(b,14,MUT))+'</a>'
screen('Bildirimler','Bildirimler',(
 header('Bildirimler','','FirmaProjeler'),
 note('Yeni işçilik teklifi','Kaya Mantolama · 10 dakika önce','FirmaTeklifler')+note('Yeni malzeme teklifi','Örnek Yapı Market · 1 saat önce','FirmaMalzemeTeklifleri')+note('Son teklif tarihi yaklaşıyor','İç cephe boya için teklif yok. Usta davet et.','FirmaAra')),'')

LINKS={'Profilimi düzenle':'FirmaProfil','Bildirim tercihleri':'BildirimAyar','Numaram kime görünsün':'Gizlilik','Şehir ve ilçe':'SehirSec'}
def setting(x): return f'<a href="{LINKS[x]}.dc.html" style="min-height:52px;display:flex;align-items:center;justify-content:space-between;background:{CARD};border:1px solid {LINE};border-radius:12px;padding:0 16px;font-size:16px;color:{INK};text-decoration:none">{x}<span style="display:flex;color:{MUT}">{svg(I["ok"],18)}</span></a>' if x in LINKS else f'<button type="button" style="min-height:52px;text-align:left;background:{CARD};border:1px solid {LINE};border-radius:12px;padding:0 16px;font-family:inherit;font-size:16px;color:{INK}">{x}</button>'
screen('Ayarlar','Profil ve ayarlar',(
 header('Profil ve ayarlar','Örnek Yapı İnşaat','FirmaProjeler'),
 ''.join(setting(x) for x in ['Profilimi düzenle','Şehir ve ilçe','Bildirim tercihleri','Numaram kime görünsün','Engellediğim kişiler','Sorun bildir / bize ulaş','Gizlilik ve kullanım şartları','Çıkış yap'])
 +f'<button type="button" style="min-height:52px;background:none;border:1px solid #9B1C1C;color:#9B1C1C;border-radius:12px;font-family:inherit;font-size:16px;font-weight:700">Hesabımı sil</button>'),'')

p=Pick()

 
# Usta: ekip ve müsaitlik
p=Pick()
body=(field('uad','Ad soyad / ekip adı','Yılmaz Yalıtım')
 +baslik('Mesleklerim')+p.group(['Mantolama','Çatı yalıtımı','Dış boya','Alçı','Elektrik','Tesisat','Seramik'],['Mantolama','Çatı yalıtımı','Dış boya'])
 +field('dyil','Deneyim (yıl)','14')+field('dhak','Kendini tanıt (isteğe bağlı)','Isı yalıtımı yapıyoruz.')
 +stepper('usta','Usta')+stepper('kalfa','Kalfa')+stepper('yard','Çırak / yardımcı')
 +card(row(t('Ekip toplamı',15,MUT,600),t('{{toplam}} kişi',22,INK,700)))
 +baslik('Ne zaman çalışabilirsin?')+p.group(['Hemen','Şu tarihten sonra','Doluyum'],['Şu tarihten sonra'],True)
 +field('musait','Müsait olduğum tarih','01.02.2027')
)
js=p.js(', usta: 2, kalfa: 2, yard: 2',
"""['usta','kalfa','yard'].forEach((k) => { v[k] = this.state[k]; v[k+'inc'] = () => this.setState({ [k]: this.state[k] + 1 }); v[k+'dec'] = () => this.setState({ [k]: Math.max(0, this.state[k] - 1) }); });
v.toplam = this.state.usta + this.state.kalfa + this.state.yard;""")
screen('UstaDuzenle','Usta: Ekip ve müsaitlik',(header('Ekibim','1 / 2 · Ekip ve müsaitlik','UstaProfil'),body),cta(btn('Devam et','UstaSartlar')),js=js)

# Usta: çalışma şartları
p=Pick()
body=(baslik('Kabul ettiğim ödeme')+p.group(['Nakit / havale','Aşamalı','Vadeli / çek / senet','Daire karşılığı','Görüşülür'],['Nakit / havale','Aşamalı'])+BILGI
 +baslik('Belge ve kayıt')+p.group(['SGK’lı ekip','Fatura keserim','MYK belgem var'],['Fatura keserim','MYK belgem var'])
 +baslik('Şehir dışı iş')+p.group(['Gitmem','Konaklama verilirse','Her yere giderim'],['Konaklama verilirse'],True)
 +btn('Şehir ve ilçelerimi seç','SehirSec',False)+btn('Belge ve iş fotoğrafı ekle',primary=False))
screen('UstaSartlar','Usta: Çalışma şartları',(header('Çalışma şartlarım','2 / 2','UstaDuzenle'),body),cta(btn('Kaydet','UstaProfil')),js=p.js())

# Firma: şantiye şartları ve ödeme
p=Pick()
body=(t('İsteğe bağlı. Boş bırakıp yayınlayabilirsin.',15,MUT)
 +baslik('Ödeme şekli')+p.group(['Nakit / havale','Aşamalı','Vadeli / çek / senet','Daire karşılığı','Görüşülür'],['Aşamalı'])+BILGI
 +baslik('Şantiyede firmanın verdikleri')+p.group(['Elektrik ve su','İskele','Vinç / asansör','Yemek','Konaklama'],['Elektrik ve su'])
 +baslik('Ustadan istenenler')+p.group(['SGK’lı ekip','Fatura','MYK belgesi','Önce keşif'],['SGK’lı ekip','Önce keşif'])
 +check('araAc','Teklif verenler beni arayabilsin'))
screen('FirmaSartlar','Firma: Şartlar ve ödeme',(header('Şartlar ve ödeme','Adım 4 / 4','FirmaMalzemeListesi'),body),cta(btn('İşi yayınla','FirmaProjeler')),js=p.js())

# İş kalemi: meslek seçimi
p=Pick()
body=''
for ad,liste in [('Hazırlık ve kaba inşaat',['Yıkım','Hafriyat','Kalıp','Demir','Beton','Duvar','Çatı','İskele']),
 ('Tesisat',['Elektrik','Sıhhi tesisat','Isıtma','Doğalgaz','Klima','Asansör','Yangın','Güneş paneli']),
 ('Yalıtım',['Mantolama','Su yalıtımı','Çatı yalıtımı','Ses yalıtımı']),
 ('İnce işler',['Sıva','Alçı','Şap','Seramik','Mermer','Parke','Boya','Asma tavan']),
 ('Doğrama ve montaj',['PVC','Alüminyum','Cam','Çelik kapı','İç kapı','Mutfak dolabı','Demir doğrama','Peyzaj'])]:
    body+=baslik(ad)+p.group(liste,['Mantolama'] if ad=='Yalıtım' else [])
body+=field('diger','Listede yoksa yaz','')
screen('KategoriSec','İş kalemi: Meslek seç',(header('Hangi iş?','Birden fazla seçebilirsin','FirmaIsAc'),body),cta(btn('Devam: miktarları gir','KalemDetay')),gap=8,js=p.js())

# Şehir seçimi: 81 il, arama çalışır
ILLER=['Adana','Adıyaman','Afyonkarahisar','Ağrı','Amasya','Ankara','Antalya','Artvin','Aydın','Balıkesir','Bilecik','Bingöl','Bitlis','Bolu','Burdur','Bursa','Çanakkale','Çankırı','Çorum','Denizli','Diyarbakır','Edirne','Elazığ','Erzincan','Erzurum','Eskişehir','Gaziantep','Giresun','Gümüşhane','Hakkari','Hatay','Isparta','Mersin','İstanbul','İzmir','Kars','Kastamonu','Kayseri','Kırklareli','Kırşehir','Kocaeli','Konya','Kütahya','Malatya','Manisa','Kahramanmaraş','Mardin','Muğla','Muş','Nevşehir','Niğde','Ordu','Rize','Sakarya','Samsun','Siirt','Sinop','Sivas','Tekirdağ','Tokat','Trabzon','Tunceli','Şanlıurfa','Uşak','Van','Yozgat','Zonguldak','Aksaray','Bayburt','Karaman','Kırıkkale','Batman','Şırnak','Bartın','Ardahan','Iğdır','Yalova','Karabük','Kilis','Osmaniye','Düzce']
assert len(ILLER)==81 and len(set(ILLER))==81
body=(f'<div style="display:flex;flex-direction:column;gap:4px;position:sticky;top:0;background:{BG};padding-bottom:4px"><label for="ara" style="font-size:13px;color:{MUT};font-weight:600">İl ara</label><input id="ara" value="{{{{q}}}}" onInput="{{{{ara}}}}" style="height:48px;border:1px solid {LINE};border-radius:10px;padding:0 12px;font-size:16px;font-family:inherit;color:{INK}"></div>'
 +f'<sc-for list="{{{{iller}}}}" as="il" hint-placeholder-count="10"><a href="IlceSec.dc.html" style="min-height:48px;flex:none;display:flex;align-items:center;padding:0 14px;background:{CARD};border:1px solid {LINE};border-radius:10px;color:{INK};text-decoration:none;font-size:16px">{{{{il.ad}}}}</a></sc-for>')
js=f"""state = {{ q: '' }};
renderVals() {{
const all = {json.dumps(ILLER,ensure_ascii=False)}.slice().sort((a, b) => a.localeCompare(b, 'tr'));
const q = this.state.q.toLocaleLowerCase('tr');
return {{ q: this.state.q, ara: (e) => this.setState({{ q: e.target.value }}), iller: all.filter((x) => x.toLocaleLowerCase('tr').startsWith(q)).map((ad) => ({{ ad }})) }};
}}"""
screen('SehirSec','Şehir seç',(header('Şehir seç','81 il','ProfilOlustur'),body),'',gap=6,js=js)

p=Pick()
body=(p.group(['Tüm Bursa'],[])+baslik('İlçeler')+p.group(['Büyükorhan','Gemlik','Gürsu','Harmancık','İnegöl','İznik','Karacabey','Keles','Kestel','Mudanya','Mustafakemalpaşa','Nilüfer','Orhaneli','Orhangazi','Osmangazi','Yenişehir','Yıldırım'],['Nilüfer','Osmangazi','Mudanya'])
 +baslik('Başka şehirde de çalışıyor musun?')+btn(svg(I['arti'])+'Şehir ekle','SehirSec',False))
screen('IlceSec','İlçe seç',(header('Bursa','Çalıştığın ilçeler','SehirSec'),body),cta(btn('Kaydet','UstaProfil')),js=p.js())

# Firma profili
p=Pick()
body=(field('funvan','Firma adı','Örnek Yapı İnşaat')+'<div style="display:flex;gap:10px">'+field('fyet','Yetkili','[AD SOYAD]')+field('fyil','Kuruluş yılı','[YIL]')+'</div>'
 +field('fadres','Ofis adresi','Nilüfer, Bursa')+baslik('Ne iş yapıyorsunuz?')+p.group(['Konut','Ticari bina','Kentsel dönüşüm','Tadilat','Taahhüt'],['Konut','Kentsel dönüşüm'])
 +field('fhak','Firmayı tanıtın','Bursa’da konut projeleri yapıyoruz.')+btn(svg(I['arti'])+'Proje ekle','FirmaIsEkle')+btn('Başkaları nasıl görüyor?','FirmaVitrin',False)+btn('Ayarlar','Ayarlar',False))
screen('FirmaProfil','Firma: Profil',(header('Firma profili','','FirmaProjeler'),body),tabs('firma','Profil'),js=p.js())

# Malzemeci profili
p=Pick()
body=(btn(svg(I['arti'])+'Ürün veya iş fotoğrafı ekle','MalzemeciEkle')+btn('Başkaları nasıl görüyor?','MalzemeciVitrin',False)+field('munvan','Mağaza adı','Örnek Yapı Market')+field('madres','Adres','Osmangazi, Bursa')
 +baslik('Sattıklarım')+p.group(['Yalıtım','Elektrik','Tesisat','Seramik','Boya','Kaba malzeme','Doğrama'],['Yalıtım','Elektrik'])
 +field('mmarka','Markalar / bayilikler','[MARKALAR]')
 +baslik('Teslimat')+p.group(['Kendi aracım','Vinçli indirme','Kata taşıma','Gel al'],['Kendi aracım'])
 +baslik('Ödeme')+p.group(['Nakit / havale','Kredi kartı / taksit','Vadeli / çek / senet','Görüşülür'],['Nakit / havale','Kredi kartı / taksit'])+BILGI
 +btn('Teslimat bölgelerini seç','SehirSec',False)+btn('Ayarlar','MalzemeciAyarlar',False))
screen('MalzemeciProfil','Malzemeci: Profil',(header('Mağaza profili','','MalzemeTalepler'),body),tabs('malzemeci','Profil'),js=p.js())

# Ayar ekranları
p=Pick()
body=''
for x,a in [('Bana uygun yeni iş veya talep',['Açık']),('Yeni teklif',['Açık']),('Mesajlar',['Açık']),('Son teklif tarihi hatırlatması',['Açık'])]:
    body+=card(t(x,16,INK,700)+p.group(['Açık'],a))
screen('BildirimAyar','Bildirim tercihleri',(header('Bildirimler','Hangileri gelsin?','Ayarlar'),body),'',gap=8,js=p.js())

p=Pick()
body=(baslik('Numaramı kim görsün?')+p.group(['Kurala göre','Herkes','Sadece mesaj'],['Kurala göre'],True)
 +t('Kurala göre: teklif verince veya teklif seçilince görünür.',15,MUT)
 +baslik('WhatsApp ile ulaşılabilsin mi?')+p.group(['Evet','Hayır'],['Evet'],True))
screen('Gizlilik','Numara gizliliği',(header('Numara gizliliği','','Ayarlar'),body),'',js=p.js())

# ---- herkese açık profiller ----
def foto(x,h=110,w=''): return f'<div data-picture-slot style="height:{h}px;{w}border-radius:10px;background:{LINE};color:{INK};display:flex;align-items:center;justify-content:center;font-size:14px;flex:none">{x}</div>'
def iki(a,b): return f'<div style="display:flex;gap:8px"><div style="flex:1">{a}</div><div style="flex:1">{b}</div></div>'
def iskarti(baslik_,bilgi,etiket,to):
    return f'<a href="{to}.dc.html" style="text-decoration:none;color:{INK}">'+card(foto('Fotoğraf')+t(baslik_,16,INK,700)+t(bilgi,14,MUT)+chips([etiket]))+'</a>'
KENDI=chip('Kendi ekledi',BG,MUT); UYG=chip('Uygulamadan eşleşti',OKS,OK)
def sekmeli(adlar,paneller):
    out=f'<div style="display:flex;gap:8px">'
    for i,a in enumerate(adlar):
        out+=f'<button type="button" aria-pressed="{{{{p{i}}}}}" onClick="{{{{t{i}}}}}" style="flex:1;min-height:44px;border-radius:10px;font-family:inherit;font-size:15px;font-weight:700;{{{{s{i}}}}}">{a}</button>'
    out+='</div>'
    for i,p_ in enumerate(paneller):
        out+=f'<sc-if value="{{{{a{i}}}}}" hint-placeholder-val="{{{{ {"true" if i==0 else "false"} }}}}"><div style="display:flex;flex-direction:column;gap:10px">{p_}</div></sc-if>'
    js=f"""state = {{ tab: 0 }};
renderVals() {{
const v = {{}};
__SIRA__.forEach((i) => {{
const on = this.state.tab === i;
v['a'+i] = on; v['p'+i] = on ? 'true' : 'false';
v['s'+i] = on ? 'background:{SOFT};color:#23272E;border:1px solid {ACC}' : 'background:{CARD};color:{INK};border:1px solid {LINE}';
v['t'+i] = () => this.setState({{ tab: i }});
}});
return v;
}}"""
    return out,js.replace("__SIRA__",str(list(range(len(paneller)))))
def ozet(*cift):
    def h(x,y): return f'<div style="flex:1;text-align:center">{t(x,22,INK,700)}{t(y,13,MUT)}</div>'
    return card('<div style="display:flex">'+''.join(h(x,y) for x,y in cift)+'</div>')

# Usta vitrini
body,js=sekmeli(['İşler','Hakkında'],[
 iskarti('Cephe mantolaması · 620 m²','Nilüfer, Bursa · Ekim 2026',UYG,'IsGoster')+iskarti('Teras su yalıtımı · 140 m²','Mudanya, Bursa · 2025',KENDI,'IsGoster'),
 card(t('Ekip: 2 usta, 2 kalfa, 2 yardımcı',15)+t('Müsait: 01.02.2027’den sonra',15)+t('Çalıştığı yerler: Nilüfer, Osmangazi, Mudanya',15)+t('Fatura keser · MYK belgesi ekli',15)+t('Kabul ettiği ödeme (bilgi): nakit / havale, aşamalı',15))])
screen('UstaVitrin','Profil: Usta',(
 header('Yılmaz Yalıtım','Mantolama, çatı, dış boya · Bursa','FirmaAra'),
 ozet(('14','yıl deneyim'),('6','kişilik ekip'))+body),
 cta(iki(btn('Mesaj','Mesaj',False),btn('İşime davet et'))+t('“Ara” butonu teklif verince görünür.',14,MUT)+btn('Şikayet et veya engelle','Sikayet',False)),js=js)

# Firma vitrini
body,js=sekmeli(['Projeler','Açık işler'],[
 iskarti('Yıldız Apartmanı','Nilüfer · 8 daire · Devam ediyor',chip('Devam ediyor',WARNS,WARN),'FirmaIsGoster')+iskarti('Park Konutları','Osmangazi · 24 daire · 2025',chip('Tamamlandı',OKS,OK),'FirmaIsGoster'),
 card(row(t('Mantolama · 850 m²',16,INK,700)+t('Nilüfer · son 15.01.2027',14,MUT),'')+btn('İşi incele','UstaIsDetay'))+card(row(t('İç cephe boya · 1.900 m²',16,INK,700)+t('Nilüfer · son 15.01.2027',14,MUT),'')+btn('İşi incele','UstaIsDetay',False))])
screen('FirmaVitrin','Profil: Firma',(
 header('Örnek Yapı İnşaat','Konut, kentsel dönüşüm · Nilüfer, Bursa','UstaIsDetay'),
 ozet(('[YIL]','kuruluş'),('2','açık iş'))+t('Bursa’da konut projeleri yapıyoruz.',16)+body),
 cta(btn('Mesaj gönder','Mesaj')+btn('Şikayet et veya engelle','Sikayet',False)),js=js)

# Malzemeci vitrini
body,js=sekmeli(['Ürün ve işler','Hakkında'],[
 card(foto('Fotoğraf')+t('Yalıtım levhası ve yapıştırıcı',16,INK,700)+t('Depoda hazır',14,MUT))+card(foto('Fotoğraf')+t('Vinçli teslimat · Nilüfer',16,INK,700)+t('8 daireli bina',14,MUT)),
 card(t('Teslimat: kendi aracı',15)+t('Kabul ettiği ödeme (bilgi): nakit / havale, kredi kartı',15)+t('Markalar: [MARKALAR]',15))+foto('Mağaza fotoğrafı',140)])
screen('MalzemeciVitrin','Profil: Malzemeci',(
 header('Örnek Yapı Market','Yalıtım, elektrik · Osmangazi, Bursa','FirmaMalzemeTeklifleri'),body),
 cta(iki(btn('Mesaj','Mesaj',False),btn('Fiyat iste','FirmaMalzemeListesi'))+btn('Şikayet et veya engelle','Sikayet',False)),js=js)

# İş detayları
screen('IsGoster','Ustanın işi',(
 header('Cephe mantolaması','Yılmaz Yalıtım · Nilüfer','UstaVitrin'),
 foto('Önce',190)+foto('Sonra',190)+card(row(t('Metraj',14,MUT),t('620 m²',16,INK,700))+row(t('Süre',14,MUT),t('22 gün',16,INK,700))+row(t('Tarih',14,MUT),t('Ekim 2026',16,INK,700)))
 +t('6 cm levha ile cephe mantolaması ve dış boya.',16)+chips([UYG])+btn('Şikayet et','Sikayet',False)),cta(btn('Benzer işim var, davet et')))
screen('FirmaIsGoster','Firmanın projesi',(
 header('Park Konutları','Örnek Yapı · Osmangazi','FirmaVitrin'),
 foto('Bina',220)+iki(foto('Cephe',110),foto('Daire içi',110))+card(row(t('Daire',14,MUT),t('24',16,INK,700))+row(t('Durum',14,MUT),t('Tamamlandı, 2025',16,INK,700)))
 +t('Kaba ve ince işleri tamamlanan konut projesi.',16)),'')

# İş ekleme (usta ve firma aynı formu kullanır)
screen('IsEkle','Yaptığın işi ekle',(
 header('İş ekle','Profilinde görünür','UstaProfil'),
 iki(foto('+ Önce',110),foto('+ Sonra',110))+btn('Daha fazla fotoğraf',primary=False)
 +field('ib','İşin adı','Cephe mantolaması')+'<div style="display:flex;gap:10px">'+field('im','Metraj','620 m²')+field('it','Tarih','Ekim 2026')+'</div>'
 +field('iy','İlçe','Nilüfer')+field('ia','Kısa açıklama (isteğe bağlı)','')
 +t('Açık adres, yüz ve araç plakası görünen fotoğraf ekleme.',14,MUT)),cta(btn('Yayınla','UstaVitrin')),gap=10)

screen('MalzemeciEkle','Malzemeci: Fotoğraf ekle',(
 header('Fotoğraf ekle','Profilinde görünür','MalzemeciProfil'),
 foto('+ Fotoğraf ekle',190)+field('ea','Ne ekliyorsun?','Yalıtım levhası')+field('eb','Kısa açıklama (isteğe bağlı)','')
 +t('Ürün, mağaza ya da teslimat fotoğrafı ekleyebilirsin.',14,MUT)),cta(btn('Yayınla','MalzemeciVitrin')),gap=10)

p=Pick()
screen('FirmaIsEkle','Firma: Proje ekle',(
 header('Proje ekle','Firma profilinde görünür','FirmaProfil'),
 foto('+ Fotoğraf ekle',140)+field('pa','Projenin adı','Park Konutları')+'<div style="display:flex;gap:10px">'+field('pi','İlçe','Osmangazi')+field('pd','Daire / m²','24 daire')+'</div>'
 +baslik('Durum')+p.group(['Devam ediyor','Tamamlandı'],['Tamamlandı'],True)+field('py','Teslim yılı','2025')+field('pn','Kısa açıklama (isteğe bağlı)','')),
 cta(btn('Yayınla','FirmaVitrin')),gap=10,js=p.js())

# ---- inceleme sonrası eksikler ----
def kayit(x): return f'<header style="padding:72px 20px 20px;flex:none"><h1 style="{HF};font-size:34px;line-height:1.1;margin:0 0 8px">{x}</h1></header>'
screen('SmsKod','SMS kodu',(kayit('Kodu gir')[:],t('05XX numaralı telefona 6 haneli kod gönderdik.',16,MUT)+field('kod','SMS kodu','')+btn('Onayla','Main')+btn('Kodu tekrar gönder',primary=False)),gap=14)

screen('FirmaKayit','Firma: Kayıt',(header('Firmanı tanıyalım','Sadece 3 bilgi','Main'),
 field('k1','Firma adı','Örnek Yapı İnşaat')+field('k2','Yetkili adı','')+baslik('Şehrin')+btn('Bursa · değiştir','SehirSec',False)+t('Diğer bilgileri sonra profilden ekleyebilirsin.',15,MUT)),cta(btn('Kaydet','FirmaProjeler')),gap=12)
p=Pick()
screen('MalzemeciKayit','Malzemeci: Kayıt',(header('Mağazanı tanıyalım','Sadece 3 bilgi','Main'),
 field('k3','Mağaza adı','Örnek Yapı Market')+baslik('Ne satıyorsun?')+p.group(['Yalıtım','Elektrik','Tesisat','Seramik','Boya','Kaba malzeme','Doğrama'],['Yalıtım'])+baslik('Şehrin')+btn('Bursa · değiştir','SehirSec',False)),cta(btn('Kaydet','MalzemeTalepler')),gap=12,js=p.js())

p=Pick()
screen('FirmaYeniIs','Firma: Yeni iş, proje bilgisi',(header('Yeni iş','Adım 1 / 4 · Proje bilgisi','FirmaProjeler'),
 field('y1','Projenin adı','Yıldız Apartmanı')+'<div style="display:flex;gap:10px">'+field('y2','İl','Bursa')+field('y3','İlçe','Nilüfer')+'</div>'+field('y4','Mahalle','')
 +baslik('Bina tipi')+p.group(['Apartman','Villa','İş yeri','Diğer'],['Apartman'],True)
 +'<div style="display:flex;gap:10px">'+field('y5','Daire','8')+field('y6','Kat','4')+field('y7','Toplam m²','[M²]')+'</div>'+btn('Fotoğraf ve çizim ekle',primary=False)),cta(btn('Devam et','FirmaIsAc')),js=p.js())

p=Pick()
screen('KalemDetay','Firma: İş kalemi detayı',(header('Mantolama','Miktar ve kapsam','KategoriSec'),
 '<div style="display:flex;gap:10px">'+field('d1','Miktar','850')+field('d2','Kalınlık (projeden)','6 cm')+'</div>'+baslik('Birim')+p.group(['m²','mt','adet','nokta','daire','götürü'],['m²'],True)
 +baslik('Ne istiyorsun?')+p.group(['İşçilik + malzeme','Sadece işçilik','Sadece malzeme'],['İşçilik + malzeme'],True)+field('d3','Açıklama (isteğe bağlı)','')),cta(btn('Kalemi ekle','FirmaIsAc')),js=p.js())

def kalem(n,q,st,butonlar): return card(row(yan(tile(n),t(n,17,INK,700)+t(q,14,MUT)),st)+butonlar)
screen('FirmaProjeDetay','Firma: Proje detayı',(header('Yıldız Apartmanı','Nilüfer · 8 daire','FirmaProjeler'),
 kalem('Mantolama','850 m²',chip('3 işçilik · 3 malzeme'),iki(btn('Teklifler','FirmaTeklifler'),btn('Kalemi kapat',primary=False)))
 +kalem('Elektrik tesisatı','240 nokta',chip('Seçildi',OKS,OK),btn('Teklifler','FirmaTeklifler',False))
 +kalem('Sıhhi tesisat','8 daire',chip('Seçildi',OKS,OK),btn('Teklifler','FirmaTeklifler',False))
 +kalem('İç cephe boya','1.900 m²',chip('Teklif yok',WARNS,WARN),iki(btn('Usta davet et','FirmaAra'),btn('Düzenle','KalemDetay',False)))
 +btn('Proje maliyetini gör','FirmaMaliyet',False)),tabs('firma','Projelerim'))

def sohbet(kim,son,to,yeni=False): return f'<a href="{to}.dc.html" style="text-decoration:none;color:{INK}">'+card(row(yan(av(kim),t(kim,16,INK,700)+t(son,14,MUT)),chip('Yeni') if yeni else ''))+'</a>'
screen('Mesajlar','Firma: Mesajlar',(header('Mesajlar','Örnek Yapı İnşaat','FirmaProjeler'),sohbet('Yılmaz Yalıtım','Tamam, gelmeden ararım.','Mesaj',True)+sohbet('Örnek Yapı Market','Levha cuma hazır.','Mesaj')),tabs('firma',''))
screen('UstaMesajlar','Usta: Mesajlar',(header('Mesajlar','Yılmaz Yalıtım'),sohbet('Örnek Yapı İnşaat','Cuma 10:00 uygun.','UstaMesaj',True)),tabs('usta','Mesajlar'))
screen('MalzemeciMesajlar','Malzemeci: Mesajlar',(header('Mesajlar','Örnek Yapı Market','MalzemeTalepler'),sohbet('Örnek Yapı İnşaat','Levha ne zaman gelir?','MalzemeciMesaj',True)),tabs('malzemeci','Mesajlar'))
for ad,geri,konu,balon in [('UstaMesaj','UstaMesajlar','Mantolama · Yıldız Apartmanı',[('Merhaba, iskele fiyata dahil mi?',0),('Dahil. Cuma keşfe gelebilirim.',1),('Cuma 10:00 uygun.',0)]),('MalzemeciMesaj','MalzemeciMesajlar','Mantolama seti · 850 m²',[('Levha ne zaman gelir?',0),('Onaydan 4 gün sonra.',1)])]:
    screen(ad,'Mesajlaşma',(header('Örnek Yapı İnşaat',konu,geri,ikon('Sikayet','ayar','Şikayet et veya engelle')),''.join(bubble(x,bool(m)) for x,m in balon)),
     cta(iki(btn(svg(I['tel'],18)+'Ara',primary=False),btn('WhatsApp',primary=False))+'<div style="display:flex;gap:8px;align-items:flex-end">'+field('msg2','Mesaj','')+'<div style="width:96px">'+btn('Gönder')+'</div></div>'))

screen('MalzemeTekliflerim','Malzemeci: Tekliflerim',(header('Tekliflerim','Örnek Yapı Market','MalzemeTalepler'),
 mine('Mantolama seti · 850 m²','Örnek Yapı · Nilüfer',tl(283665),chip('Seçildin',OKS,OK),iki(btn(svg(I['tel'],18)+'Firmayı ara'),btn('Mesaj','MalzemeciMesaj',False)))
 +mine('Seramik · 320 m²','Nova Yapı · Mudanya','[FİYAT]',chip('Bekliyor',BG,INK),iki(btn('Güncelle','MalzemeTeklif',False),btn('Geri çek',primary=False)))
 +mine('Boya · 1.900 m²','Merkez İnşaat','[FİYAT]',chip('Başkası seçildi',BG,MUT),'')),tabs('malzemeci','Tekliflerim'))

p=Pick()
screen('Sikayet','Şikayet et veya engelle',(header('Şikayet et','Seni rahatsız eden ne?','Ayarlar'),
 p.group(['Sahte ilan veya profil','Hakaret','Dolandırıcılık şüphesi','Uygunsuz fotoğraf','Spam','Diğer'],[],True)+field('s1','Açıklama (isteğe bağlı)','')+check('engel','Bu kişiyi engelle de')),cta(btn('Gönder','Ayarlar')),js=p.js())

p=Pick()
screen('UstaBildirimler','Usta: Bildirimler',(header('Bildirimler','','UstaIsler'),
 note('Sana uygun yeni iş','Mantolama · 850 m² · Nilüfer','UstaIsDetay')+note('Teklifin seçildi','Örnek Yapı · Mantolama','UstaTekliflerim')),'')
screen('MalzemeciBildirimler','Malzemeci: Bildirimler',(header('Bildirimler','','MalzemeTalepler'),
 note('Yeni malzeme talebi','Mantolama seti · 850 m²','MalzemeTeklif')+note('Teklifin seçildi','Örnek Yapı · Mantolama seti','MalzemeTekliflerim')),'')

rows=[['Giris','SmsKod','Main','ProfilOlustur','SehirSec','IlceSec'],
 ['FirmaKayit','FirmaProjeler','FirmaYeniIs','FirmaIsAc','KategoriSec','KalemDetay','FirmaMalzemeListesi','FirmaSartlar'],
 ['FirmaProjeDetay','FirmaTeklifler','FirmaMalzemeTeklifleri','FirmaMaliyet','FirmaAra','FirmaProfil'],
 ['UstaIsler','UstaIsDetay','UstaTeklif','UstaTekliflerim','UstaProfil','UstaDuzenle','UstaSartlar'],
 ['MalzemeciKayit','MalzemeTalepler','MalzemeTeklif','MalzemeTekliflerim','MalzemeciProfil','MalzemeciEkle'],
 ['UstaVitrin','IsGoster','IsEkle','FirmaVitrin','FirmaIsGoster','FirmaIsEkle','MalzemeciVitrin'],
 ['Mesajlar','Mesaj','UstaMesajlar','UstaMesaj','MalzemeciMesajlar','MalzemeciMesaj'],
 ['Bildirimler','UstaBildirimler','MalzemeciBildirimler','Ayarlar','UstaAyarlar','MalzemeciAyarlar','BildirimAyar','Gizlilik','Sikayet']]
for ad,unvan,geri,profil in [('UstaAyarlar','Yılmaz Yalıtım','UstaProfil','UstaDuzenle'),('MalzemeciAyarlar','Örnek Yapı Market','MalzemeciProfil','MalzemeciProfil')]:
    screens[ad]=screens['Ayarlar'].replace('Örnek Yapı İnşaat',unvan).replace('href="FirmaProjeler.dc.html"','href="%s.dc.html"'%geri).replace('href="FirmaProfil.dc.html"','href="%s.dc.html"'%profil)

# ---- konum filtresi: üstteki şehre dokununca açılır ----
ILCELER=['Büyükorhan','Gemlik','Gürsu','Harmancık','İnegöl','İznik','Karacabey','Keles','Kestel','Mudanya','Mustafakemalpaşa','Nilüfer','Orhaneli','Orhangazi','Osmangazi','Yenişehir','Yıldırım']
KONUM_JS="""renderVals() {
const ILLER = __ILLER__.slice().sort((a, b) => a.localeCompare(b, 'tr'));
const ILCELER = __ILCELER__;
const k = this.state.k || { tr: false, il: 'Bursa', ilce: [] };
const d = this.state.d || k;
const set = (x) => this.setState({ d: Object.assign({}, d, x) });
const stil = (on) => on ? '__SEL__' : '__NO__';
const ad = k.tr ? 'Tüm Türkiye' : k.il + ' · ' + (k.ilce.length === 0 ? 'tüm ilçeler' : k.ilce.length < 3 ? k.ilce.join(', ') : k.ilce.length + ' ilçe');
const q = (this.state.iq || '').toLocaleLowerCase('tr');
const v = this.temel();
return Object.assign(v, {
konumAdi: ad,
acik: !!this.state.acik,
ac: () => this.setState({ acik: true, d: k, ilSec: false, iq: '' }),
kapat: () => this.setState({ acik: false }),
uygula: () => this.setState({ acik: false, k: d }),
trSec: () => set({ tr: !d.tr }),
trStil: stil(d.tr),
trDurum: d.tr ? 'true' : 'false',
ilGoster: !d.tr,
il: d.il,
ilDegistir: () => this.setState({ ilSec: !this.state.ilSec, iq: '' }),
ilSecim: !d.tr && !!this.state.ilSec,
iq: this.state.iq || '',
ara: (e) => this.setState({ iq: e.target.value }),
iller: ILLER.filter((x) => x.toLocaleLowerCase('tr').startsWith(q)).map((x) => ({ ad: x, sec: () => { this.setState({ ilSec: false }); set({ il: x, ilce: [] }); } })),
bursa: !d.tr && !this.state.ilSec && d.il === 'Bursa',
baska: !d.tr && !this.state.ilSec && d.il !== 'Bursa',
ilceler: [{ ad: 'Tümü', stil: stil(d.ilce.length === 0), durum: d.ilce.length === 0 ? 'true' : 'false', sec: () => set({ ilce: [] }) }].concat(ILCELER.map((x) => ({ ad: x, stil: stil(d.ilce.includes(x)), durum: d.ilce.includes(x) ? 'true' : 'false', sec: () => set({ ilce: d.ilce.includes(x) ? d.ilce.filter((y) => y !== x) : d.ilce.concat(x) }) })))
});
}"""
CIP='min-height:44px;border-radius:999px;padding:0 14px;font-family:inherit;font-size:15px;font-weight:600'
def konumlu(ad,eski,aciklama):
    h=screens[ad]
    dugme=f'<button type="button" onClick="{{{{ac}}}}" aria-label="Konumu değiştir" style="min-height:36px;margin-top:4px;border:1px solid {LINE};border-radius:999px;background:{BG};color:{INK};font-family:inherit;font-size:14px;font-weight:600;padding:0 12px;text-align:left">{{{{konumAdi}}}} ▾</button>'
    assert h.count(eski)==1,(ad,eski)
    h=h.replace(eski,dugme)
    panel=(f'<sc-if value="{{{{acik}}}}" hint-placeholder-val="{{{{false}}}}"><div role="dialog" aria-label="Konum" style="position:absolute;inset:0;background:{BG};display:flex;flex-direction:column;z-index:5">'
      f'<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:18px 20px 14px;background:{CARD};border-bottom:1px solid {LINE};flex:none"><h2 style="{HF};font-size:24px;font-weight:700;margin:0">Konum</h2>'
      f'<button type="button" onClick="{{{{kapat}}}}" aria-label="Kapat" style="width:44px;height:44px;border-radius:12px;border:1px solid {LINE};background:{CARD};color:{INK};font-size:18px">✕</button></div>'
      f'<div style="flex:1;min-height:0;overflow:auto;padding:14px 20px;display:flex;flex-direction:column;gap:12px">'
      f'<div><button type="button" aria-pressed="{{{{trDurum}}}}" onClick="{{{{trSec}}}}" style="{CIP};{{{{trStil}}}}">Tüm Türkiye</button></div>'
      f'<sc-if value="{{{{ilGoster}}}}"><button type="button" onClick="{{{{ilDegistir}}}}" style="flex:none;min-height:52px;display:flex;justify-content:space-between;align-items:center;padding:0 14px;border:1px solid {LINE};border-radius:12px;background:{CARD};color:{INK};font-family:inherit;font-size:16px"><span>İl: <b>{{{{il}}}}</b></span><span style="color:{MUT}">Değiştir ▾</span></button></sc-if>'
      f'<sc-if value="{{{{ilSecim}}}}"><input aria-label="İl ara" placeholder="İl ara" value="{{{{iq}}}}" onInput="{{{{ara}}}}" style="flex:none;height:48px;border:1px solid {LINE};border-radius:12px;padding:0 14px;font-size:16px;font-family:inherit;color:{INK}">'
      f'<div style="display:flex;flex-direction:column;gap:6px"><sc-for list="{{{{iller}}}}" as="il" hint-placeholder-count="6"><button type="button" onClick="{{{{il.sec}}}}" style="flex:none;min-height:48px;text-align:left;padding:0 14px;border:1px solid {LINE};border-radius:10px;background:{CARD};color:{INK};font-family:inherit;font-size:16px">{{{{il.ad}}}}</button></sc-for></div></sc-if>'
      f'<sc-if value="{{{{bursa}}}}"><div style="font-size:14px;color:{MUT};font-weight:600;margin-bottom:8px">İlçe (birden fazla seçebilirsin)</div><div style="display:flex;gap:8px;flex-wrap:wrap"><sc-for list="{{{{ilceler}}}}" as="il" hint-placeholder-count="8"><button type="button" aria-pressed="{{{{il.durum}}}}" onClick="{{{{il.sec}}}}" style="{CIP};{{{{il.stil}}}}">{{{{il.ad}}}}</button></sc-for></div></sc-if>'
      f'<sc-if value="{{{{baska}}}}">'+t('Taslakta ilçe listesi sadece Bursa için hazır.',14,MUT)+'</sc-if></div>'
      +cta(t(aciklama,14,MUT)+f'<button type="button" onClick="{{{{uygula}}}}" style="min-height:52px;border-radius:14px;border:1px solid {ACC};background:{ACC};color:#fff;font-family:inherit;font-size:16px;font-weight:700">Uygula</button>')
      +'</div></sc-if>')
    h=h.replace('flex-direction:column;background:%s;color:%s;'%(BG,INK),'position:relative;flex-direction:column;background:%s;color:%s;'%(BG,INK),1)
    h=h.replace('\n</div>\n</x-dc>','\n'+panel+'\n</div>\n</x-dc>')
    assert panel in h and h.count('renderVals() {')==1,ad
    js=(KONUM_JS.replace('__ILLER__',json.dumps(ILLER,ensure_ascii=False)).replace('__ILCELER__',json.dumps(ILCELER,ensure_ascii=False))
        .replace('__SEL__',f'background:{SOFT};color:#23272E;border:1px solid {ACC}').replace('__NO__',f'background:{CARD};color:{INK};border:1px solid {LINE}'))
    if 'state = {' not in h: js='state = {};\n'+js
    screens[ad]=h.replace('renderVals() {','temel() {').replace('\n}\n</script>','\n'+js+'\n}\n</script>')
def alt(x): return f'<div style="font-size:14px;color:{MUT}">{x}</div>'
KENDI='Sadece listeyi değiştirir. Profilindeki çalışma bölgen aynı kalır.'
konumlu('UstaIsler',alt('Bursa · Mantolama, boya'),KENDI)
konumlu('MalzemeTalepler',alt('Örnek Yapı Market · Bursa'),'Sadece listeyi değiştirir. Teslimat bölgen aynı kalır.')
for ad in ['FirmaAra']:
    konumlu(ad,alt('Bursa'),'Listede sadece seçtiğin yerdekiler görünür.')

boards={}; order=[]
for r,names in enumerate(rows):
    for i,n in enumerate(names):
        k=n+'.dc.html'; order.append(k)
        boards[k]={"x":i*470,"y":r*1204,"w":390,"h":844,"is_interactive":True,"title":screens[n].split('<title>')[1].split('</title>')[0]}
        open(os.path.join(P,k),'w',encoding='utf-8').write(screens[n])
now=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
json.dump({"v":3,"createdOnFiles":{"v":1,"at":now},"title":"İnşaat uygulaması ekran taslakları","launch":{"view":"canvas"},"pages":[],"boards":boards,"order":order,
 "notes":{**{f"t{r}":{"x":0,"y":r*1204-260,"text":x,"kind":"title1","maxW":max(900,len(rows[r])*470-80)} for r,x in enumerate(['Giriş ve kayıt','Firma: iş açma','Firma: teklifler ve profil','Usta','Malzemeci','Herkese açık profiller ve yapılan işler','Mesajlar','Bildirimler ve ayarlar'])}},"designSystems":[]},
 open(os.path.join(P,'canvas.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(len(screens), sorted(os.listdir(P)))
