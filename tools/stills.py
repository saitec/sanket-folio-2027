"""One flat picture of each machine at rest, for before the scripts run and for the small ones in the text: public/stills/*.webp
    oven/bin/python tools/stills.py       (the two pictures of the whole drive come from tools/drive.mjs)"""
import json, math, pathlib, sys
from PIL import Image
R = pathlib.Path(__file__).parents[1]; T = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else R / 'public/toys'; J = json.loads((T / 'toys.json' if len(sys.argv) > 1 else R / 'lib/toys.json').read_text())
def still(name, size, more, toy=None, body=True):
    file = name; name = toy or name; b = J[name]['body']; k = size / b['w']; W = Image.new('RGBA', (size, round(b['h'] * k)))
    def put(toy, layer, x=0, y=0, turn=0, s=1):
        l = J[toy][layer]; i = Image.open(T / f'{toy}-{layer}.webp').convert('RGBA').resize((round(l['w'] * k * s), round(l['h'] * k * s)), Image.LANCZOS)
        if turn: i = i.rotate(turn, Image.BICUBIC, expand=True)
        W.alpha_composite(i, (round(W.width / 2 + x * k - i.width / 2), round(W.height / 2 - y * k - i.height / 2)))
    if body: put(name, 'body')
    more(put); W.save(R / f'public/stills/{file}.webp', quality=88, method=6); print(file, W.size)
def coin(put, sign=True):
    i = J['coin']['info']; n = int(2 * math.pi * i['race'] / (i['r'] * 2.5))
    for q in range(n): put('parts', 'ball', math.cos(q / n * 2 * math.pi) * i['race'], math.sin(q / n * 2 * math.pi) * i['race'], s=i['r'] / 13.2)
    if sign: put('coin', 'mark')
def net(put):
    i = J['net']['info']; n = int(2 * math.pi * i['race'] / (i['r'] * 2.5))
    for q in range(n): put('parts', 'ball', math.cos(q / n * 2 * math.pi) * i['race'], math.sin(q / n * 2 * math.pi) * i['race'], s=i['r'] / 13.2)
    put('net', 'mark')
still('coin', 440, coin); still('coin-base', 440, lambda put: coin(put, False), 'coin'); still('coin-sign', 440, lambda put: put('coin', 'mark'), 'coin', False); still('net', 440, net); still('card', 936, lambda put: None); still('polaris', 1000, lambda put: put('polaris', 'needle', *J['polaris']['info']['hub'], turn=90))
