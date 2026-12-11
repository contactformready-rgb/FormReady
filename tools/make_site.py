"""Builds the getformready.in website folder from the FormReady page.

Usage: python3 make_site.py <page index.html> <output folder>
"""
import os, shutil, sys

SITE = 'https://getformready.in'
src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()


def rep(a, b):
    global s
    assert a in s, 'not found: ' + a[:70]
    s = s.replace(a, b, 1)


DESC = ('Free help for Indian exam and government forms: check eligibility, exam dates and fees, '
        'resize photos and signatures to the exact KB, make certificate PDFs, and tick off every document. '
        'Works on your phone; nothing is uploaded.')

s = s.replace("const SITE_URL='';", f"const SITE_URL='{SITE}';")
rep('<title>FormReady</title>', f'''<title>FormReady — exam and government forms, done right</title>
<meta name="description" content="{DESC}">
<link rel="canonical" href="{SITE}/">
<meta name="theme-color" content="#16296a">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/icon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="FormReady">
<meta property="og:title" content="FormReady — apply once, get it right">
<meta property="og:description" content="Eligibility, dates, fees, photo and signature resizing, certificate PDFs and document checklists for UPSC, SSC, banks, railways, NEET, JEE and more. Free, in 8 Indian languages.">
<meta property="og:url" content="{SITE}/">
<meta property="og:image" content="{SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">''')
# register the service worker (offline use and "install app")
i = s.rindex('</script>')
s = s[:i] + "\nif('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));\n" + s[i:]

os.makedirs(out, exist_ok=True)
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(s)
print('site page written')
