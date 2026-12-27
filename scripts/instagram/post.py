#!/usr/bin/env python3
"""@ikimoapp hesabına Reels paylaşır (Instagram Graph API).

    post.py --check                              hesap ve kota (salt okunur)
    post.py VIDEO_URL ACIKLAMA.txt               ön kontrol, hiçbir şey paylaşmaz
    post.py VIDEO_URL ACIKLAMA.txt --publish     gerçekten paylaşır

Token: IG_TOKEN ortam değişkeni ya da ~/.config/ikimo/ig-token. Asla yazdırılmaz.
Video herkese açık bir https adresinde olmalı; Meta dosyayı oradan çeker.
"""
import argparse
import json
import os
import pathlib
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://graph.facebook.com/v27.0/"
USER_ID = "17841450978114759"
USERNAME = "ikimoapp"


def token():
    value = os.environ.get("IG_TOKEN") or (
        pathlib.Path.home() / ".config/ikimo/ig-token").read_text()
    return value.strip()


def call(path, params=None, post=False):
    query = urllib.parse.urlencode(params or {})
    url = API + path + ("" if post or not query else "?" + query)
    req = urllib.request.Request(url, data=query.encode() if post else None,
                                 headers={"Authorization": "Bearer " + token()})
    try:
        with urllib.request.urlopen(req, timeout=60) as res:
            return json.load(res)
    except urllib.error.HTTPError as err:
        body = err.read().decode(errors="replace").replace(token(), "***")
        sys.exit(f"API hatası {err.code} ({path}): {body}")


def check_account():
    me = call(USER_ID, {"fields": "username,media_count"})
    if me["username"] != USERNAME:
        sys.exit(f"Beklenmeyen hesap: {me['username']}")
    quota = call(USER_ID + "/content_publishing_limit", {"fields": "quota_usage"})
    print(f"@{me['username']}: {me['media_count']} gönderi, "
          f"son 24 saatte API ile {quota['data'][0]['quota_usage']} paylaşım")


def check_video(url):
    if not url.startswith("https://"):
        sys.exit("Video adresi https olmalı")
    try:
        with urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=30) as res:
            kind, size = res.headers.get_content_type(), res.headers.get("Content-Length")
    except urllib.error.URLError as err:
        sys.exit(f"Videoya ulaşılamıyor: {err}")
    if kind not in ("video/mp4", "video/quicktime"):
        sys.exit(f"Beklenmeyen içerik türü: {kind}")
    print(f"Video: {url} ({kind}, {size} bayt)")


def publish(url, caption, cover_ms=None):
    params = {
        "media_type": "REELS", "video_url": url,
        "caption": caption, "share_to_feed": "true"}
    if cover_ms is not None:
        params["thumb_offset"] = cover_ms
    container = call(USER_ID + "/media", params, post=True)["id"]
    for _ in range(30):
        state = call(container, {"fields": "status_code,status"})
        if state["status_code"] == "FINISHED":
            break
        if state["status_code"] != "IN_PROGRESS":
            sys.exit(f"Video işlenemedi: {state}")
        time.sleep(20)
    else:
        sys.exit("Video 10 dakikada işlenmedi; hiçbir şey paylaşılmadı")
    # Bu istek yeniden denenmez: yanıt kaybolursa aynı video iki kez çıkabilir.
    media = call(USER_ID + "/media_publish", {"creation_id": container}, post=True)["id"]
    print("Paylaşıldı:", call(media, {"fields": "permalink"})["permalink"])


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video_url", nargs="?")
    ap.add_argument("caption_file", nargs="?", type=pathlib.Path)
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--cover-ms", type=int, help="kapak karesinin videodaki yeri (ms)")
    ap.add_argument("--publish", action="store_true")
    args = ap.parse_args()
    if not args.check and not (args.video_url and args.caption_file):
        ap.error("VIDEO_URL ve ACIKLAMA.txt gerekli (ya da --check)")
    check_account()
    if args.check:
        return
    caption = args.caption_file.read_text().strip()
    if not caption or len(caption) > 2200 or caption.count("#") > 30:
        sys.exit("Açıklama boş, 2200 karakterden uzun ya da 30'dan fazla hashtag içeriyor")
    check_video(args.video_url)
    print("--- açıklama ---\n" + caption + "\n----------------")
    if args.publish:
        publish(args.video_url, caption, args.cover_ms)
    else:
        print("Ön kontrol tamam. Paylaşmak için --publish ekle.")


if __name__ == "__main__":
    main()
