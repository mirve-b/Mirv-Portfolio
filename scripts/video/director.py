"""Hand-directed camera for screen recordings, in the style of a studio-made product demo.

The recording sits inset on a soft dark backdrop with rounded corners and a shadow. The camera
follows keyframes written by hand: it pushes in on the exact element being used, holds still while
it is used, and eases back out. Moves are quick ease-in-out curves, never a slow drift.

usage:
  director.py FFMPEG IN OUT --keys "t,z,x,y;t,z,x,y;..." [--trim START] [--speed "t0,t1,x;..."]

  t: seconds in the source; z: zoom (1 = recording fills the frame; WIDE is the resting shot);
  x,y: the source pixel the camera centres on. Between two keys the camera eases from one to the
  next; repeat a key at a later time to hold. Before the first key and after the last, it holds.
  A z of 0 means the resting wide shot. A close-up held between two equal keys creeps in by a few
  percent, so it never sits frozen.

  --speed plays the source from t0 to t1 at x times speed (loading spinners, repeated steps), with a
  short ramp in and out so the change is never a jolt. Key moments stay at 1x.

Camera moves get a touch of motion blur, like a real camera, so pushes read as one smooth sweep.
"""
import re
import subprocess
import sys

import cv2
import numpy as np

FF, SRC, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
args = sys.argv[4:]
KEYS = [tuple(map(float, k.split(','))) for k in args[args.index('--keys') + 1].split(';')]
TRIM = float(args[args.index('--trim') + 1]) if '--trim' in args else 0.0
SPEED = [tuple(map(float, k.split(','))) for k in args[args.index('--speed') + 1].split(';')] if '--speed' in args else []

WIDE = 0.86            # resting shot: the recording at 86% of the frame
RADIUS = 14            # corner radius of the recording, in source pixels
SHADOW_BLUR = 41
SHADOW_ALPHA = 0.55


def probe(path):
    out = subprocess.run([FF, '-hide_banner', '-i', path], capture_output=True, text=True).stderr
    m = re.search(r'Video: .*?, (\d{3,5})x(\d{3,5})', out)
    fps = float(re.search(r'([\d.]+) fps', out).group(1))
    return int(m.group(1)), int(m.group(2)), fps


W, H, FPS = probe(SRC)

# ---------------------------------------------------------------- camera path
keys = sorted((t, z if z > 0 else WIDE, x if z > 0 else W / 2, y if z > 0 else H / 2) for t, z, x, y in KEYS)
# held close-ups creep in slightly: about 3% over a three-second hold
for n in range(len(keys) - 1):
    (t0, z0, x0, y0), (t1, z1, x1, y1) = keys[n], keys[n + 1]
    if z0 > 1 and (z0, x0, y0) == (z1, x1, y1):
        keys[n + 1] = (t1, z1 * (1 + 0.03 * min(1.0, (t1 - t0) / 3)), x1, y1)


def ease(u):
    return 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2


def camera(t):
    if t <= keys[0][0]:
        return keys[0][1:]
    if t >= keys[-1][0]:
        return keys[-1][1:]
    for (t0, z0, x0, y0), (t1, z1, x1, y1) in zip(keys, keys[1:]):
        if t0 <= t <= t1:
            u = ease((t - t0) / (t1 - t0)) if t1 > t0 else 1.0
            z = float(np.exp(np.log(z0) + (np.log(z1) - np.log(z0)) * u))  # even speed in and out
            return z, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u
    return keys[-1][1:]


# ---------------------------------------------------------------- the static layers
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
d = np.sqrt(((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H * 0.42) / (H * 0.75)) ** 2)
glow = np.clip(1 - d, 0, 1)[..., None] ** 1.6
# warm charcoal centre falling off to near-black, a whisper of KAEL red in the glow
bg = np.float32([10, 9, 9]) + glow * np.float32([36, 22, 24])  # RGB

mask = np.zeros((H, W), np.float32)
cv2.rectangle(mask, (RADIUS, 0), (W - 1 - RADIUS, H - 1), 1, -1)
cv2.rectangle(mask, (0, RADIUS), (W - 1, H - 1 - RADIUS), 1, -1)
for cx_, cy_ in ((RADIUS, RADIUS), (W - 1 - RADIUS, RADIUS), (RADIUS, H - 1 - RADIUS), (W - 1 - RADIUS, H - 1 - RADIUS)):
    cv2.circle(mask, (cx_, cy_), RADIUS, 1, -1, lineType=cv2.LINE_AA)
mask = cv2.GaussianBlur(mask, (3, 3), 0)

PADS = 80  # room for the shadow to spread past the recording's edge
shadow_src = np.zeros((H + 2 * PADS, W + 2 * PADS), np.float32)
shadow_src[PADS:PADS + H, PADS:PADS + W] = mask
shadow_src = cv2.GaussianBlur(shadow_src, (SHADOW_BLUR, SHADOW_BLUR), 0)


def affine(z, cx, cy):
    if z <= 1:
        cx, cy = W / 2, H / 2           # smaller than the frame: stay centred
    else:
        hw, hh = W / (2 * z), H / (2 * z)  # never show past the recording's edges
        cx = float(np.clip(cx, hw, W - hw))
        cy = float(np.clip(cy, hh, H - hh))
    return np.float32([[z, 0, W / 2 - z * cx], [0, z, H / 2 - z * cy]])


def compose(frame, z, cx, cy):
    M = affine(z, cx, cy)
    if z >= 0.999:
        # the recording fills the frame: no backdrop to draw
        return cv2.warpAffine(frame, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    f = cv2.warpAffine(frame, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT).astype(np.float32)
    a = cv2.warpAffine(mask, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)[..., None]
    Ms = M.copy()
    Ms[0, 2] -= z * PADS
    Ms[1, 2] -= z * PADS - 14 * z  # shadow falls a little below
    s = cv2.warpAffine(shadow_src, Ms, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)[..., None]
    return bg * (1 - s * SHADOW_ALPHA) * (1 - a) + f * a


def shift(t0, t1):
    """How far the picture moves between two moments, in output pixels (zoom counted at the edges)."""
    z0, x0, y0 = camera(t0)
    z1, x1, y1 = camera(t1)
    m0, m1 = affine(z0, x0, y0), affine(z1, x1, y1)
    corners = np.float32([[0, 0, 1], [W, 0, 1], [0, H, 1], [W, H, 1], [W / 2, H / 2, 1]])
    return float(np.abs(corners @ m0.T - corners @ m1.T).max())


def speed_at(t):
    x = 1.0
    for t0, t1, f in SPEED:
        ramp = min(0.3, (t1 - t0) / 3)
        if t0 <= t <= t1:
            u = min(1.0, (t - t0) / ramp, (t1 - t) / ramp)
            x = 1 + (f - 1) * (0.5 - 0.5 * np.cos(np.pi * u))
    return x


# ---------------------------------------------------------------- render
dec = subprocess.Popen([FF, '-v', 'error', '-ss', str(TRIM), '-i', SRC, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                       stdout=subprocess.PIPE)
enc = subprocess.Popen([FF, '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                        '-r', str(FPS), '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '23',
                        '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
size = W * H * 3
src_i, frame = -1, None
t = TRIM
written = 0
while True:
    want = int(round((t - TRIM) * FPS))
    while src_i < want:
        buf = dec.stdout.read(size)
        if len(buf) < size:
            frame = None
            break
        frame = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
        src_i += 1
    if frame is None:
        break
    dt = speed_at(t) / FPS            # source time covered by this output frame
    move = shift(t - dt / 2, t + dt / 2)
    if move < 1.2:
        out = compose(frame, *camera(t))
    else:
        # motion blur: average camera positions sub-pixel apart across part of a frame, like a real shutter
        # 0.35 of a frame: enough to smooth the sweep, short enough that text never doubles
        n = int(min(14, np.ceil(move * 0.35 / 0.75)) + 1)
        out = sum(compose(frame, *camera(t + dt * (k / (n - 1) - 0.5) * 0.35)) for k in range(n)) / n
    enc.stdin.write(np.clip(out, 0, 255).astype(np.uint8).tobytes())
    written += 1
    t += dt
enc.stdin.close()
enc.wait()
dec.kill()
print(f'{SRC.split("/")[-1]}: {written} frames ({written / FPS:.1f}s)')
