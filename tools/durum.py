"""Ajan durumunu dashboard için kaydeder.

Kullanım: python tools/durum.py <slug|-> <ajan> <calisiyor|bitti|hata|bekliyor> ["not"]
"""
import sys

from ortak import durum

if len(sys.argv) < 4:
    sys.exit(__doc__)
slug = None if sys.argv[1] == "-" else sys.argv[1]
durum(slug, sys.argv[2], sys.argv[3], " ".join(sys.argv[4:]))
print("OK")
