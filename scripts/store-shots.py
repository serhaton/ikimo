#!/usr/bin/env python3
"""Mağaza ekran görüntüleri: çalışan uygulamadan, hazır sahnelerle (ders A-8, I-2).

Önkoşul: simülatörde geliştirme derlemesi kurulu ve Metro şu bayraklarla çalışıyor olmalı:

    EXPO_PUBLIC_SCREENSHOT_MODE=1 EXPO_PUBLIC_DEV_TOOLS=1 npx expo start --dev-client

Kullanım:
    python3 scripts/store-shots.py                 # açık simülatör, iki dil, bütün sahneler
    python3 scripts/store-shots.py --lang tr --scenes home pair bingo
    python3 scripts/store-shots.py --out build/shots

Not: yeni iOS simülatörleri özel şemalı her bağlantıda "Open in Ikimo?" diye sorar; betik
beklerken simülatörde "Open"a dokunmak gerekir.

Soru çıkmadan, elle dokunmadan (önerilen): sahne turunu derlemeye göm ve --tour ile çek.

    EXPO_PUBLIC_SCREENSHOT_MODE=1 EXPO_PUBLIC_DEV_TOOLS=1 EXPO_PUBLIC_SHOT_EVERY=5 \
    EXPO_PUBLIC_SHOT_TOUR="tr:pair,home,bingo;en:pair,home,bingo" \
    npx expo run:ios --device "iPhone 17 Pro Max" --configuration Release --no-bundler
    python3 scripts/store-shots.py --tour

Uygulama açılınca sahneleri sırayla açar ve her birinde "[shot] <dil> <sıra> <sahne>" yazar;
betik bu satırları sistem günlüğünden okuyup ekranı çeker (src/screens/scenes.ts → startTour).

Sahneler src/screens/scenes.ts dosyasındadır. Görüntülerde fiyat bulunmaz (ders A-9, I-1):
paket ve Plus ekranları bilerek çekilmez.
"""
import argparse
import subprocess
import sys
import time
from pathlib import Path

SCHEME = "ikimo"
# Fiyat gösteren ekranlar (packs, newyear) listede yok.
SCENES = ["home", "pair", "bingo", "widget", "valentine", "weekly", "family", "ramadan", "share"]


def simctl(*args: str) -> subprocess.CompletedProcess:
    return subprocess.run(["xcrun", "simctl", *args], capture_output=True, text=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--device", default="booted", help="simülatör kimliği (varsayılan: açık olan)")
    parser.add_argument("--lang", choices=["tr", "en"], action="append", help="dil (varsayılan: ikisi)")
    parser.add_argument("--scenes", nargs="*", default=SCENES)
    parser.add_argument("--out", default="build/shots")
    parser.add_argument("--wait", type=float, default=3.0, help="sahne açıldıktan sonra beklenecek saniye")
    parser.add_argument("--tour", action="store_true", help="derlemeye gömülü sahne turunu çek (bağlantı açmaz)")
    parser.add_argument("--bundle", default="com.serhatonal.ikimo")
    args = parser.parse_args()

    if "Booted" not in simctl("list", "devices", "booted").stdout:
        print("Açık simülatör yok. Önce bir simülatör aç ve uygulamayı kur.", file=sys.stderr)
        return 1

    # Durum çubuğu: 9:41, dolu pil, tam çekim.
    simctl("status_bar", args.device, "override", "--time", "9:41", "--batteryState", "charged", "--batteryLevel", "100", "--cellularBars", "4", "--wifiBars", "3")
    if args.tour:
        return tour(args)
    failed = 0
    for lang in args.lang or ["tr", "en"]:
        out = Path(args.out) / lang
        out.mkdir(parents=True, exist_ok=True)
        for index, scene in enumerate(args.scenes, start=1):
            opened = simctl("openurl", args.device, f"{SCHEME}://shot/{scene}?lang={lang}")
            if opened.returncode != 0:
                print(f"açılamadı: {scene} ({opened.stderr.strip()})", file=sys.stderr)
                failed += 1
                continue
            time.sleep(args.wait)
            target = out / f"{index:02d}-{scene}.png"
            shot = simctl("io", args.device, "screenshot", "--type", "png", str(target))
            if shot.returncode != 0:
                print(f"çekilemedi: {scene} ({shot.stderr.strip()})", file=sys.stderr)
                failed += 1
            else:
                print(target)
    simctl("status_bar", args.device, "clear")
    return 1 if failed else 0


def tour(args: argparse.Namespace) -> int:
    """Uygulamayı yeniden başlatır, günlükteki "[shot]" satırlarına göre ekranı çeker."""
    simctl("terminate", args.device, args.bundle)
    log = subprocess.Popen(
        ["xcrun", "simctl", "spawn", args.device, "log", "stream", "--style", "compact", "--level", "debug",
         "--predicate", 'eventMessage CONTAINS "[shot]"'],
        stdout=subprocess.PIPE, text=True)
    time.sleep(1.0)
    simctl("launch", args.device, args.bundle)
    failed = 0
    try:
        assert log.stdout is not None
        for line in log.stdout:
            if "[shot] done" in line:
                break
            parts = line.split("[shot] ", 1)[-1].split()
            if len(parts) < 3 or parts[0] not in ("tr", "en"):
                continue
            lang, index, scene = parts[0], int(parts[1]), parts[2]
            time.sleep(args.wait)
            out = Path(args.out) / lang
            out.mkdir(parents=True, exist_ok=True)
            target = out / f"{index:02d}-{scene}.png"
            shot = simctl("io", args.device, "screenshot", "--type", "png", str(target))
            if shot.returncode != 0:
                print(f"çekilemedi: {scene} ({shot.stderr.strip()})", file=sys.stderr)
                failed += 1
            else:
                print(target, flush=True)
    finally:
        log.terminate()
        simctl("status_bar", args.device, "clear")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
