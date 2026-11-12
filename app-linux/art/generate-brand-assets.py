# Generates OneA57 brand art in the exact OneOS visual language, using the
# REAL Samsung Galaxy A57 5G (SM-A576B, Awesome Navy) official press renders:
#   - images/onea57-banner-{light,dark}-2x.png  (2400x720 README hero banners)
#   - images/onea57-social-preview.png          (1280x640 GitHub social preview)
#
# Sources (in art/):
#   - oneos-icon-source.png        exact official OneOS icon (unchanged)
#   - a57/a57-front.jpg            Galaxy A57 5G front (One UI phone)
#   - a57/a57-front-back.jpg       Galaxy A57 5G front + back combo (OneA57 phone)
#   - a57/a57-back-right-30.jpg    spare official render kept for future art
#
# The OneA57 device gets a OneOS-blue screen (exact icon, OneA57 wordmark and
# the OneA57 ROM family pills: Arch Linux, AxionAOSP, + more). The original
# One UI wallpaper stays on the left phone.
#
# Requirements: Python 3 with Pillow (PIL).
# Usage: python art\generate-brand-assets.py
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
from collections import deque
import os
import math

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
APP_ROOT = os.path.dirname(SCRIPT_DIR)
REPO_ROOT = os.path.dirname(APP_ROOT)
IMAGES_DIR = os.path.join(REPO_ROOT, "images")

ICON_SRC = os.path.join(SCRIPT_DIR, "oneos-icon-source.png")
PHOTO_FRONT = os.path.join(SCRIPT_DIR, "a57", "a57-front.jpg")
PHOTO_COMBO = os.path.join(SCRIPT_DIR, "a57", "a57-front-back.jpg")

FONT_DIRS = [
    r"C:\Windows\Fonts",
    "/usr/share/fonts/truetype/msttcorefonts",
    "/usr/share/fonts/truetype/dejavu",
    "/usr/share/fonts",
]

ROM_PILLS = ["Arch Linux", "AxionAOSP", "+ more"]
TAGLINE_1 = "Arch Linux, AxionAOSP and more"
TAGLINE_2 = "Nothing flashed. Switch from an app, come back the same way."
SOCIAL_2 = "Galaxy A57 5G. Nothing flashed."


def load_font(size, bold=False):
    names = ["segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf"] if bold else [
        "segoeui.ttf", "arial.ttf", "DejaVuSans.ttf"]
    for d in FONT_DIRS:
        for n in names:
            p = os.path.join(d, n)
            if os.path.isfile(p):
                return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def cutout_photo(path, max_h=1300):
    """Loads a white-background press render and removes the white background."""
    im = Image.open(path).convert("RGB")
    scale = max_h / im.height
    im = im.resize((round(im.width * scale), max_h), Image.LANCZOS)
    w, h = im.size
    px = im.load()

    def is_bg(p):
        r, g, b = p
        return r >= 242 and g >= 242 and b >= 242

    visited = bytearray(w * h)
    dq = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg(px[x, y]) and not visited[y * w + x]:
                visited[y * w + x] = 1
                dq.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg(px[x, y]) and not visited[y * w + x]:
                visited[y * w + x] = 1
                dq.append((x, y))
    while dq:
        x, y = dq.popleft()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h:
                i = ny * w + nx
                if not visited[i] and is_bg(px[nx, ny]):
                    visited[i] = 1
                    dq.append((nx, ny))

    mask = Image.new("L", (w, h), 255)
    mp = mask.load()
    for y in range(h):
        row = y * w
        for x in range(w):
            if visited[row + x]:
                mp[x, y] = 0
    # erode 1px (kills white fringe on dark themes) and soften edges
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    rgba = im.convert("RGBA")
    rgba.putalpha(mask)
    return rgba.crop(mask.getbbox())


def find_screen_mask(combo):
    """Finds the front display region (light wallpaper) in the front+back combo."""
    w, h = combo.size
    px = combo.load()
    seed = None
    for y in range(h // 2, h):
        for x in range(w // 2, w):
            r, g, b, a = px[x, y]
            if a > 200 and r + g + b > 300:
                seed = (x, y)
                break
        if seed:
            break
    if not seed:
        raise RuntimeError("A57 screen seed not found")
    mask = Image.new("L", (w, h), 0)
    mp = mask.load()
    seen = bytearray(w * h)
    dq = deque([seed])
    seen[seed[1] * w + seed[0]] = 1
    while dq:
        x, y = dq.popleft()
        r, g, b, a = px[x, y]
        if a < 128 or (r + g + b) < 330 or b < 120:
            continue
        mp[x, y] = 255
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h:
                i = ny * w + nx
                if not seen[i]:
                    seen[i] = 1
                    dq.append((nx, ny))
    return mask


def gradient_v(w, h, top, bottom):
    base = Image.new("RGB", (1, 2))
    base.putpixel((0, 0), top)
    base.putpixel((0, 1), bottom)
    return base.resize((w, h), Image.BILINEAR)


def draw_centered_text(d, cx, y, text, fnt, fill):
    w = d.textlength(text, font=fnt)
    d.text((cx - w / 2, y), text, font=fnt, fill=fill)


def make_combo_with_screen(combo, icon):
    """Replaces the UI wallpaper on the combo's front phone with the OneA57 screen."""
    mask = find_screen_mask(combo)
    x0, y0, x1, y1 = mask.getbbox()
    sw, sh = x1 - x0, y1 - y0

    # Exact OneOS blue gradient (#5288E8 -> #1C5FD6) as the screen background
    scr = gradient_v(sw, sh, (82, 136, 232), (28, 95, 214)).convert("RGBA")
    g = Image.new("L", (sw, sh), 0)
    ImageDraw.Draw(g).ellipse((sw * 0.30, -sh * 0.10, sw * 1.15, sh * 0.55), fill=90)
    g = g.filter(ImageFilter.GaussianBlur(60))
    glow_color = Image.new("RGBA", (sw, sh), (180, 210, 255, 255))
    scr = Image.composite(Image.blend(scr, glow_color, 0.35), scr, g)
    d = ImageDraw.Draw(scr)

    isz = int(sw * 0.34)
    ic = icon.resize((isz, isz), Image.LANCZOS)
    scr.alpha_composite(ic, ((sw - isz) // 2, int(sh * 0.115)))

    f_title = load_font(max(10, int(sw * 0.155)), True)
    y_title = int(sh * 0.115) + isz + int(sh * 0.035)
    w_one = d.textlength("One", font=f_title)
    w_a57 = d.textlength("A57", font=f_title)
    tracking = sw * 0.03
    tx = (sw - (w_one + w_a57 - tracking)) / 2
    d.text((tx, y_title), "One", font=f_title, fill=(255, 255, 255, 255))
    d.text((tx + w_one - tracking, y_title), "A57", font=f_title, fill=(191, 219, 254, 255))

    f_pill = load_font(max(8, int(sw * 0.066)), True)
    pill_h = int(sw * 0.125)
    gap = int(pill_h * 0.38)
    py = int(sh * 0.475)
    for label in ROM_PILLS:
        tw = d.textlength(label, font=f_pill)
        pw = int(tw + pill_h * 1.15)
        px0 = (sw - pw) // 2
        d.rounded_rectangle((px0, py, px0 + pw, py + pill_h), pill_h / 2,
                            fill=(255, 255, 255, 235))
        bb = d.textbbox((0, 0), label, font=f_pill)
        th = bb[3] - bb[1]
        d.text((px0 + (pw - tw) / 2, py + (pill_h - th) / 2 - bb[1]), label,
               font=f_pill, fill=(28, 95, 214, 255))
        py += pill_h + gap

    layer = Image.new("RGBA", combo.size, (0, 0, 0, 0))
    layer.paste(scr, (x0, y0))
    layer.putalpha(ImageChops.multiply(layer.getchannel("A"), mask))
    out = combo.copy()
    out.alpha_composite(layer)
    return out


def bezier_arrow(size, p0, c1, c2, p1, hexcolor, width, ss=4):
    w, h = size
    layer = Image.new("RGBA", (w * ss, h * ss), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    col = tuple(int(hexcolor[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
    pts = []
    n = 80
    for i in range(n + 1):
        t = i / n
        mt = 1 - t
        x = mt ** 3 * p0[0] + 3 * mt * mt * t * c1[0] + 3 * mt * t * t * c2[0] + t ** 3 * p1[0]
        y = mt ** 3 * p0[1] + 3 * mt * mt * t * c1[1] + 3 * mt * t * t * c2[1] + t ** 3 * p1[1]
        pts.append((x * ss, y * ss))
    W = width * ss
    d.line(pts[:-4], fill=col, width=W, joint="curve")
    sx, sy = pts[0]
    d.ellipse((sx - W / 2, sy - W / 2, sx + W / 2, sy + W / 2), fill=col)
    ex, ey = pts[-1]
    tx, ty = ex - pts[-8][0], ey - pts[-8][1]
    ln = math.hypot(tx, ty)
    tx /= ln
    ty /= ln
    nx, ny = -ty, tx
    hl = W * 2.5
    hw = W * 1.45
    base_x, base_y = ex - tx * hl, ey - ty * hl
    d.polygon([(ex + tx * W * 0.25, ey + ty * W * 0.25),
               (base_x + nx * hw, base_y + ny * hw),
               (base_x - nx * hw, base_y - ny * hw)], fill=col)
    for bx, by in ((base_x + nx * hw, base_y + ny * hw),
                   (base_x - nx * hw, base_y - ny * hw)):
        d.ellipse((bx - W / 3, by - W / 3, bx + W / 3, by + W / 3), fill=col)
    return layer.resize((w, h), Image.LANCZOS)


def add_phone_shadow(canvas_rgba, phone_rgba, pos, w, h, darkness=90):
    shadow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    alpha = phone_rgba.getchannel("A").point(lambda v: int(v * darkness / 255))
    black = Image.new("RGBA", phone_rgba.size, (0, 0, 0, 255))
    black.putalpha(alpha)
    shadow.alpha_composite(black, (pos[0], pos[1] + 18))
    shadow = shadow.filter(ImageFilter.GaussianBlur(22))
    canvas_rgba.alpha_composite(shadow)


LIGHT = dict(
    bg=((252, 253, 254), (243, 247, 253), (234, 241, 251)),
    titleA=(17, 24, 39), titleB=(28, 95, 214),
    line1=(31, 41, 55), line2=(107, 114, 128), label=(17, 24, 39),
    border=(226, 232, 240),
    chip_bg=(234, 242, 255), chip_border=(191, 215, 255), chip_text=(28, 95, 214),
    glow=46, shadow=80,
    arrow_light="#2563EB", arrow_dark="#6D5AE6",
)
DARK = dict(
    bg=((11, 18, 32), (16, 27, 49), (10, 19, 36)),
    titleA=(248, 250, 252), titleB=(96, 165, 250),
    line1=(226, 232, 240), line2=(148, 163, 184), label=(248, 250, 252),
    border=(30, 41, 59),
    chip_bg=(20, 36, 66), chip_border=(45, 74, 128), chip_text=(147, 197, 253),
    glow=62, shadow=150,
    arrow_light="#3B82F6", arrow_dark="#8B7BF0",
)


def three_stop_gradient(w, h, stops):
    img = Image.new("RGB", (w, h))
    px = img.load()
    c0, c1, c2 = stops
    for y in range(h):
        ty = y / max(1, h - 1)
        for x in range(w):
            tx = x / max(1, w - 1)
            t = (tx + ty) / 2
            if t < 0.5:
                u = t * 2
                c = tuple(int(c0[i] + (c1[i] - c0[i]) * u) for i in range(3))
            else:
                u = (t - 0.5) * 2
                c = tuple(int(c1[i] + (c2[i] - c1[i]) * u) for i in range(3))
            px[x, y] = c
    return img


def rounded_mask(w, h, r):
    m = Image.new("L", (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255)
    return m


def draw_chip(d, x, y, text, fnt, t, padx=26, h=48):
    tw = d.textlength(text, font=fnt)
    w = int(tw + padx * 2)
    d.rounded_rectangle((x, y, x + w, y + h), h / 2, fill=t["chip_bg"],
                        outline=t["chip_border"], width=3)
    bb = d.textbbox((0, 0), text, font=fnt)
    th = bb[3] - bb[1]
    d.text((x + padx, y + (h - th) / 2 - bb[1]), text, font=fnt, fill=t["chip_text"])
    return w


def base_canvas(W, H, radius, t):
    gw, gh = W // 4, H // 4
    grad = three_stop_gradient(gw, gh, t["bg"]).resize((W, H), Image.BICUBIC).convert("RGBA")
    card = rounded_mask(W, H, radius)
    base = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    base.paste(grad, (0, 0), card)
    glowm = Image.new("L", (W, H), 0)
    ImageDraw.Draw(glowm).ellipse((W * 0.62, -H * 0.25, W * 1.12, H * 1.20), fill=255)
    glowm = glowm.filter(ImageFilter.GaussianBlur(110))
    glow = Image.new("RGBA", (W, H), (59, 130, 246, 0))
    glow.putalpha(glowm.point(lambda v: int(v * t["glow"] / 255)))
    base.alpha_composite(Image.composite(glow, Image.new("RGBA", (W, H), (0, 0, 0, 0)), card))
    return base, card


def place_phones(base, t, phone_ui, phone_a57, ui_x, a57_x, ph_y, ph_h, arrows_zone_w,
                 label_y, label_font_px):
    W, H = base.size
    ui_h = ph_h
    a57_h = ph_h
    ui_img = phone_ui.resize((round(phone_ui.width * ui_h / phone_ui.height), ui_h), Image.LANCZOS)
    a57_img = phone_a57.resize((round(phone_a57.width * a57_h / phone_a57.height), a57_h), Image.LANCZOS)
    add_phone_shadow(base, ui_img, (ui_x, ph_y), W, H, t["shadow"])
    add_phone_shadow(base, a57_img, (a57_x, ph_y), W, H, t["shadow"])
    base.alpha_composite(ui_img, (ui_x, ph_y))
    base.alpha_composite(a57_img, (a57_x, ph_y))

    ax0 = ui_x + ui_img.width
    ax1 = a57_x
    midx = (ax0 + ax1) / 2
    aw = max(90, min(arrows_zone_w, ax1 - ax0 - 8))
    arrow_scale = aw / 150.0
    top_layer_h = round(150 * arrow_scale)
    top = bezier_arrow((aw, top_layer_h), (14 * arrow_scale, 68 * arrow_scale),
                       (48 * arrow_scale, 8 * arrow_scale), (96 * arrow_scale, 16 * arrow_scale),
                       (134 * arrow_scale, 78 * arrow_scale), t["arrow_light"],
                       max(7, round(10 * arrow_scale)))
    bot = bezier_arrow((aw, top_layer_h), (136 * arrow_scale, 76 * arrow_scale),
                       (104 * arrow_scale, 136 * arrow_scale), (54 * arrow_scale, 136 * arrow_scale),
                       (16 * arrow_scale, 72 * arrow_scale), t["arrow_dark"],
                       max(7, round(10 * arrow_scale)))
    top_y = ph_y + round(166 * ph_h / 500)
    bot_y = top_y + round(120 * ph_h / 500)
    base.alpha_composite(top, (int(midx - aw / 2), top_y))
    base.alpha_composite(bot, (int(midx - aw / 2), bot_y))

    d = ImageDraw.Draw(base)
    f_lbl = load_font(label_font_px, True)
    draw_centered_text(d, ui_x + ui_img.width / 2, label_y, "One UI", f_lbl, t["label"])
    draw_centered_text(d, a57_x + a57_img.width / 2, label_y, "OneA57", f_lbl, t["label"])
    return ui_img.width, a57_img.width


def finish_card(base, card, t, radius, out):
    W, H = base.size
    bd = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(bd).rounded_rectangle((2, 2, W - 3, H - 3), max(2, radius - 2),
                                         outline=t["border"], width=3)
    base.alpha_composite(bd)
    base.putalpha(ImageChops.multiply(base.getchannel("A"), card))
    base.save(out)
    print("  " + out)


def make_banner(W, H, t, icon, phone_ui, phone_a57, out):
    base, card = base_canvas(W, H, 58, t)
    d = ImageDraw.Draw(base)

    # Left column: exact OneOS icon + OneA57 wordmark + family taglines + chips
    icon_sz = 200
    base.alpha_composite(icon.resize((icon_sz, icon_sz), Image.LANCZOS), (150, 146))
    f_title = load_font(118, True)
    x_text, y_text = 392, 172
    w_one = d.textlength("One", font=f_title)
    d.text((x_text, y_text), "One", font=f_title, fill=t["titleA"])
    d.text((x_text + w_one - 10, y_text), "A57", font=f_title, fill=t["titleB"])

    d.text((152, 426), TAGLINE_1, font=load_font(52), fill=t["line1"])
    d.text((154, 506), TAGLINE_2, font=load_font(36), fill=t["line2"])
    f_chip = load_font(25, True)
    cx = 154
    for lab in ROM_PILLS:
        cx += draw_chip(d, cx, 590, lab, f_chip, t, padx=24, h=50) + 14

    # Right: real Galaxy A57 5G photos (One UI phone + OneA57 phone)
    ph_h = 500
    ui_w = round(phone_ui.width * ph_h / phone_ui.height)
    a57_w = round(phone_a57.width * ph_h / phone_a57.height)
    gap = 150
    total_w = ui_w + gap + a57_w
    start_x = int(1350 + (980 - total_w) / 2)
    place_phones(base, t, phone_ui, phone_a57, start_x, start_x + ui_w + gap,
                 84, ph_h, gap, 606, 44)
    finish_card(base, card, t, 58, out)


def make_social(W, H, t, icon, phone_ui, phone_a57, out):
    base, card = base_canvas(W, H, 40, t)
    d = ImageDraw.Draw(base)

    icon_sz = 158
    base.alpha_composite(icon.resize((icon_sz, icon_sz), Image.LANCZOS), (76, 84))
    f_title = load_font(96, True)
    x_text, y_text = 258, 99
    w_one = d.textlength("One", font=f_title)
    d.text((x_text, y_text), "One", font=f_title, fill=t["titleA"])
    d.text((x_text + w_one - 9, y_text), "A57", font=f_title, fill=t["titleB"])

    d.text((80, 292), TAGLINE_1, font=load_font(36), fill=t["line1"])
    d.text((82, 354), SOCIAL_2, font=load_font(27), fill=t["line2"])
    f_chip = load_font(20, True)
    cx = 82
    for lab in ROM_PILLS:
        cx += draw_chip(d, cx, 420, lab, f_chip, t, padx=18, h=42) + 12

    ph_h = 360
    ui_w = round(phone_ui.width * ph_h / phone_ui.height)
    a57_w = round(phone_a57.width * ph_h / phone_a57.height)
    gap = 104
    total_w = ui_w + gap + a57_w
    start_x = int(648 + (604 - total_w) / 2)
    place_phones(base, t, phone_ui, phone_a57, start_x, start_x + ui_w + gap,
                 132, ph_h, gap, 516, 28)
    finish_card(base, card, t, 40, out)


def main():
    for p in (ICON_SRC, PHOTO_FRONT, PHOTO_COMBO):
        if not os.path.isfile(p):
            raise SystemExit("Missing source file: " + p)
    os.makedirs(IMAGES_DIR, exist_ok=True)
    icon = Image.open(ICON_SRC).convert("RGBA")
    print("Cutting out official Galaxy A57 5G renders...")
    phone_ui = cutout_photo(PHOTO_FRONT)
    phone_a57 = make_combo_with_screen(cutout_photo(PHOTO_COMBO), icon)

    print("Generating OneA57 brand art:")
    make_banner(2400, 720, LIGHT, icon, phone_ui, phone_a57,
                os.path.join(IMAGES_DIR, "onea57-banner-light-2x.png"))
    make_banner(2400, 720, DARK, icon, phone_ui, phone_a57,
                os.path.join(IMAGES_DIR, "onea57-banner-dark-2x.png"))
    make_social(1280, 640, LIGHT, icon, phone_ui, phone_a57,
                os.path.join(IMAGES_DIR, "onea57-social-preview.png"))


if __name__ == "__main__":
    main()
