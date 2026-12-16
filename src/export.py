"""Builds the static site: python3 src/export.py -> index.html (repo root)."""
import os, re, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

tmp = os.path.join(tempfile.mkdtemp(), 'page.dc.html')
subprocess.run([sys.executable, os.path.join(HERE, 'build.py'), tmp], check=True, stdout=subprocess.DEVNULL)
src = open(tmp).read()

helmet = re.search(r'<helmet>(.*?)</helmet>', src, re.S).group(1)
body = re.search(r'<x-dc>(.*?)</x-dc>', src, re.S).group(1)
body = re.sub(r'<helmet>.*?</helmet>', '', body, flags=re.S)
js = re.search(r'<script type="text/x-dc"[^>]*>(.*?)</script>', src, re.S).group(1)
body = body
helmet = re.sub(r'<title>.*?</title>', '', helmet, flags=re.S)
assert '@@' not in body and '/_blob/' not in body

# full SEO head (title, canonical, OG, JSON-LD), kept here so a rebuild never drops it
meta = '<title>The Domain Studio · strony internetowe, wideo i automatyzacje dla firm</title><meta name="description" content="The Domain Studio (The Domain): studio z Polski. Szybkie, kodowane od zera strony internetowe z animacjami, rolki i wideo promocyjne oraz automatyzacje dla firm. Dostań darmowy mockup Twojej marki.">\n<link rel="canonical" href="https://thedomainstudio.com/">\n<meta name="robots" content="index,follow,max-image-preview:large">\n<meta property="og:type" content="website"><meta property="og:site_name" content="The Domain Studio"><meta property="og:locale" content="pl_PL">\n<meta property="og:url" content="https://thedomainstudio.com/"><meta property="og:title" content="The Domain Studio · strony, wideo i automatyzacje">\n<meta property="og:description" content="Szybkie, kodowane od zera strony z animacjami, rolki i wideo promocyjne oraz automatyzacje dla firm.">\n<meta property="og:image" content="https://thedomainstudio.com/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="https://thedomainstudio.com/og.png">\n<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":"https://thedomainstudio.com/#org","name":"The Domain Studio","alternateName":["The Domain","thedomainstudio","Domain Studio"],"url":"https://thedomainstudio.com/","logo":"https://thedomainstudio.com/logo-512.png","founder":{"@type":"Person","name":"Jakub Zimnicki","alternateName":"aixkuba"},"sameAs":["https://www.instagram.com/aixkuba/"]},{"@type":"WebSite","@id":"https://thedomainstudio.com/#site","name":"The Domain Studio","alternateName":"The Domain","url":"https://thedomainstudio.com/","inLanguage":"pl-PL","publisher":{"@id":"https://thedomainstudio.com/#org"}}]}</script><meta name="theme-color" content="#0B0B0B"><link rel="icon" href="favicon.ico" sizes="32x32"><link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="apple-touch-icon.png">'
IDS = {'Pytania': 'pytania', 'Brief': 'proces', 'Plan': 'plan', 'Projektujemy': 'strony', 'Wideo': 'wideo', 'Automatyzacje': 'automatyzacje', 'Efekty': 'efekty', 'Współpraca': 'wspolpraca', 'Kontakt': 'kontakt'}
for name, sid in IDS.items():
    body, n = re.subn(r'<section class="sc" data-sec="(\d+)" data-name="' + name + '"', r'<section class="sc" id="' + sid + r'" data-sec="\1" data-name="' + name + '"', body)
    assert n == 1, name
SLOTS = ['10:00', '11:30', '13:00', '14:30', '16:00', '17:30']
CHIPS = ['Strona', 'Sklep online', 'Rolki i wideo', 'Automatyzacje', 'Branding']
bk = open(os.path.join(HERE, 'booking.html')).read()
bk = bk.replace('@@CAL@@', 'https://cal.com/jakub-zimnicki-dusys3/the-domain')
bk = bk.replace('@@SLOTS@@', ''.join(f'<button type="button" class="gc-t" data-time="{t}">{t}</button>' for t in SLOTS))
bk = bk.replace('@@CHIPS@@', ''.join(f'<label><input type="checkbox" name="potrzeby" value="{c}"><span>{c}</span></label>' for c in CHIPS))
site_js = open(os.path.join(HERE, 'site.js')).read()
html = f'''<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
{meta}
{helmet}
</head>
<body>
<template id="tpl">{body}</template>
<div id="root"></div>
{bk}
<script src="assets/runtime.js"></script>
<script>{js}
window.__mount(document.getElementById('tpl'), document.getElementById('root'), Component);
</script>
<script>{site_js}</script>
<script>window.va=window.va||function(){{(window.vaq=window.vaq||[]).push(arguments)}};</script>
<script defer src="/_vercel/insights/script.js"></script>
</body>
</html>
'''
open(os.path.join(ROOT, 'index.html'), 'w').write(html)
print('index.html', len(html))
