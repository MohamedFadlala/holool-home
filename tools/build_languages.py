"""Run python tools/build_languages.py after editing Arabic-source pages. Requires beautifulsoup4.
Use --cards to also regenerate share cards with Playwright and Edge."""
from pathlib import Path
from bs4 import BeautifulSoup
from html import escape
import json, os, sys
from urllib.parse import urlsplit
os.chdir(Path(__file__).resolve().parents[1])
domain = 'https://holoolsoftware.com/'
sources = [Path('index.html'), *[Path(d,'index.html') for d in ('about','hardware','privacy','software')], *sorted(Path('software').glob('*/index.html'))]
desc = {
 'home':'Run sales, stock and accounts offline in Sudan. Explore local POS equipment, installation, training and support from Holool.',
 'hardware':'Build a checkout package with POS terminals, scanners and printers. Request a quote for equipment and installation in Sudan.',
 'about':'Meet Holool Software, a Sudanese team building business systems, digital platforms and local networks.',
 'privacy':'How Holool handles website analytics, language preferences and links to external services.',
 'software':'Browse 11 systems for restaurants, retail, healthcare, education and services in Sudan. Ask for a demonstration on WhatsApp.'
}
home = BeautifulSoup(Path('index.html').read_text('utf8'),'html.parser')
for card in home.select('.system'):
    desc[card.select_one('.product-info')['href'].split('/')[1]]=card.select_one('p [lang=en]').get_text()
urls=[]
if '--cards' in sys.argv:
    from playwright.sync_api import sync_playwright
    engine=sync_playwright().start()
    browser=engine.chromium.launch(channel='msedge')
    tab=browser.new_page(viewport={'width':1200,'height':630})
    tab.goto(Path('index.html').resolve().as_uri())
    Path('imgs/share').mkdir(exist_ok=True)
for path in sources:
    source = path.read_text('utf8')
    clean = BeautifulSoup(source,'html.parser')
    page = clean.body['data-page']
    ar = clean.title.get_text()
    en = clean.body['data-title']
    ardesc=clean.select_one('meta[name=description]')['content']
    address=domain+path.as_posix().removesuffix('index.html')
    for lang in ['ar','en']:
        s=BeautifulSoup(source,'html.parser')
        english=lang=='en'
        url=(domain+'en/'+address[len(domain):]) if english else address
        urls.append(url)
        title=en if english else ar
        description=desc[page] if english else ardesc
        for tag in s.select('head [data-generated]'):tag.decompose()
        for key,value in {'ar-title':ar,'en-title':en,'ar-desc':ardesc,'en-desc':desc[page]}.items():
            s.body['data-'+key]=value
        s.title.string=title
        s.html['lang']=lang
        s.html['dir']='ltr' if english else 'rtl'
        s.select_one('meta[name=description]')['content']=description
        s.select_one('link[rel=canonical]')['href']=url
        if english:
            for el in s.select('[src],[href],[poster]'):
                if el.name=='a' and el.has_attr('data-en'):
                    el['data-ar']=el['href']
                    el['href']=el['data-en']
                for key in ('src','href','poster'):
                    ref=el.get(key,'')
                    if not ref or ref.startswith('#') or urlsplit(ref).scheme: continue
                    if key=='href' and el.name=='a' and 'index.html' in ref: continue
                    el[key]='../'*len(path.parts)+os.path.normpath(path.parent/ref).replace(chr(92),'/')
            for el in s.select('img[data-alt-en]'):
                el['data-alt-ar']=el['alt']
                el['alt']=el['data-alt-en']
            for el in s.select('option[data-en]'):el.string=el['data-en']
        image=f'imgs/share/{page}-{lang}.jpg'
        for k,v in {'og:type':'website','og:title':title,'og:description':description,'og:url':url,'og:site_name':'Holool Software','og:image':domain+image,'og:image:width':'1200','og:image:height':'630','og:locale':'en_US' if english else 'ar_SD','twitter:card':'summary_large_image'}.items():
            s.head.append(s.new_tag('meta',attrs={'property' if k.startswith('og') else 'name':k,'content':v,'data-generated':''}))
        for code,href in [('ar',address),('en',domain+'en/'+address[len(domain):]),('x-default',address)]:
            s.head.append(s.new_tag('link',attrs={'rel':'alternate','hreflang':code,'href':href,'data-generated':''}))
        data={'@context':'https://schema.org','@type':'WebPage','name':title,'url':url,'description':description,'inLanguage':lang,
              'publisher':{'@type':'Organization','name':'Holool Software','url':domain,'logo':domain+'icon-web.png','contactPoint':{'@type':'ContactPoint','contactType':'sales','url':'https://wa.me/249123212060'}}}
        if page not in ['home','about','software','privacy','hardware']:
            data['mainEntity']={'@type':'SoftwareApplication','name':title.split('|')[0].strip(),'applicationCategory':'BusinessApplication','description':description}
        tag=s.new_tag('script',attrs={'type':'application/ld+json','data-generated':''})
        tag.string=json.dumps(data,ensure_ascii=False)
        s.head.append(tag)
        dest=Path('en')/path if english else path
        dest.parent.mkdir(parents=True,exist_ok=True)
        dest.write_text(str(s).strip()+'\n',encoding='utf8')
        if '--cards' in sys.argv:
            heading=escape(title.split('|')[0].strip())
            tab.set_content(f"""<!doctype html><html dir="{s.html['dir']}"><meta charset="utf-8"><style>
              body{{margin:0;box-sizing:border-box;height:630px;background:radial-gradient(circle at 12% 105%,#1e55ae,transparent 58%),#0c2345;color:white;font-family:system-ui;padding:66px 80px}}
              header{{display:flex;align-items:center;gap:18px;font-weight:750;font-size:34px}}
              img{{width:64px;background:white;padding:7px;border-radius:18px}}
              h1{{font-size:61px;line-height:1.22;margin:44px 0 22px;text-wrap:balance}}
              p{{font-size:29px;line-height:1.45;margin:0;color:#e0ecff}}
              footer{{position:absolute;bottom:40px;font-size:24px;color:#8ce3c1;font-weight:650}}
            </style><header><img src="{Path('icon-web.png').resolve().as_uri()}">Holool Software</header>
            <h1>{heading}</h1><p>{escape(description)}</p><footer dir="ltr">holoolsoftware.com</footer></html>""")
            if tab.evaluate('document.querySelector("p").getBoundingClientRect().bottom>550'):
                tab.add_style_tag(content='h1{font-size:48px;margin:34px 0 16px}p{font-size:25px}')
            tab.screenshot(path=image,quality=85)
if '--cards' in sys.argv:
    browser.close()
    engine.stop()
Path('sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>{url}</loc></url>\n' for url in urls)+'</urlset>\n',encoding='utf8')
