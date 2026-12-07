"""Iconos propios de Olidex: dos figuritas del album, una de atras y otra adelante con una franja roja y una
estrella dorada. Nada de pokebola (es marca de Nintendo). Escribe icon.svg, maskable.svg y los PNG.

Uso: python scripts/generar-iconos.py
"""
from pathlib import Path
from PIL import Image, ImageDraw
import math

TINTA = '#1C2B4A'
HUECO = '#E6DCC4'
BLANCO = '#FFFDF7'
ROJO = '#E2402B'
DORADO = '#D4A21C'
DORADO_OSCURO = '#B88A12'

SALIDA = Path(__file__).resolve().parent.parent / 'public' / 'icons'


def estrella(cx, cy, r_ext, r_int, puntas=5):
    pts = []
    for i in range(puntas * 2):
        r = r_ext if i % 2 == 0 else r_int
        a = -math.pi / 2 + i * math.pi / puntas
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def svg(escala, recorte):
    """escala achica el dibujo hacia el centro (maskable necesita margen). recorte: esquinas redondeadas o no."""
    def t(v):
        return round(256 + (v - 256) * escala, 2)
    fondo = f'<rect width="512" height="512" rx="{112 if recorte else 0}" fill="{TINTA}"/>'
    atras = (f'<rect x="{t(126)}" y="{t(128)}" width="{round(200*escala,2)}" height="{round(268*escala,2)}" rx="{round(24*escala,2)}" '
             f'fill="{HUECO}" transform="rotate(-11 {t(226)} {t(262)})"/>')
    cx, cy = t(282), t(254)
    w, h = 214 * escala, 286 * escala
    x, y = cx - w / 2, cy - h / 2
    franja = 40 * escala
    pts = ' '.join(f'{round(px,2)},{round(py,2)}' for px, py in estrella(cx, cy + 22 * escala, 74 * escala, 31 * escala))
    adelante = (f'<g transform="rotate(8 {cx} {cy})">'
                f'<clipPath id="c"><rect x="{round(x,2)}" y="{round(y,2)}" width="{round(w,2)}" height="{round(h,2)}" rx="{round(24*escala,2)}"/></clipPath>'
                f'<g clip-path="url(#c)"><rect x="{round(x,2)}" y="{round(y,2)}" width="{round(w,2)}" height="{round(h,2)}" fill="{BLANCO}"/>'
                f'<rect x="{round(x,2)}" y="{round(y,2)}" width="{round(w,2)}" height="{round(franja,2)}" fill="{ROJO}"/></g>'
                f'<polygon points="{pts}" fill="{DORADO}" stroke="{DORADO_OSCURO}" stroke-width="{round(6*escala,2)}" stroke-linejoin="round"/></g>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{fondo}{atras}{adelante}</svg>\n'


def png(tam, escala, recorte):
    s = 4  # se dibuja grande y se achica para que los bordes queden suaves
    lado = 512 * s
    img = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, lado - 1, lado - 1], radius=(112 * s if recorte else 0), fill=TINTA)

    def t(v):
        return (256 + (v - 256) * escala) * s

    def carta(cx, cy, w, h, angulo, dibujar):
        capa = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
        dc = ImageDraw.Draw(capa)
        dibujar(dc, cx, cy, w, h)
        # PIL gira al reves que SVG.
        capa = capa.rotate(-angulo, center=(cx, cy), resample=Image.BICUBIC)
        img.alpha_composite(capa)

    def atras(dc, cx, cy, w, h):
        dc.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], radius=24 * escala * s, fill=HUECO)

    def adelante(dc, cx, cy, w, h):
        x0, y0, x1, y1 = cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2
        mascara = Image.new('L', (lado, lado), 0)
        ImageDraw.Draw(mascara).rounded_rectangle([x0, y0, x1, y1], radius=24 * escala * s, fill=255)
        tarjeta = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
        dt = ImageDraw.Draw(tarjeta)
        dt.rectangle([x0, y0, x1, y1], fill=BLANCO)
        dt.rectangle([x0, y0, x1, y0 + 40 * escala * s], fill=ROJO)
        tarjeta.putalpha(Image.composite(tarjeta.getchannel('A'), Image.new('L', (lado, lado), 0), mascara))
        capa = dc._image
        capa.alpha_composite(tarjeta)
        pts = estrella(cx, cy + 22 * escala * s, 74 * escala * s, 31 * escala * s)
        dc.polygon(pts, fill=DORADO, outline=DORADO_OSCURO, width=round(6 * escala * s))

    carta(t(226), t(262), 200 * escala * s, 268 * escala * s, -11, atras)
    carta(t(282), t(254), 214 * escala * s, 286 * escala * s, 8, adelante)
    return img.resize((tam, tam), Image.LANCZOS)


def main():
    SALIDA.mkdir(parents=True, exist_ok=True)
    (SALIDA / 'icon.svg').write_text(svg(1, True), encoding='utf-8')
    (SALIDA / 'maskable.svg').write_text(svg(0.78, False), encoding='utf-8')
    png(192, 1, True).save(SALIDA / 'icon-192.png', optimize=True)
    png(512, 1, True).save(SALIDA / 'icon-512.png', optimize=True)
    png(512, 0.78, False).save(SALIDA / 'maskable-512.png', optimize=True)
    png(180, 0.86, False).convert('RGB').save(SALIDA / 'apple-touch-icon.png', optimize=True)
    print('iconos listos en', SALIDA)


if __name__ == '__main__':
    main()
