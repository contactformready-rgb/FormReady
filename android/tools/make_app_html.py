"""Builds the app copy of FormReady from the website file.

Usage: python3 make_app_html.py <site index.html> <output index.html>

Changes for the Android app:
- pdf.js loads from the app's own files, so PDFs work offline
- saving, sharing and copying go through the app (window.Android) because
  Android's WebView cannot save blob downloads or use the web share sheet
"""
import sys

src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()


def rep(a, b):
    global s
    if b in s:  # already in the source page
        return
    assert a in s, 'not found: ' + a[:70]
    s = s.replace(a, b, 1)


rep("const base='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';", "const base='pdfjs/';")
rep("const hasNS=!!navigator.share;", "const hasNS=!!navigator.share||!!window.Android;")
rep("if(n){const f=SHARE[n.dataset.ns];if(!f)return;const t=f();",
    "if(n){const f=SHARE[n.dataset.ns];if(!f)return;const t=f();if(window.Android){Android.shareText(t);return}")
rep("async function saveFile(blob,name,say,ext){",
    "async function saveFile(blob,name,say,ext){\n  if(window.Android){Android.saveFile(await b64(blob),name,blob.type||'application/octet-stream');say('Saved to Downloads: '+name);return}")
rep("async function shareFile(blob,name,text,say){",
    "async function shareFile(blob,name,text,say){\n  if(window.Android){Android.shareFile(await b64(blob),name,blob.type||'application/octet-stream',text);return}")
rep("let dl;const hasClaude=",
    "function b64(blob){return new Promise(r=>{const f=new FileReader();f.onload=()=>r(String(f.result).split(',')[1]);f.readAsDataURL(blob)})}\n"
    "if(window.Android){try{const c={writeText:t=>{Android.copy(String(t));return Promise.resolve()},readText:()=>Promise.resolve('')};"
    "Object.defineProperty(navigator,'clipboard',{value:c,configurable:true})}catch(e){}}\n"
    "let dl;const hasClaude=")
open(out, 'w', encoding='utf-8').write(s)
print('app html written:', out)
