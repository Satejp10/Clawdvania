"""Shared dimensions: every module reads the same plan, so parts always line up."""
from lib import *
from mats import REG

# floor levels
F1, F2, F3, F4 = 0.15, 4.0, 7.1, 10.2

# left block: side wall, rounded corner tower, front wall (x = -9.0 .. 1.2)
TR = 2.6                                  # tower radius
TC = np.array([-6.4, 2.6])                # tower centre
PL = Path((-9.0, 9.0), -90).line(6.4).arc(TR, 90).line(7.6)
SA, SF, SE = 6.4, PL.seg[2][1], PL.L      # start of the curve, start of the front, end of the front


def sx(x):
    """Distance along the left block's facade for a given x on the front."""
    return SF + (x + 6.4)


# third floor: the tower goes further round, the rest steps back to a terrace
PT = Path((-9.0, 9.0), -90).line(6.4).arc(TR, 157.38)
YB = 1.6                                  # set-back wall line
P3 = straight(-4.0, YB, 1.2, YB)

# right block
XR0, XR1 = 1.2, 9.8
YG = 0.4                                  # gallery front edge
YW = 2.8                                  # apartment wall line
PW = straight(XR0, YW, XR1, YW)           # s = x - XR0
PG = straight(XR0, YG, XR1, YG)

# stair: straight start, then a quarter turn to the right up to the gallery
SW = 1.7                                  # clear width
NR = 23                                   # risers
RISE = F2 / NR
PS = Path((3.4, -5.1), 90).line(1.74).arc(2.9, -90).line(1.6)
SL = PS.seg[2][1]                         # length of the climbing part
TREAD = SL / (NR - 1)
SC = np.array([6.3, -3.36])               # centre of the turn


def stair_z(s):
    """Height of the line through the step edges."""
    return np.clip(np.asarray(s, float) / TREAD * RISE + RISE, 0.0, F2)


# --------------------------------------------------------------------------
# builders: modules drop geometry into named builders, flush() turns them into objects
# --------------------------------------------------------------------------
_BK = {}
_ROOT = {}


def group(name):
    """Collection by path, e.g. 'Building/Cafe'."""
    if name in _ROOT:
        return _ROOT[name]
    par = None
    if '/' in name:
        par = group(name.rsplit('/', 1)[0])
    c = coll(name.rsplit('/', 1)[-1], par)
    _ROOT[name] = c
    return c


def B(name, grp='Building/Structure', angle=40):
    if name not in _BK:
        _BK[name] = (MB(name), grp, angle)
    return _BK[name][0]


def flush():
    out = []
    for name, (mb, grp, ang) in list(_BK.items()):
        ob = mb.build(group(grp), ang)
        if ob:
            out.append(ob)
    _BK.clear()
    return out


def mat(n):
    return REG[n]
