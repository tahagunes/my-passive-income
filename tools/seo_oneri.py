"""Ücretsiz arama önerileri (gerçek kullanıcıların yazdığı ifadeler) — SEO ajanları için.

Kullanım: python tools/seo_oneri.py "dede kumanda" [--kaynak yt|google] [--genislet]
  yt     = YouTube arama kutusu önerileri
  google = Google arama önerileri
--genislet: ifadenin sonuna harfler ekleyerek daha fazla öneri toplar.
Not: Resmî olmayan, ücretsiz otomatik tamamlama servisi kullanılır; hacim/istatistik vermez.
"""
import argparse
import json
import time
import urllib.parse
import urllib.request

ap = argparse.ArgumentParser()
ap.add_argument("ifade")
ap.add_argument("--kaynak", default="yt", choices=["yt", "google"])
ap.add_argument("--genislet", action="store_true")
a = ap.parse_args()


def oneriler(q: str) -> list[str]:
    params = {"client": "firefox", "hl": "tr", "gl": "tr", "q": q}
    if a.kaynak == "yt":
        params["ds"] = "yt"
    url = "https://suggestqueries.google.com/complete/search?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return json.loads(r.read().decode("utf-8", errors="replace"))[1]
    except Exception as e:  # noqa: BLE001
        print(f"UYARI: öneri alınamadı ({q}): {e}")
        return []


sorgular = [a.ifade] + ([f"{a.ifade} {h}" for h in "abcdeghikmnoprsty"] if a.genislet else [])
gorulen = []
for q in sorgular:
    for s in oneriler(q):
        if s not in gorulen:
            gorulen.append(s)
    time.sleep(0.2)
print(json.dumps({"ifade": a.ifade, "kaynak": a.kaynak, "oneriler": gorulen}, ensure_ascii=False, indent=1))
