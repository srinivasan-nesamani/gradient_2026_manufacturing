"""Statement 4 (Manufacturing) generator: switch to a substitute part without
scrap or stoppage. Builds exactly the layout in data/SCHEMA.md (the judges'
version 1).

    make data SEED=42 OUT=data/out    runs: python data/generate.py --seed 42 --out data/out

Writes into --out:
  plants.csv lines.csv products.csv bom.csv parts_catalogue.csv stock.csv
  schedule.csv discontinuations.csv scenarios.csv scenario_delays.csv
  meta.json                {"statement": 4, "seed", "as_of_date", "params": {"recert_days": 30}}
  _key/answer_key.json     record types `events` (with `qualifying`) and `cutoffs`

Planted (statement page, exact): 10 events = 6 exact + 2 needing
re-certification + 1 with no qualifying part + 1 more exact event on the same
line in the same Mon-Sun week as another. Each event has exactly 2 near-misses;
every other active part qualifies (planted only) or fails two or more hard
specs. Tags are set exactly when their condition (SCHEMA 6) holds.

The answer key is computed from the generated rows with the hard-spec rule and
a day-by-day simulator that follows the statement's simulation rules, then
checked against what was meant to be planted. `make data` fails if any
generator check (statement + SCHEMA 6) fails. No model is called: free-form
spec_text is filled from the team's committed pool in
data/templates/spec_text_freeform.json.
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import random
import re
import string
import time
from dataclasses import dataclass, field
from datetime import date, timedelta
from decimal import ROUND_CEILING, ROUND_FLOOR, ROUND_HALF_EVEN, Decimal
from pathlib import Path
from typing import Any

STATEMENT = 4
HORIZON = 90
N_SCENARIOS = 50
RECERT_DAYS = 30
N_PLANTS = 3
LINES_PER_PLANT = 4
N_PRODUCTS = 40
N_BOM_PARTS = 600
N_CATALOGUE = 1500
N_SUPPLIERS = 60
MIN_ACTIVE_PER_FAMILY = 60
MAX_ATTEMPTS = 60

TEMPLATES = Path(__file__).parent / "templates" / "spec_text_freeform.json"
Q6 = Decimal("0.000001")
HUNDREDTH = Decimal("0.01")
TAGS = ["multi_level", "recert", "late_substitute", "quality_hold", "same_line"]

# ---------------------------------------------------------- SCHEMA section 3
CERTS = ["ISO 9001", "IATF 16949", "RoHS", "REACH", "CE", "ATEX"]
UNITS: dict[str, tuple[str, Decimal]] = {  # unit -> (kind, factor to base unit)
    "N": ("load", Decimal(1)),
    "kN": ("load", Decimal(1000)),
    "mA": ("current", Decimal("0.001")),
    "A": ("current", Decimal(1)),
    "kPa": ("pressure", Decimal(1)),
    "bar": ("pressure", Decimal(100)),
    "MPa": ("pressure", Decimal(1000)),
    "Ncm": ("torque", Decimal("0.01")),
    "Nm": ("torque", Decimal(1)),
    "V": ("voltage", Decimal(1)),
    "kV": ("voltage", Decimal(1000)),
    "W": ("power", Decimal(1)),
    "kW": ("power", Decimal(1000)),
}
UNIT_WORDS = {
    "N": "newtons",
    "kN": "kilonewtons",
    "mA": "milliamps",
    "A": "amps",
    "kPa": "kilopascals",
    "bar": "bar",
    "MPa": "megapascals",
    "Ncm": "newton centimetres",
    "Nm": "newton metres",
    "V": "volts",
    "kV": "kilovolts",
    "W": "watts",
    "kW": "kilowatts",
}
KIND_UNITS: dict[str, list[str]] = {}
for _u, (_k, _f) in UNITS.items():
    KIND_UNITS.setdefault(_k, []).append(_u)
BASE_RANGE = {  # SCHEMA 3 "Ranges", in the kind's base unit
    "load": (Decimal(200), Decimal(80000)),
    "current": (Decimal("0.1"), Decimal(100)),
    "pressure": (Decimal(100), Decimal(40000)),
    "torque": (Decimal("0.5"), Decimal(500)),
    "voltage": (Decimal(25), Decimal(3000)),
    "power": (Decimal(5), Decimal(15000)),
}
MATERIAL_ALIASES = {
    "chrome steel": ["bearing steel", "chromium steel"],
    "carbon steel": ["plain carbon steel"],
    "stainless steel 304": ["304 stainless", "A2 stainless"],
    "stainless steel 316": ["316 stainless", "A4 stainless"],
    "alloy steel": ["low-alloy steel"],
    "rolled steel": ["sheet steel"],
    "brass": ["yellow brass"],
    "PA66": ["nylon 66", "polyamide 66"],
    "PBT": ["polybutylene terephthalate"],
    "polycarbonate": ["PC"],
    "NBR": ["nitrile rubber", "nitrile"],
    "FKM": ["fluoroelastomer", "fluorocarbon rubber"],
    "EPDM": ["ethylene propylene rubber"],
    "silicone": ["silicone rubber", "VMQ"],
    "POM": ["acetal", "polyoxymethylene"],
    "polypropylene": ["PP film"],
    "polyester": ["PET film"],
    "ceramic": ["ceramic dielectric"],
    "aluminium": ["aluminum"],
    "cast iron": ["grey iron"],
}

# The 7 sibling pairs. dims: (name, low, high, added-to) in mm; the generator's
# own ranges sit inside SCHEMA's 1.00-400.00. rating: (low, high) in `unit`;
# places: decimals the rating is written with in `unit`.
PAIRS: list[dict[str, Any]] = [
    {
        "families": [
            ("ball_bearing", "Ball bearing"),
            ("roller_bearing", "Roller bearing"),
        ],
        "dims": [
            ("bore", 5, 80, None),
            ("outer diameter", 10, 60, "bore"),
            ("width", 5, 40, None),
        ],
        "unit": "kN",
        "places": 2,
        "rating": (1, 60),
        "materials": ["chrome steel", "stainless steel 304", "stainless steel 316"],
        "tols": ["0.01", "0.02", "0.05"],
    },
    {
        "families": [("hex_bolt", "Hex bolt"), ("dowel_pin", "Dowel pin")],
        "dims": [("diameter", 2, 30, None), ("length", 6, 200, None)],
        "unit": "kN",
        "places": 2,
        "rating": (0.5, 60),
        "materials": [
            "carbon steel",
            "stainless steel 304",
            "stainless steel 316",
            "brass",
        ],
        "tols": ["0.05", "0.10", "0.20"],
    },
    {
        "families": [("relay", "Relay"), ("contactor", "Contactor")],
        "dims": [
            ("length", 15, 120, None),
            ("width", 10, 80, None),
            ("height", 10, 90, None),
        ],
        "unit": "A",
        "places": 1,
        "rating": (1, 80),
        "materials": ["PA66", "PBT", "polycarbonate"],
        "tols": ["0.10", "0.20", "0.50"],
    },
    {
        "families": [("o_ring", "O-ring"), ("quad_ring", "Quad ring")],
        "dims": [("inner diameter", 3, 300, None), ("cross section", 1, 12, None)],
        "unit": "bar",
        "places": 1,
        "rating": (5, 300),
        "materials": ["NBR", "FKM", "EPDM", "silicone"],
        "tols": ["0.10", "0.20", "0.50"],
    },
    {
        "families": [("spur_gear", "Spur gear"), ("helical_gear", "Helical gear")],
        "dims": [
            ("pitch diameter", 40, 300, None),
            ("face width", 4, 60, None),
            ("bore", 4, 40, None),
        ],
        "unit": "Nm",
        "places": 2,
        "rating": (1, 400),
        "materials": ["alloy steel", "brass", "POM"],
        "tols": ["0.01", "0.02", "0.05"],
    },
    {
        "families": [
            ("capacitor", "Capacitor"),
            ("snubber_capacitor", "Snubber capacitor"),
        ],
        "dims": [("diameter", 4, 80, None), ("height", 6, 150, None)],
        "unit": "V",
        "places": 0,
        "rating": (50, 2500),
        "materials": ["polypropylene", "polyester", "ceramic"],
        "tols": ["0.05", "0.10", "0.20"],
    },
    {
        "families": [("dc_motor", "DC motor"), ("gear_motor", "Gear motor")],
        "dims": [
            ("frame diameter", 20, 200, None),
            ("length", 30, 300, None),
            ("shaft diameter", 2, 40, None),
        ],
        "unit": "W",
        "places": 0,
        "rating": (10, 12000),
        "materials": ["aluminium", "cast iron", "rolled steel"],
        "tols": ["0.10", "0.20", "0.50"],
    },
]
FAMILY_PAIR: dict[str, int] = {}
DISPLAY: dict[str, str] = {}
for _i, _p in enumerate(PAIRS):
    for _fam, _disp in _p["families"]:
        FAMILY_PAIR[_fam] = _i
        DISPLAY[_fam] = _disp
FAMILIES = sorted(FAMILY_PAIR)


def pair_of(family: str) -> dict[str, Any]:
    return PAIRS[FAMILY_PAIR[family]]


def kind_of(family: str) -> str:
    return UNITS[pair_of(family)["unit"]][0]


def dim_names(family: str) -> list[str]:
    return [d[0] for d in pair_of(family)["dims"]]


def sibling(family: str) -> str:
    return next(f for f, _ in pair_of(family)["families"] if f != family)


class Retry(Exception):
    """This attempt hit a conflict; the build restarts with a new random stream."""


# ---------------------------------------------------------------- helpers


def fmt(d: Decimal) -> str:
    """A Decimal as plain text: no exponent, no trailing zeros."""
    s = format(d.normalize(), "f")
    return "0" if s == "-0" else s


def places_of(d: Decimal) -> int:
    exp = d.normalize().as_tuple().exponent
    return max(0, -exp) if isinstance(exp, int) else 99


def q6(d: Decimal) -> Decimal:
    return d.quantize(Q6, rounding=ROUND_HALF_EVEN)


def dec(rng: random.Random, lo: float, hi: float, places: int) -> Decimal:
    q = Decimal(1).scaleb(-places)
    return Decimal(str(rng.uniform(lo, hi))).quantize(q, rounding=ROUND_HALF_EVEN)


def money(d: Decimal) -> Decimal:
    return min(
        Decimal("500.00"),
        max(Decimal("0.50"), d.quantize(HUNDREDTH, rounding=ROUND_HALF_EVEN)),
    )


def scaled(
    d: Decimal, lo: float, hi: float, rng: random.Random, rounding: str, places: int
) -> Decimal:
    q = Decimal(1).scaleb(-places)
    return (d * Decimal(str(round(rng.uniform(lo, hi), 3)))).quantize(
        q, rounding=rounding
    )


# ------------------------------------------------------------------ parts


@dataclass
class Part:
    key: int
    family: str
    dims: dict[str, Decimal]
    tol: Decimal
    rating: Decimal  # as written, in `unit`
    unit: str
    material: str  # canonical
    certs: list[str]
    supplier: str = "SUP001"
    lead: int = 10
    cost: Decimal = Decimal("1.00")
    status: str = "active"
    role: str = "background"  # background, original, substitute, qualifier, near_miss, lookalike
    event: int | None = None
    planned_fail: str | None = None
    in_bom: bool = False
    freeform: bool = False
    devices: list[str] = field(default_factory=list)  # F2-F6 used on top of F1
    part_id: str = ""
    spec_text: str = ""

    @property
    def base_rating(self) -> Decimal:
        return self.rating * UNITS[self.unit][1]


def hard_spec_failures(o: Part, c: Part) -> list[str]:
    """Statement hard-spec rule, read as SCHEMA 5.5 says (dimensions by name)."""
    failed: list[str] = []
    if c.family != o.family:
        failed.append("family")
    if any(n not in c.dims or abs(c.dims[n] - v) > o.tol for n, v in o.dims.items()):
        failed.append("dimension")
    kc, fc = UNITS[c.unit]
    ko, fo = UNITS[o.unit]
    if kc != ko or q6(c.rating * fc / fo) < q6(o.rating):
        failed.append("rating")
    if c.material != o.material:
        failed.append("material")
    return failed


def margin_ok(o: Part, c: Part) -> bool:
    """SCHEMA 6 safety margins of an active same-pair part against an original."""
    for n, v in o.dims.items():
        if n in c.dims:
            diff = abs(c.dims[n] - v)
            if o.tol / 2 < diff < o.tol * Decimal("1.5"):
                return False
    if UNITS[c.unit][0] == UNITS[o.unit][0]:
        cb, ob = c.base_rating, o.base_rating
        if ob * Decimal("0.9") < cb < ob:
            return False
    return True


def needs_recert(c: Part, required: set[str]) -> bool:
    return not required.issubset(c.certs)


def write_rating(base_written: Decimal, unit: str, target: str) -> Decimal | None:
    """`base_written` (in `unit`) expressed in `target`, if it fits 0-3 decimals."""
    v = base_written * UNITS[unit][1] / UNITS[target][1]
    return v if places_of(v) <= 3 else None


def random_dims(rng: random.Random, family: str) -> dict[str, Decimal]:
    out: dict[str, Decimal] = {}
    for name, lo, hi, ref in pair_of(family)["dims"]:
        v = dec(rng, lo, hi, rng.choice([0, 1, 2, 2]))
        if ref is not None:
            v += out[ref]
        out[name] = min(Decimal("400.00"), max(Decimal("1.00"), v)).quantize(HUNDREDTH)
    return out


def random_part(rng: random.Random, key: int, family: str) -> Part:
    pr = pair_of(family)
    lo, hi = pr["rating"]
    rating = dec(rng, lo, hi, rng.choice(range(pr["places"] + 1)))
    unit = pr["unit"]
    if rng.random() < 0.15:
        alt = rng.choice(KIND_UNITS[UNITS[unit][0]])
        r2 = write_rating(rating, unit, alt)
        if r2 is not None:
            rating, unit = r2, alt
    return Part(
        key=key,
        family=family,
        dims=random_dims(rng, family),
        tol=Decimal(rng.choice(pr["tols"])),
        rating=rating,
        unit=unit,
        material=rng.choice(pr["materials"]),
        certs=sorted(
            rng.sample(CERTS, rng.choice([0, 1, 1, 2, 2, 3])), key=CERTS.index
        ),
        supplier=f"SUP{rng.randint(1, N_SUPPLIERS):03d}",
        lead=rng.randint(5, 60),
        cost=money(dec(rng, 0.5, 300.0, 2)),
    )


# ----------------------------------------------------------------- events


@dataclass
class Event:
    idx: int
    kind: str  # exact, recert, none
    tags: set[str]
    family: str = ""
    orig: Part | None = None
    products: list[str] = field(default_factory=list)
    placements: list[tuple[str, int]] = field(default_factory=list)  # (product, depth)
    required: set[str] = field(default_factory=set)
    notice: int = 0
    sub_lead: int = 10  # the winner's lead_time_days (notional for kind none)
    lead: int = 10  # incl. recert_days
    last_delivery: int = 0
    delays: list[int] = field(default_factory=lambda: [0] * N_SCENARIOS)
    tie: str | None = None  # None, "recert_shorter", "same_status"
    alt_unit: str | None = None  # None, "equal", "other"
    lookalike: bool = True
    event_id: str = ""
    lines: list[str] = field(default_factory=list)
    winner: Part | None = None
    winner_recert: bool = False
    qualifying: list[str] = field(default_factory=list)
    rejected: list[tuple[str, str]] = field(default_factory=list)

    @property
    def expected_arrival(self) -> int:
        return self.notice + self.lead

    def arrival(self, scenario: int) -> int:
        return self.expected_arrival + self.delays[scenario]


def plan_events(rng: random.Random) -> list[Event]:
    """Kinds and tags. Index 9 is the extra exact event; it and one of the six
    exact events form the same_line pair."""
    kinds = ["exact"] * 6 + ["recert"] * 2 + ["none", "exact"]
    events = [Event(idx=i, kind=k, tags=set()) for i, k in enumerate(kinds)]
    partner = rng.randrange(6)
    events[partner].tags.add("same_line")
    events[9].tags.add("same_line")
    events[6].tags.add("recert")
    events[7].tags.add("recert")
    for i in rng.sample([i for i in range(6) if i != partner], 2):
        events[i].tags.add("late_substitute")
    with_sub = [e.idx for e in events if e.kind != "none"]
    for i in rng.sample(range(10), rng.choice([3, 4])):
        events[i].tags.add("multi_level")
    for i in rng.sample(with_sub, rng.choice([2, 3])):
        events[i].tags.add("quality_hold")
    # Cost ties: one exact event whose tied part needs recert with a shorter
    # lead time; one more event with a same-status tie.
    exact = [i for i in range(10) if events[i].kind == "exact"]
    t1 = rng.choice(exact)
    events[t1].tie = "recert_shorter"
    events[rng.choice([i for i in with_sub if i != t1])].tie = "same_status"
    # Ratings written in another unit: 3 events, one of them exactly equal.
    alt = rng.sample(with_sub, 3)
    events[alt[0]].alt_unit = "equal"
    for i in alt[1:]:
        events[i].alt_unit = "other"
    for i in rng.sample(range(10), 3):
        events[i].lookalike = rng.random() < 0.5 or events[i].kind == "none"
    return events


# ------------------------------------------------------------------ build


def build(seed: int) -> dict[str, Any]:
    pool = json.loads(TEMPLATES.read_text(encoding="utf-8"))
    errors: list[str] = []
    for attempt in range(MAX_ATTEMPTS):
        rng = random.Random(f"gradient-s4:{seed}:{attempt}")
        try:
            return _build(rng, seed, pool)
        except Retry as exc:
            errors.append(str(exc))
    raise SystemExit(
        f"generator gave up after {MAX_ATTEMPTS} attempts; last: {errors[-3:]}"
    )


def _build(rng: random.Random, seed: int, pool: dict[str, Any]) -> dict[str, Any]:
    as_of = date(2027, 1, 4) + timedelta(weeks=rng.randint(0, 51))  # a Monday
    days = [as_of + timedelta(days=d) for d in range(HORIZON)]

    # --- plants, lines, products -------------------------------------------
    plants = [f"PL{i + 1}" for i in range(N_PLANTS)]
    lines: list[dict[str, Any]] = []
    line_plant: dict[str, str] = {}
    for p_i, plant in enumerate(plants):
        for j in range(LINES_PER_PLANT):
            lid = f"L{p_i * LINES_PER_PLANT + j + 1:02d}"
            line_plant[lid] = plant
            lines.append(
                {
                    "line_id": lid,
                    "plant_id": plant,
                    "batch_hours": rng.choice([4, 6, 6, 8, 8, 12]),
                    "setup_minutes": rng.randint(3, 24) * 5,
                }
            )
    line_ids = [ln["line_id"] for ln in lines]
    max_per_day = {ln["line_id"]: 24 // ln["batch_hours"] for ln in lines}
    sizes = [3] * len(line_ids)
    while sum(sizes) < N_PRODUCTS:
        i = rng.randrange(len(sizes))
        if sizes[i] < 5:
            sizes[i] += 1
    prod_line: dict[str, str] = {}
    line_products: dict[str, list[str]] = {lid: [] for lid in line_ids}
    n = 1
    for lid, k in zip(line_ids, sizes, strict=True):
        for _ in range(k):
            pid = f"PRD{n:03d}"
            n += 1
            prod_line[pid] = lid
            line_products[lid].append(pid)
    product_ids = list(prod_line)
    prod_certs = {
        pid: sorted(rng.sample(CERTS, rng.choice([0, 1, 1, 2, 2, 3])), key=CERTS.index)
        for pid in product_ids
    }

    # --- events: kinds, tags, families, products ------------------------------
    events = plan_events(rng)
    for n_ev, e in enumerate(rng.sample(events, len(events))):
        e.event_id = f"EV{n_ev + 1:02d}"
    hosts = rng.sample(range(len(PAIRS)), 3)  # pairs that host two events
    pair_slots = list(range(len(PAIRS))) + hosts
    rng.shuffle(pair_slots)
    for e, pi in zip(events, pair_slots, strict=True):
        e.family = rng.choice(PAIRS[pi]["families"])[0]

    used: set[str] = set()
    same = [e for e in events if "same_line" in e.tags]
    x_line = rng.choice(line_ids)
    for e, pid in zip(same, rng.sample(line_products[x_line], 2), strict=True):
        e.products.append(pid)
        used.add(pid)
    event_lines: dict[str, int] = {x_line: 2}
    for e in rng.sample(events, len(events)):
        target = (
            rng.choice([2, 2, 3])
            if "multi_level" in e.tags
            else rng.choice([1, 1, 1, 2])
        )
        while len(e.products) < target:
            taken = {line_plant[prod_line[p]] for p in e.products}
            mine = {prod_line[p] for p in e.products}
            free = [
                p
                for p in product_ids
                if p not in used
                and (prod_line[p] in mine or line_plant[prod_line[p]] not in taken)
            ]
            if not free:
                break
            # prefer lines no other event uses yet
            free.sort(
                key=lambda p: (
                    event_lines.get(prod_line[p], 0) - (prod_line[p] in mine),
                    rng.random(),
                )
            )
            pid = free[0]
            e.products.append(pid)
            used.add(pid)
            if prod_line[pid] not in mine:
                event_lines[prod_line[pid]] = event_lines.get(prod_line[pid], 0) + 1
        if len(e.products) < target:
            raise Retry("not enough free products for an event")
    for e in events:
        if "multi_level" in e.tags:
            depths = rng.sample([1, 2, 3, 4], len(e.products))
        else:
            d = rng.choice([2, 3, 3, 4])
            depths = [d] * len(e.products)
        e.placements = list(zip(e.products, depths, strict=True))
        e.lines = sorted({prod_line[p] for p in e.products})
        if e.kind == "recert" or e.tie == "recert_shorter":
            for p in e.products:
                if not prod_certs[p]:
                    prod_certs[p] = sorted(
                        rng.sample(CERTS, rng.randint(1, 2)), key=CERTS.index
                    )
        e.required = {c for p in e.products for c in prod_certs[p]}

    # --- catalogue -------------------------------------------------------------
    parts: list[Part] = []

    def add(p: Part) -> Part:
        p.key = len(parts)
        parts.append(p)
        return p

    by_pair: dict[int, list[Event]] = {}
    for e in events:
        by_pair.setdefault(FAMILY_PAIR[e.family], []).append(e)
    for e in events:
        pr = pair_of(e.family)
        others = [x.orig for x in by_pair[FAMILY_PAIR[e.family]] if x.orig is not None]
        for _ in range(500):
            o = random_part(rng, 0, e.family)
            o.unit = pr["unit"]
            lo, hi = pr["rating"]
            o.rating = dec(rng, lo * 2, hi / 2, pr["places"])
            if all(far_apart(o, x) for x in others):
                break
        else:
            raise Retry("could not place two originals in one pair far apart")
        o.status, o.role, o.event, o.in_bom = "discontinued", "original", e.idx, True
        o.cost = money(dec(rng, 2.0, 300.0, 2))
        e.orig = add(o)
    for e in events:
        plant_event_parts(rng, e, by_pair, add)

    # BOM parts: 590 background parts, families balanced so each family can
    # keep >= 60 active parts.
    fams = (FAMILIES * 60)[: N_BOM_PARTS - len(events)]
    rng.shuffle(fams)
    bom_parts = [add(random_part(rng, 0, f)) for f in fams]
    for p in bom_parts:
        p.in_bom = True
    # Non-BOM background up to 1,500, with 5-10% of the catalogue discontinued.
    while len(parts) < N_CATALOGUE:
        counts = {f: 0 for f in FAMILIES}
        for p in parts:
            if p.status == "active":
                counts[p.family] += 1
        low = [f for f in FAMILIES if counts[f] < MIN_ACTIVE_PER_FAMILY + 15]
        p = add(random_part(rng, 0, rng.choice(low or FAMILIES)))
    n_disc = sum(p.status == "discontinued" for p in parts)
    target_disc = int(N_CATALOGUE * rng.uniform(0.06, 0.085))
    spare = [p for p in parts if p.role == "background" and not p.in_bom]
    for p in rng.sample(spare, max(0, target_disc - n_disc)):
        p.status = "discontinued"
    resolve_conflicts(rng, events, parts)

    # --- BOM (depth counts edges from the product) ------------------------------
    edges: dict[tuple[str, str | int], str] = {}
    l1: dict[str, list[str]] = {}
    l2: dict[str, list[str]] = {}
    l3: dict[str, list[str]] = {}
    asm_n = 0

    def new_asm() -> str:
        nonlocal asm_n
        asm_n += 1
        return f"ASM{asm_n:04d}"

    def qty_asm() -> str:
        return rng.choice(["1", "1", "1", "2", "2", "4"])

    def qty_part() -> str:
        return rng.choice(
            ["1", "1", "2", "2", "3", "4", "6", "8", "0.5", "1.5", "2.25", "0.25"]
        )

    leaf_slots: list[str] = []
    for pid in product_ids:
        l1[pid], l2[pid], l3[pid] = [], [], []
        deep = rng.random() < 0.5
        for _ in range(rng.randint(2, 3)):
            a = new_asm()
            edges[(pid, a)] = qty_asm()
            l1[pid].append(a)
            leaf_slots += [a] * rng.randint(0, 2)
            for _ in range(rng.randint(1, 2)):
                b = new_asm()
                edges[(a, b)] = qty_asm()
                l2[pid].append(b)
                leaf_slots += [b] * rng.randint(2, 4)
                if deep and rng.random() < 0.5:
                    c = new_asm()
                    edges[(b, c)] = qty_asm()
                    l3[pid].append(c)
                    leaf_slots += [c] * rng.randint(2, 3)
        leaf_slots += [pid] * rng.randint(0, 2)
    for _ in range(6):  # shared depth-2 assemblies
        sa = new_asm()
        leaf_slots += [sa] * rng.randint(2, 4)
        for pid in rng.sample(product_ids, rng.randint(2, 4)):
            edges[(rng.choice(l1[pid]), sa)] = "1"
    rng.shuffle(leaf_slots)
    queue = [p.key for p in bom_parts]
    rng.shuffle(queue)
    while len(leaf_slots) < len(queue):
        pid = rng.choice(product_ids)
        leaf_slots.append(rng.choice(l2[pid]))
    for i, parent in enumerate(leaf_slots):
        child = queue[i] if i < len(queue) else rng.choice(queue)
        if (parent, child) not in edges:
            edges[(parent, child)] = qty_part()
    for e in events:
        assert e.orig is not None
        for pid, depth_ in e.placements:
            if depth_ == 1:
                parent = pid
            elif depth_ == 2:
                parent = rng.choice(l1[pid])
            elif depth_ == 3:
                parent = rng.choice(l2[pid])
            else:
                if not l3[pid]:
                    c = new_asm()
                    edges[(rng.choice(l2[pid]), c)] = "1"
                    edges[(c, rng.choice(queue))] = qty_part()
                    l3[pid].append(c)
                parent = rng.choice(l3[pid])
            if (parent, e.orig.key) in edges:
                raise Retry("event part placed twice under one parent")
            edges[(parent, e.orig.key)] = qty_part()

    children: dict[str, list[tuple[str | int, Decimal]]] = {}
    for (parent, child), qty in edges.items():
        children.setdefault(parent, []).append((child, Decimal(qty)))
    use: dict[str, dict[int, Decimal]] = {}
    depths_of: dict[str, dict[int, set[int]]] = {}

    def explode(
        node: str,
        mult: Decimal,
        depth_: int,
        acc: dict[int, Decimal],
        dep: dict[int, set[int]],
    ) -> None:
        for child, qty in children.get(node, []):
            if isinstance(child, int):
                acc[child] = acc.get(child, Decimal(0)) + mult * qty
                dep.setdefault(child, set()).add(depth_ + 1)
            else:
                explode(child, mult * qty, depth_ + 1, acc, dep)

    for pid in product_ids:
        acc: dict[int, Decimal] = {}
        dep: dict[int, set[int]] = {}
        explode(pid, Decimal(1), 0, acc, dep)
        use[pid], depths_of[pid] = acc, dep
        deepest = max(max(s) for s in dep.values())
        if deepest not in (3, 4):
            raise Retry(f"product {pid} deepest part at depth {deepest}")

    # --- schedule ----------------------------------------------------------------
    batches: dict[str, list[dict[str, Any]]] = {lid: [] for lid in line_ids}
    for lid in line_ids:
        prods = line_products[lid]
        base = {p: rng.randint(40, 300) for p in prods}
        bn = 0
        for d in range(HORIZON):
            if days[d].weekday() < 5:
                k = rng.choices([1, 2, 3], weights=[45, 40, 15])[0]
            else:
                k = rng.choices([0, 1], weights=[60, 40])[0]
            for _ in range(min(k, max_per_day[lid])):
                bn += 1
                p = rng.choice(prods)
                qty = min(500, max(20, round(base[p] * rng.uniform(0.85, 1.15))))
                batches[lid].append(
                    {"day": d, "batch_no": bn, "product": p, "qty": qty}
                )

    # --- scenarios ---------------------------------------------------------------
    scen: list[dict[str, list[tuple[str, str]]]] = []
    for s in range(N_SCENARIOS):
        per_line: dict[str, list[tuple[str, str]]] = {}
        level = rng.uniform(0.85, 1.15)
        slope = rng.uniform(-0.12, 0.12)
        dbase = rng.uniform(0.0, 0.035)
        for lid in line_ids:
            off = rng.gauss(0, 0.03)
            vals: list[tuple[str, str]] = []
            for d in range(HORIZON):
                if s == 0:
                    vals.append(("1.000", "0.0000"))
                    continue
                m = level + off + slope * (d / (HORIZON - 1) - 0.5) + rng.gauss(0, 0.03)
                dr = dbase + rng.gauss(0, 0.008)
                if rng.random() < 0.01:
                    dr += rng.uniform(0.02, 0.05)
                m = min(1.4, max(0.7, m))
                dr = min(0.08, max(0.0, dr))
                vals.append((f"{m:.3f}", f"{dr:.4f}"))
            per_line[lid] = vals
        scen.append(per_line)
    scen_dec = [
        {lid: [(Decimal(a), Decimal(b)) for a, b in v] for lid, v in sc.items()}
        for sc in scen
    ]

    def demand(s: int, lid: str, d: int, qty: int, u: Decimal) -> int:
        m, dr = scen_dec[s][lid][d]
        return math.ceil(q6(Decimal(qty) * u * m * (1 + dr)))

    # --- notice dates: same_line pair in one week; any other two events
    # sharing an affected line in different weeks (tags exact, SCHEMA 6) --------
    pair_ids = {e.idx for e in same}
    clash = [
        (a, b)
        for a in events
        for b in events
        if a.idx < b.idx and set(a.lines) & set(b.lines) and {a.idx, b.idx} != pair_ids
    ]
    for _ in range(2000):
        w = rng.randint(0, 3)
        days_w = rng.sample(range(7), 2)
        for i, e in enumerate(same):
            e.notice = 7 * w + days_w[i]
        for e in events:
            if e.idx in pair_ids:
                continue
            if "late_substitute" in e.tags or e.kind == "recert":
                e.notice = rng.randint(0, 13)
            else:
                e.notice = rng.randint(0, 28)
        if all(a.notice // 7 != b.notice // 7 for a, b in clash):
            break
    else:
        raise Retry("no notice dates keep line-sharing events in different weeks")
    for e in events:
        e.last_delivery = min(HORIZON - 1, e.notice + rng.randint(0, 12))
        if "late_substitute" in e.tags:
            for s in rng.sample(range(1, N_SCENARIOS), rng.randint(10, 25)):
                e.delays[s] = rng.randint(3, 21)

    # --- ids and the answer to the hard-spec question -----------------------------
    order = list(range(len(parts)))
    rng.shuffle(order)
    for n_id, i in enumerate(order):
        parts[i].part_id = f"PRT{n_id + 1:05d}"
    for e in events:
        rank_event(e, parts)

    # --- stock -------------------------------------------------------------------
    items: dict[tuple[int, str], list[tuple[int, int, int, Decimal]]] = {}
    for e in events:
        assert e.orig is not None
        for lid in e.lines:
            items[(e.idx, lid)] = [
                (b["day"], b["batch_no"], b["qty"], use[b["product"]][e.orig.key])
                for b in batches[lid]
                if e.orig.key in use[b["product"]]
            ]
    dem = {
        key: [
            [demand(s, key[1], d, q, u) for d, _, q, u in its]
            for s in range(N_SCENARIOS)
        ]
        for key, its in items.items()
    }
    stock_ev: dict[tuple[int, str], dict[str, int]] = {}
    for e in events:
        for lid in e.lines:
            its = items[(e.idx, lid)]
            if not any(d >= e.notice for d, *_ in its):
                raise Retry("an event product is not scheduled after its notice date")
            rows_s = dem[(e.idx, lid)]

            def before(
                s: int, day: int, its: list[Any] = its, rows_s: list[list[int]] = rows_s
            ) -> int:
                return sum(
                    q for (d, *_), q in zip(its, rows_s[s], strict=True) if d < day
                )

            need = max(before(s, e.arrival(s)) for s in range(N_SCENARIOS))
            need_l = max(before(s, e.last_delivery) for s in range(N_SCENARIOS))
            totals = [sum(r) for r in rows_s]
            floor_ = max(need, need_l) + 1
            stock = max(floor_, math.ceil(max(need, need_l) * rng.uniform(1.01, 1.05)))
            if stock >= min(totals):
                stock = floor_
            if stock >= min(totals):
                raise Retry(f"event {e.idx}: stock cannot both last and run out")
            on_order = int(stock * rng.uniform(0.05, 0.3))
            usable = stock - on_order
            if usable < need_l:
                usable, on_order = need_l, stock - need_l
            hold = 0
            if "quality_hold" in e.tags:
                r = rng.uniform(0.12, 0.35)
                hold = max(1, round(usable * r / (1 - r)))
            daily = Decimal(totals[0]) / HORIZON
            ss = pick_safety(rng, daily)
            stock_ev[(e.idx, line_plant[lid])] = {
                "on_hand": usable + hold,
                "on_order": on_order,
                "quality_hold_qty": hold,
                "safety_stock": ss,
            }

    # Normal use (scenario 0, every batch, per-batch rounding) of every BOM part.
    normal: dict[tuple[int, str], int] = {}
    for lid in line_ids:
        for b in batches[lid]:
            for key, u in use[b["product"]].items():
                k2 = (key, line_plant[lid])
                normal[k2] = normal.get(k2, 0) + math.ceil(q6(Decimal(b["qty"]) * u))
    event_of_part = {e.orig.key: e for e in events if e.orig is not None}
    bom_keys = sorted({c for (_, c) in edges if isinstance(c, int)})
    stock_rows: list[dict[str, Any]] = []
    for key in bom_keys:
        for plant in plants:
            ev = event_of_part.get(key)
            daily = Decimal(normal.get((key, plant), 0)) / HORIZON
            if ev is not None and (ev.idx, plant) in stock_ev:
                row = stock_ev[(ev.idx, plant)]
            elif daily == 0:
                row = {
                    "on_hand": rng.randint(0, 40),
                    "on_order": 0,
                    "quality_hold_qty": 0,
                    "safety_stock": 0,
                }
            else:
                ss = pick_safety(rng, daily)
                row = {
                    "on_hand": ss + math.ceil(float(daily) * rng.uniform(95, 140)),
                    "on_order": 0,
                    "quality_hold_qty": 0,
                    "safety_stock": ss,
                }
            stock_rows.append({"part_id": parts[key].part_id, "plant_id": plant, **row})

    # --- spec_text --------------------------------------------------------------
    assign_freeform(rng, events, parts)
    for p in parts:
        p.spec_text = (
            freeform_text(rng, p, pool) if p.freeform else structured_text(rng, p)
        )

    ctx: dict[str, Any] = {
        "seed": seed,
        "as_of": as_of,
        "days": days,
        "plants": plants,
        "lines": lines,
        "line_plant": line_plant,
        "line_ids": line_ids,
        "line_products": line_products,
        "max_per_day": max_per_day,
        "prod_line": prod_line,
        "prod_certs": prod_certs,
        "events": events,
        "parts": parts,
        "edges": edges,
        "use": use,
        "depths_of": depths_of,
        "batches": batches,
        "scen": scen,
        "items": items,
        "dem": dem,
        "stock_ev": stock_ev,
        "stock_rows": stock_rows,
        "normal": normal,
        "pool": pool,
    }
    ctx["cutoffs"] = compute_cutoffs(ctx)
    run_checks(ctx)
    return tables(ctx)


def pick_safety(rng: random.Random, daily: Decimal) -> int:
    lo, hi = math.ceil(5 * daily), math.floor(20 * daily)
    if lo > hi:
        raise Retry("no whole safety stock within 5-20 days of use")
    return min(hi, max(lo, round(float(daily) * rng.uniform(6, 18))))


def far_apart(a: Part, b: Part) -> bool:
    """Two originals in one pair: every dimension >= 3 mm apart, ratings at
    least 2.2x apart, different materials (so neither event's planted parts
    come near the other's original)."""
    if a.material == b.material:
        return False
    if any(abs(a.dims[n] - b.dims[n]) < 3 for n in a.dims):
        return False
    ra, rb = a.base_rating, b.base_rating
    return max(ra, rb) >= Decimal("2.2") * min(ra, rb)


# -------------------------------------------------------------- planted parts


def variant(rng: random.Random, o: Part, required: set[str], *, recert: bool) -> Part:
    """A part that passes every hard spec against `o`, inside the margins."""
    half = o.tol / 2
    steps = int(half / HUNDREDTH)
    dims = {n: v + HUNDREDTH * rng.randint(-steps, steps) for n, v in o.dims.items()}
    rating = scaled(o.rating, 1.0, 1.3, rng, ROUND_CEILING, pair_of(o.family)["places"])
    extras = [c for c in CERTS if c not in required]
    certs = set(required) | set(rng.sample(extras, rng.randint(0, min(2, len(extras)))))
    if recert:
        certs.discard(rng.choice(sorted(required)))
    pr = pair_of(o.family)
    return Part(
        key=0,
        family=o.family,
        dims=dims,
        tol=Decimal(rng.choice(pr["tols"])),
        rating=rating,
        unit=o.unit,
        material=o.material,
        certs=sorted(certs, key=CERTS.index),
        supplier=f"SUP{rng.randint(1, N_SUPPLIERS):03d}",
        lead=rng.randint(5, 60),
    )


def apply_failure(
    rng: random.Random, o: Part, p: Part, spec: str, taken: set[str]
) -> None:
    """Make `p` fail exactly `spec` against `o`, keeping the margins."""
    if spec == "family":
        p.family = sibling(o.family)
    elif spec == "dimension":
        for n in rng.sample(sorted(p.dims), rng.choice([1, 1, 2])):
            delta = (o.tol * Decimal(str(round(rng.uniform(1.6, 8), 1)))).quantize(
                HUNDREDTH, rounding=ROUND_CEILING
            )
            delta = max(delta, o.tol * Decimal("1.5"))
            sign = 1 if rng.random() < 0.5 or o.dims[n] - delta < 2 else -1
            p.dims[n] = o.dims[n] + sign * delta
    elif spec == "rating":
        p.rating = scaled(
            o.rating, 0.6, 0.88, rng, ROUND_FLOOR, pair_of(o.family)["places"]
        )
        p.unit = o.unit
    elif spec == "material":
        options = [
            m
            for m in pair_of(o.family)["materials"]
            if m != o.material and m not in taken
        ]
        if not options:
            raise Retry("no material left for a material near-miss")
        p.material = rng.choice(options)
    p.planned_fail = spec


def to_other_unit(rng: random.Random, p: Part) -> bool:
    options = [u for u in KIND_UNITS[UNITS[p.unit][0]] if u != p.unit]
    rng.shuffle(options)
    for u in options:
        r = write_rating(p.rating, p.unit, u)
        if r is not None:
            p.rating, p.unit = r, u
            return True
    return False


def plant_event_parts(
    rng: random.Random, e: Event, by_pair: dict[int, list[Event]], add: Any
) -> None:
    o = e.orig
    assert o is not None
    other_mats = {
        x.orig.material
        for x in by_pair[FAMILY_PAIR[e.family]]
        if x.orig is not None and x is not e
    }
    sub_cost = money(o.cost * Decimal(str(round(rng.uniform(0.9, 1.4), 2))))
    if "late_substitute" in e.tags:
        e.sub_lead = rng.randint(5, 10)
    elif e.kind == "recert":
        e.sub_lead = rng.randint(5, 8)
    else:
        e.sub_lead = rng.randint(6, 15)
    if e.tie == "recert_shorter":
        e.sub_lead = max(e.sub_lead, 6)
    planted: list[Part] = []

    def put(p: Part, role: str) -> Part:
        p.role, p.event = role, e.idx
        planted.append(add(p))
        return p

    if e.kind in ("exact", "recert"):
        is_recert = e.kind == "recert"
        win = put(variant(rng, o, e.required, recert=is_recert), "substitute")
        win.cost, win.lead = sub_cost, e.sub_lead
        if e.tie == "recert_shorter":  # same cost, needs recert, shorter lead
            t = put(variant(rng, o, e.required, recert=True), "qualifier")
            t.cost, t.lead = sub_cost, rng.randint(5, e.sub_lead - 1)
        elif e.tie == "same_status":
            t = put(variant(rng, o, e.required, recert=is_recert), "qualifier")
            t.cost, t.lead = sub_cost, e.sub_lead + rng.randint(3, 20)
        if rng.random() < 0.6:  # a dearer qualifier (>= 2% more)
            q = put(
                variant(
                    rng,
                    o,
                    e.required,
                    recert=is_recert or (bool(e.required) and rng.random() < 0.4),
                ),
                "qualifier",
            )
            q.cost = money(sub_cost * Decimal(str(round(rng.uniform(1.05, 1.5), 2))))
            if q.cost < sub_cost * Decimal("1.02"):
                q.cost = money(sub_cost * Decimal("1.03") + HUNDREDTH)
        if e.alt_unit is not None:
            target = win if rng.random() < 0.5 else planted[-1]
            if e.alt_unit == "equal":
                target.rating = o.rating
            if not to_other_unit(rng, target):
                raise Retry("rating has no other unit that fits 3 decimals")
        e.lead = e.sub_lead + (RECERT_DAYS if is_recert else 0)
    else:
        e.lead = e.sub_lead  # notional: nothing qualifies
    specs = (
        rng.sample(["family", "dimension", "rating", "material"], 2)
        if rng.random() < 0.75
        else [rng.choice(["dimension", "rating", "material"])] * 2
    )
    for spec in specs:
        nm = put(variant(rng, o, e.required, recert=False), "near_miss")
        apply_failure(rng, o, nm, spec, other_mats)
        nm.cost = money(sub_cost * Decimal(str(round(rng.uniform(0.55, 0.95), 2))))
        if nm.cost >= sub_cost:
            nm.cost = money(sub_cost - HUNDREDTH)
        nm.lead = rng.randint(5, 40)
    if e.lookalike:
        lk = put(variant(rng, o, e.required, recert=False), "lookalike")
        lk.status = "discontinued"
        lk.cost = money(sub_cost * Decimal(str(round(rng.uniform(0.5, 0.9), 2))))
        lk.lead = rng.randint(5, 20)
    for p in planted:
        lo, hi = BASE_RANGE[UNITS[p.unit][0]]
        if not lo <= p.base_rating <= hi or any(
            not 1 <= v <= 400 for v in p.dims.values()
        ):
            raise Retry("planted part outside SCHEMA ranges")


def resolve_conflicts(
    rng: random.Random, events: list[Event], parts: list[Part]
) -> None:
    """Background parts must fail 2+ hard specs against every original and keep
    the SCHEMA 6 margins against originals of their pair; planted parts that
    break this for another event restart the build."""
    for _ in range(40):
        clean = True
        for e in events:
            o = e.orig
            assert o is not None
            for p in parts:
                if p.key == o.key:
                    continue
                same_pair = FAMILY_PAIR[p.family] == FAMILY_PAIR[o.family]
                if p.event == e.idx:
                    if p.status == "active":
                        expected = [p.planned_fail] if p.role == "near_miss" else []
                        if hard_spec_failures(o, p) != expected or not margin_ok(o, p):
                            raise Retry(
                                f"planted part of event {e.idx} misses its plan"
                            )
                    continue
                if not same_pair or p.role == "original":
                    continue  # another pair always fails family + dimension
                ok = margin_ok(o, p) and (
                    p.status != "active" or len(hard_spec_failures(o, p)) >= 2
                )
                if ok:
                    continue
                if p.event is not None:
                    raise Retry("planted parts of two events clash")
                clean = False
                push_away(rng, o, p)
        if clean:
            return
    raise Retry("background conflicts did not settle")


def push_away(rng: random.Random, o: Part, p: Part) -> None:
    for n, v in o.dims.items():
        diff = abs(p.dims[n] - v)
        if diff < o.tol * Decimal("1.5"):
            bump = max(Decimal(3), o.tol * 4)
            p.dims[n] = v + bump if v + bump <= 400 else v - bump
    if p.base_rating < o.base_rating and p.base_rating > o.base_rating * Decimal("0.9"):
        p.unit = o.unit
        p.rating = scaled(
            o.rating, 0.5, 0.8, rng, ROUND_FLOOR, pair_of(o.family)["places"]
        )
    if p.material == o.material:
        p.material = rng.choice(
            [m for m in pair_of(p.family)["materials"] if m != o.material]
        )


def rank_event(e: Event, parts: list[Part]) -> None:
    """The answer from the final catalogue: qualifying active parts ranked by
    unit_cost, lead time incl. recert_days, part_id; rejected = active parts
    failing exactly one hard spec. Then check it is what was planted."""
    o = e.orig
    assert o is not None
    qual: list[tuple[Decimal, int, str, Part, bool]] = []
    rejected = []
    for p in parts:
        if p.status != "active" or p.key == o.key:
            continue
        failed = hard_spec_failures(o, p)
        if not failed:
            rec = needs_recert(p, e.required)
            qual.append(
                (p.cost, p.lead + (RECERT_DAYS if rec else 0), p.part_id, p, rec)
            )
        elif len(failed) == 1:
            rejected.append((p.part_id, failed[0]))
    qual.sort(key=lambda t: (t[0], t[1], t[2]))
    e.qualifying = sorted(t[2] for t in qual)
    e.rejected = sorted(rejected)
    planned = sorted(
        (p.part_id, str(p.planned_fail))
        for p in parts
        if p.event == e.idx and p.role == "near_miss"
    )
    if e.rejected != planned:
        raise Retry(f"event {e.idx}: rejected {e.rejected} != planted {planned}")
    if e.kind == "none":
        if qual:
            raise Retry("no-substitute event has a qualifying part")
        return
    e.winner, e.winner_recert = qual[0][3], qual[0][4]
    if e.winner.role != "substitute" or e.winner_recert != (e.kind == "recert"):
        raise Retry(f"event {e.idx}: the planted substitute did not win as planned")
    if e.kind == "recert" and not all(t[4] for t in qual):
        raise Retry("recert event has a qualifier that needs no recert")
    for t in qual[1:]:
        if t[0] == qual[0][0]:
            if abs(t[1] - qual[0][1]) < 3:
                raise Retry("cost tie decided by fewer than 3 days")
        elif t[0] < qual[0][0] * Decimal("1.02"):
            raise Retry("a qualifier costs less than 2% more than the substitute")


# ------------------------------------------------------------------ spec_text

S_TEMPLATES = {
    "S1": "{Family}, {dims_x} mm, tolerance ±{tol} mm. Rating {rating} {unit}. Material: {material}. Certifications: {certs}.",
    "S2": "{Family} / {dims_named} / ±{tol} mm / {rating} {unit} / {material} / certs: {certs}",
    "S3": "{material} {family}; size {dims_x} mm (+/-{tol} mm); rated {rating} {unit}; certified: {certs}.",
    "S4": "Dimensions: {dims_named}. Tol. {tol} mm. Rated {rating} {unit}. Made of {material}. {certs_sentence}",
}


def structured_fields(p: Part) -> dict[str, str]:
    names = dim_names(p.family)
    certs = ", ".join(p.certs) if p.certs else "none"
    return {
        "Family": DISPLAY[p.family],
        "family": DISPLAY[p.family].lower(),
        "dims_x": " x ".join(f"{p.dims[n]:.2f}" for n in names),
        "dims_named": ", ".join(f"{n} {p.dims[n]:.2f} mm" for n in names),
        "tol": f"{p.tol:.2f}",
        "rating": fmt(p.rating),
        "unit": p.unit,
        "material": p.material,
        "certs": certs,
        "certs_sentence": f"Certified to {certs}." if p.certs else "No certifications.",
    }


def structured_text(rng: random.Random, p: Part) -> str:
    return S_TEMPLATES[rng.choice(sorted(S_TEMPLATES))].format(**structured_fields(p))


def _template_regex(template: str, family: str) -> re.Pattern[str]:
    n = len(dim_names(family))
    num2 = r"\d+\.\d{2}"
    units = "|".join(sorted(UNITS, key=len, reverse=True))
    mats = "|".join(re.escape(m) for m in pair_of(family)["materials"])
    certs = "|".join(re.escape(c) for c in CERTS)
    cert_list = rf"(?:{certs})(?:, (?:{certs}))*"
    groups = {
        "Family": re.escape(DISPLAY[family]),
        "family": re.escape(DISPLAY[family].lower()),
        "dims_x": rf"(?P<dims_x>{num2}(?: x {num2}){{{n - 1}}})",
        "dims_named": "(?P<dims_named>"
        + ", ".join(rf"{re.escape(nm)} {num2} mm" for nm in dim_names(family))
        + ")",
        "tol": rf"(?P<tol>{num2})",
        "rating": r"(?P<rating>\d+(?:\.\d{1,3})?)",
        "unit": rf"(?P<unit>{units})",
        "material": rf"(?P<material>{mats})",
        "certs": rf"(?P<certs>none|{cert_list})",
        "certs_sentence": rf"(?:Certified to (?P<cs>{cert_list})\.|No certifications\.)",
    }
    out = ""
    for literal, fname, _, _ in string.Formatter().parse(template):
        out += re.escape(literal)
        if fname:
            out += groups[fname]
    return re.compile(rf"^{out}$")


def parse_structured(text: str, family: str) -> dict[str, Any] | None:
    """The S1-S4 rule parser; None means the rules can't read the text."""
    for template in S_TEMPLATES.values():
        m = _template_regex(template, family).match(text)
        if not m:
            continue
        g = m.groupdict()
        if g.get("dims_x"):
            values = [Decimal(x) for x in g["dims_x"].split(" x ")]
        else:
            values = [
                Decimal(x) for x in re.findall(r"(\d+\.\d{2}) mm", g["dims_named"])
            ]
        cert_text = g.get("certs") or g.get("cs") or "none"
        return {
            "dims": dict(zip(dim_names(family), values, strict=True)),
            "tol": Decimal(g["tol"]),
            "rating": Decimal(g["rating"]),
            "unit": g["unit"],
            "material": g["material"],
            "certs": [] if cert_text == "none" else cert_text.split(", "),
        }
    return None


def _cap(s: str) -> str:
    return s[:1].upper() + s[1:]


def _join(items: list[str]) -> str:
    return items[0] if len(items) == 1 else ", ".join(items[:-1]) + " and " + items[-1]


def freeform_text(rng: random.Random, p: Part, pool: dict[str, Any]) -> str:
    """F1 always; at least one of F2-F6 on top (SCHEMA 5.3)."""
    # F2 only counts when the unit word differs from the symbol ("bar" doesn't).
    usable_devices = ["F3", "F4", "F5", "F6"] + (
        ["F2"] if UNIT_WORDS[p.unit] != p.unit else []
    )
    devices = {d for d in usable_devices if rng.random() < 0.5}
    if not devices:
        devices.add(rng.choice(usable_devices))
    p.devices = sorted(devices)
    phrases = []
    for n in dim_names(p.family):
        forms = pool["dimension_phrases"][n]
        choice = rng.choice(forms["syn"] if rng.random() < 0.5 else forms["name"])
        phrases.append(choice.format(v=f"{p.dims[n]:.2f}"))
    rng.shuffle(phrases)
    dims = _join(phrases)
    tol = rng.choice(
        pool["tolerance_prose" if "F5" in devices else "tolerance_plain"]
    ).format(t=f"{p.tol:.2f}")
    unit = UNIT_WORDS[p.unit] if "F2" in devices else p.unit
    rating = rng.choice(pool["rating_phrases"]).format(r=f"{fmt(p.rating)} {unit}")
    material = (
        rng.choice(MATERIAL_ALIASES[p.material]) if "F3" in devices else p.material
    )
    if p.certs:
        key = "certs_prose" if "F4" in devices else "certs_plain"
        certs = rng.choice(pool[key]).format(
            list=_join(p.certs) if "F4" in devices else ", ".join(p.certs)
        )
    else:
        certs = rng.choice(
            pool["certs_prose_none" if "F4" in devices else "certs_plain_none"]
        )
    extra = ""
    if "F6" in devices:
        extra = rng.choice(pool["distractors"]).format(
            n=rng.choice([5, 10, 20, 50, 100]),
            g=rng.randint(3, 900),
            c=rng.choice([80, 100, 120, 150]),
        )
    noun = DISPLAY[p.family] if p.family in ("dc_motor",) else DISPLAY[p.family].lower()
    return rng.choice(pool["layouts"]).format(
        noun=noun,
        Noun=_cap(noun),
        dims=dims,
        tol=tol,
        rating=rating,
        material=material,
        certs=certs,
        extra=extra,
    )


def assign_freeform(rng: random.Random, events: list[Event], parts: list[Part]) -> None:
    """10% (rounded up) to 25% of active parts per family; originals always
    structured; >= 3 of 9 substitutes and >= 4 of 20 near-misses (C1 default)."""
    winners = [e.winner for e in events if e.winner is not None]
    for p in rng.sample(winners, 3):
        p.freeform = True
    misses = [p for p in parts if p.role == "near_miss"]
    for p in rng.sample(misses, 4):
        p.freeform = True
    by_family: dict[str, list[Part]] = {}
    for p in parts:
        if p.status == "active":
            by_family.setdefault(p.family, []).append(p)
    for members in by_family.values():
        lo = math.ceil(0.10 * len(members))
        hi = math.floor(0.25 * len(members))
        target = min(hi, max(lo, round(len(members) * rng.uniform(0.13, 0.18))))
        have = [p for p in members if p.freeform]
        rest = [p for p in members if not p.freeform]
        for p in rng.sample(rest, max(0, target - len(have))):
            p.freeform = True


def freeform_states_truth(p: Part) -> bool:
    """SCHEMA 6: each truth value appears as written in 5.1."""
    t = p.spec_text
    if (
        not all(f"{v:.2f} mm" in t for v in p.dims.values())
        or f"{p.tol:.2f} mm" not in t
    ):
        return False
    if (
        f"{fmt(p.rating)} {p.unit}" not in t
        and f"{fmt(p.rating)} {UNIT_WORDS[p.unit]}" not in t
    ):
        return False
    if not any(m in t for m in [p.material, *MATERIAL_ALIASES[p.material]]):
        return False
    return all(c in t for c in p.certs)


# ------------------------------------------------------------------ simulator


def simulate(
    ctx: dict[str, Any],
    s: int,
    policy: str | dict[tuple[int, str], int | None],
    only: list[Event] | None = None,
) -> dict[str, Any]:
    """Day-by-day replay (statement "Simulation rules"). Tracks the
    discontinued parts of events with a substitute, all together. policy:
    "never", "fixed" (the baseline rule), or a switch batch per (event, line)."""
    events = (
        only if only is not None else [e for e in ctx["events"] if e.winner is not None]
    )
    lp = ctx["line_plant"]
    usable: dict[tuple[int, str], int] = {}
    for e in events:
        for lid in e.lines:
            st = ctx["stock_ev"][(e.idx, lp[lid])]
            usable[(e.idx, lp[lid])] = st["on_hand"] - st["quality_hold_qty"]
    switch: dict[tuple[int, str], int | None] = (
        dict(policy) if isinstance(policy, dict) else {}
    )
    by_line: dict[str, list[Event]] = {}
    for e in events:
        for lid in e.lines:
            by_line.setdefault(lid, []).append(e)
    todo = sorted(
        (b["day"], lid, b["batch_no"], b["product"], b["qty"])
        for lid in by_line
        for b in ctx["batches"][lid]
    )
    stopped = dict.fromkeys(by_line, 0)
    scen = ctx["scen"][s]
    use = ctx["use"]
    i = 0
    for d in range(HORIZON):
        for e in events:
            if d == e.last_delivery:
                # statement: stock is per plant, shared by its lines, so the
                # open order arrives once per plant (not once per affected line)
                for plant in sorted({lp[lid] for lid in e.lines}):
                    usable[(e.idx, plant)] += ctx["stock_ev"][(e.idx, plant)][
                        "on_order"
                    ]
        while i < len(todo) and todo[i][0] == d:
            _, lid, bn, prod, qty = todo[i]
            i += 1
            plant = lp[lid]
            if policy == "fixed":
                for e in by_line[lid]:
                    st = ctx["stock_ev"][(e.idx, plant)]
                    if (
                        switch.get((e.idx, lid)) is None
                        and d >= e.notice
                        and usable[(e.idx, plant)] <= st["safety_stock"]
                    ):
                        switch[(e.idx, lid)] = bn
            ok = True
            takes: list[tuple[tuple[int, str], int]] = []
            for e in by_line[lid]:
                assert e.orig is not None
                u = use[prod].get(e.orig.key)
                if u is None:
                    continue
                sw = None if policy == "never" else switch.get((e.idx, lid))
                if sw is not None and bn >= sw:
                    ok = ok and d >= e.arrival(s)
                else:
                    m, dr = scen[lid][d]
                    q = math.ceil(q6(Decimal(qty) * u * Decimal(m) * (1 + Decimal(dr))))
                    ok = ok and usable[(e.idx, plant)] >= q
                    takes.append(((e.idx, plant), q))
            if ok:
                for k2, q in takes:
                    usable[k2] -= q
            else:
                stopped[lid] += 1
    return {"stopped": stopped, "usable": usable, "switch": switch}


def on_order_counted_once_per_plant() -> bool:
    """Self-test of simulate() on a hand-made world (generated data never has two
    affected lines of one event at one plant, so run_checks cannot see it there):
    lines L1 and L2 at plant P1, 0 on hand, 30 on order arriving day 0, each line
    needs 20 on day 1. Once per plant: L1 runs (30 -> 10), L2 stops. Once per
    line would give 60 and both would run."""
    part = Part(1, "f", {}, Decimal(0), Decimal(1), "mm", "steel", [])
    ev = Event(0, "exact", set(), orig=part, last_delivery=0, lines=["L1", "L2"])
    ctx = {
        "line_plant": {"L1": "P1", "L2": "P1"},
        "stock_ev": {
            (0, "P1"): {
                "on_hand": 0,
                "on_order": 30,
                "quality_hold_qty": 0,
                "safety_stock": 0,
            }
        },
        "batches": {
            x: [{"day": 1, "batch_no": 1, "product": "PR", "qty": 20}]
            for x in ("L1", "L2")
        },
        "scen": {0: {x: {1: ("1.000", "0.0000")} for x in ("L1", "L2")}},
        "use": {"PR": {1: Decimal(1)}},
    }
    res = simulate(ctx, 0, "never", only=[ev])
    return res["stopped"] == {"L1": 0, "L2": 1} and res["usable"] == {(0, "P1"): 10}


def first_batch_on_or_after(ctx: dict[str, Any], lid: str, day: int) -> int:
    for b in ctx["batches"][lid]:
        if b["day"] >= day:
            return int(b["batch_no"])
    return int(ctx["batches"][lid][-1]["batch_no"]) + 1


def compute_cutoffs(ctx: dict[str, Any]) -> list[dict[str, Any]]:
    """best_switch_batch_no under scenario 0 (SCHEMA 7, C4 default): one event
    at a time, only its part tracked; batches from the first one dated on or
    after the expected arrival up to last batch_no + 1; zero stoppage on the
    line first, then least scrap at its plant, then earliest batch."""
    out = []
    for e in sorted(ctx["events"], key=lambda x: x.event_id):
        if e.winner is None:
            continue
        assert e.orig is not None
        for lid in e.lines:
            last = ctx["batches"][lid][-1]["batch_no"]
            first = first_batch_on_or_after(ctx, lid, e.expected_arrival)
            best: tuple[tuple[bool, Decimal, int], int] | None = None
            for k in range(first, last + 2):
                plan = {(e.idx, x): last + 1 for x in e.lines}
                plan[(e.idx, lid)] = k
                res = simulate(ctx, 0, plan, only=[e])
                plant = ctx["line_plant"][lid]
                scrap = (
                    res["usable"][(e.idx, plant)] * e.orig.cost
                    if k <= last
                    else Decimal(0)
                )
                rank = (res["stopped"][lid] > 0, scrap, k)
                if best is None or rank < best[0]:
                    best = (rank, k)
            assert best is not None
            out.append(
                {
                    "event_id": e.event_id,
                    "line_id": lid,
                    "best_switch_batch_no": best[1],
                }
            )
    return out


# --------------------------------------------------------------------- checks


def run_checks(ctx: dict[str, Any]) -> None:
    """Statement generator checks and SCHEMA 6 guarantees. Any failure retries
    the build; after MAX_ATTEMPTS `make data` fails."""
    events: list[Event] = ctx["events"]
    parts: list[Part] = ctx["parts"]
    lp = ctx["line_plant"]
    errors: list[str] = []

    def check(ok: bool, msg: str) -> None:
        if not ok:
            errors.append(msg)

    check(
        on_order_counted_once_per_plant(),
        "simulate: on_order must arrive once per plant, not once per affected line",
    )

    # sizes and planted counts
    leaves = {c for (_, c) in ctx["edges"] if isinstance(c, int)}
    check(len(leaves) >= N_BOM_PARTS, f"{len(leaves)} BOM leaves")
    check(len(parts) >= N_CATALOGUE, "catalogue size")
    check(
        len(ctx["plants"]) >= 3 and len(ctx["line_ids"]) >= 12,
        "fewer than 3 plants or 12 lines",
    )
    for plant in ctx["plants"]:
        check(
            sum(lp[x] == plant for x in ctx["line_ids"]) >= 3,
            f"{plant}: fewer than 3 lines",
        )
    check(len(ctx["prod_line"]) >= 40, "fewer than 40 products")
    # day 1 is a Monday, so `day // 7` is the Monday-to-Sunday week (same_line)
    check(ctx["as_of"].weekday() == 0, "as_of_date is not a Monday")
    # BOM depth (re-check of the build stage): deepest part 3-4, any part 1-4
    for pid, dep in ctx["depths_of"].items():
        all_depths = set().union(*dep.values())
        check(
            max(all_depths) in (3, 4) and all_depths <= {1, 2, 3, 4},
            f"{pid}: BOM depths {sorted(all_depths)}",
        )
    # scenarios: scenario 0 is normal conditions; value ranges (SCHEMA 4)
    for s, per_line in enumerate(ctx["scen"]):
        for lid in ctx["line_ids"]:
            vals = per_line[lid]
            check(len(vals) == HORIZON, f"s{s}/{lid}: scenario rows")
            for m, dr in vals:
                if s == 0:
                    check(
                        Decimal(m) == 1 and Decimal(dr) == 0,
                        f"s0/{lid}: not normal conditions",
                    )
                check(
                    Decimal("0.700") <= Decimal(m) <= Decimal("1.400")
                    and Decimal(0) <= Decimal(dr) <= Decimal("0.0800"),
                    f"s{s}/{lid}: multiplier or defect rate out of range",
                )
    check(len(ctx["scen"]) == N_SCENARIOS, "scenario count")
    check(
        sorted(e.kind for e in events)
        == sorted(["exact"] * 7 + ["recert"] * 2 + ["none"]),
        "event kinds",
    )
    for e in events:
        check(len(e.rejected) == 2, f"{e.event_id}: {len(e.rejected)} near-misses")
    active = [p for p in parts if p.status == "active"]
    for f in FAMILIES:
        check(
            sum(p.family == f for p in active) >= MIN_ACTIVE_PER_FAMILY,
            f"{f}: < 60 active",
        )
    share = sum(p.status == "discontinued" for p in parts) / len(parts)
    check(0.05 <= share <= 0.10, f"discontinued share {share:.3f}")
    bom_ids = {p.key for p in parts if p.key in leaves}
    for p in parts:
        if p.key in bom_ids:
            check(
                (p.status == "discontinued") == (p.role == "original"),
                f"BOM status {p.part_id}",
            )
        if p.role in ("substitute", "near_miss"):
            check(p.key not in leaves, f"planted part in BOM {p.part_id}")
        lo, hi = BASE_RANGE[UNITS[p.unit][0]]
        check(UNITS[p.unit][0] == kind_of(p.family), f"rating kind {p.part_id}")
        check(
            lo <= p.base_rating <= hi and places_of(p.rating) <= 3,
            f"rating range {p.part_id}",
        )
        check(
            all(
                Decimal(1) <= v <= Decimal(400) and places_of(v) <= 2
                for v in p.dims.values()
            ),
            f"dims range {p.part_id}",
        )
        check(
            5 <= p.lead <= 60 and Decimal("0.50") <= p.cost <= Decimal("500.00"),
            f"lead/cost {p.part_id}",
        )
        check(
            "|" not in p.spec_text and "\n" not in p.spec_text,
            f"spec_text chars {p.part_id}",
        )

    # spec_text: structured parses back to its truth; free-form is unreadable
    # by S1-S4 and states every truth value; free-form shares
    for p in parts:
        parsed = parse_structured(p.spec_text, p.family)
        if p.freeform:
            check(parsed is None, f"free-form parsed by S1-S4: {p.part_id}")
            check(freeform_states_truth(p), f"free-form lost a value: {p.part_id}")
            check(
                len(p.devices) >= 1 and " x " not in p.spec_text,
                f"free-form uses fewer than 2 devices: {p.part_id}",
            )
            if "F2" in p.devices:
                check(
                    UNIT_WORDS[p.unit] in p.spec_text,
                    f"F2 without a unit word: {p.part_id}",
                )
            check(p.role != "original", "an original is free-form")
        else:
            check(
                parsed is not None
                and parsed["dims"] == p.dims
                and parsed["tol"] == p.tol
                and parsed["rating"] == p.rating
                and parsed["unit"] == p.unit
                and parsed["material"] == p.material
                and parsed["certs"] == p.certs,
                f"structured text does not parse back: {p.part_id} {p.spec_text}",
            )
    for f in FAMILIES:
        members = [p for p in active if p.family == f]
        k = sum(p.freeform for p in members)
        check(
            math.ceil(0.1 * len(members)) <= k <= 0.25 * len(members),
            f"{f}: free-form {k}/{len(members)}",
        )
    check(
        sum(e.winner is not None and e.winner.freeform for e in events) >= 3,
        "free-form substitutes < 3",
    )
    check(
        sum(p.freeform for p in parts if p.role == "near_miss") >= 4,
        "free-form near-misses < 4",
    )

    # margins, alt units, ties, cheaper near-misses, look-alikes
    for e in events:
        o = e.orig
        assert o is not None
        for p in active:
            if FAMILY_PAIR[p.family] == FAMILY_PAIR[o.family] and p.key != o.key:
                check(margin_ok(o, p), f"{e.event_id}: margin broken by {p.part_id}")
        if e.winner is not None:
            for p in parts:
                if p.event == e.idx and p.role == "near_miss":
                    check(
                        p.cost < e.winner.cost, f"{e.event_id}: near-miss not cheaper"
                    )
    alt_events = [
        e
        for e in events
        if any(
            p.unit != e.orig.unit
            for p in parts
            if p.event == e.idx and p.status == "active" and p.role != "original"
        )
        and e.orig
    ]
    check(len(alt_events) >= 3, "fewer than 3 events with a rating in another unit")
    check(
        any(
            p.unit != e.orig.unit and q6(p.base_rating) == q6(e.orig.base_rating)
            for e in events
            if e.orig
            for p in parts
            if p.event == e.idx
            and p.status == "active"
            and p.role in ("substitute", "qualifier")
        ),
        "no exactly-equal rating in another unit",
    )
    ties = 0
    recert_shorter = False
    for e in events:
        if e.winner is None:
            continue
        for pid in e.qualifying:
            p = next(x for x in parts if x.part_id == pid)
            if p is e.winner or p.cost != e.winner.cost:
                continue
            ties += 1
            rec = needs_recert(p, e.required)
            if (
                rec
                and not e.winner_recert
                and p.lead < e.winner.lead
                and p.lead + RECERT_DAYS > e.winner.lead
            ):
                recert_shorter = True
    check(
        ties >= 2 and recert_shorter,
        f"cost ties {ties}, recert-shorter {recert_shorter}",
    )
    check(
        sum(
            any(p.event == e.idx and p.role == "lookalike" for p in parts)
            for e in events
            if e.winner
        )
        >= 3,
        "look-alikes < 3",
    )

    # dates, arrival, tags exactly when their condition holds
    affected = {e.idx: affected_lines(ctx, e) for e in events}
    for e in events:
        check(
            affected[e.idx] == e.lines,
            f"{e.event_id}: affected lines differ from planted",
        )
        pls = [lp[x] for x in e.lines]
        check(
            len(pls) == len(set(pls)), f"{e.event_id}: two affected lines in one plant"
        )
        check(
            0 <= e.notice <= 28
            and e.notice <= e.last_delivery <= e.notice + 21
            and e.last_delivery < HORIZON,
            f"{e.event_id}: dates",
        )
        if e.winner is not None:
            check(e.expected_arrival <= 70, f"{e.event_id}: arrival after day 70")
        assert e.orig is not None
        prods = [p for p in ctx["prod_line"] if e.orig.key in ctx["use"][p]]
        depth_set = set().union(*(ctx["depths_of"][p][e.orig.key] for p in prods))
        check(
            (len(prods) >= 2 and len(depth_set) >= 2) == ("multi_level" in e.tags),
            f"{e.event_id}: multi_level",
        )
        check(
            ("recert" in e.tags) == (e.winner is not None and e.winner_recert),
            f"{e.event_id}: recert tag",
        )
        late = sum(d > 0 for d in e.delays)
        check((late > 0) == ("late_substitute" in e.tags), f"{e.event_id}: late tag")
        if late:
            check(
                10 <= late <= 25
                and e.delays[0] == 0
                and all(3 <= d <= 21 for d in e.delays if d),
                f"{e.event_id}: delays",
            )
        rows = [ctx["stock_ev"][(e.idx, lp[x])] for x in e.lines]
        qh = all(
            r["on_hand"] > 0 and 0.10 <= r["quality_hold_qty"] / r["on_hand"] <= 0.40
            for r in rows
        )
        check(qh == ("quality_hold" in e.tags), f"{e.event_id}: quality_hold")
        check(
            all(r["quality_hold_qty"] == 0 for r in rows) or "quality_hold" in e.tags,
            f"{e.event_id}: hold untagged",
        )
    for e in events:
        partners = [
            x
            for x in events
            if x is not e
            and set(affected[e.idx]) & set(affected[x.idx])
            and x.notice // 7 == e.notice // 7
        ]
        cond = any(x.winner is not None for x in partners) and len(partners) >= 1
        check(cond == ("same_line" in e.tags), f"{e.event_id}: same_line")
    check(
        sum("recert" in e.tags for e in events) == 2
        and sum("same_line" in e.tags for e in events) == 2,
        "recert/same_line counts",
    )
    check(sum("multi_level" in e.tags for e in events) >= 3, "multi_level < 3")
    check(
        sum("late_substitute" in e.tags and e.winner is not None for e in events) >= 2,
        "late_substitute < 2",
    )
    check(sum("quality_hold" in e.tags for e in events) >= 2, "quality_hold < 2")

    # stock rules; safety stock 5-20 days of normal use (all rows)
    for r in ctx["stock_rows"]:
        check(
            0 <= r["quality_hold_qty"] <= r["on_hand"] and r["on_order"] >= 0,
            "stock quantities",
        )
    key_of = {p.part_id: p.key for p in parts}
    event_keys = {e.orig.key for e in events if e.orig}
    for r in ctx["stock_rows"]:
        k = key_of[r["part_id"]]
        if k not in event_keys:
            check(
                r["on_order"] == 0 and r["quality_hold_qty"] == 0,
                "on_order/hold on a non-event part",
            )
        daily = Decimal(ctx["normal"].get((k, r["plant_id"]), 0)) / HORIZON
        if daily == 0:
            check(r["safety_stock"] == 0, "safety stock where use is 0")
        else:
            check(
                5 * daily <= r["safety_stock"] <= 20 * daily,
                f"safety stock {r['part_id']}/{r['plant_id']}",
            )

    # statement checks: runs out in every scenario; hindsight zero stoppage in
    # >= 95% of pairs; fixed rule never before notice; cutoffs together
    for e in events:
        for lid in e.lines:
            st = ctx["stock_ev"][(e.idx, lp[lid])]
            supply = st["on_hand"] - st["quality_hold_qty"] + st["on_order"]
            for s in range(N_SCENARIOS):
                check(
                    supply < sum(ctx["dem"][(e.idx, lid)][s]),
                    f"{e.event_id}/{lid}/s{s}: old part does not run out",
                )
    pairs = ok_pairs = 0
    for s in range(N_SCENARIOS):
        plan = {
            (e.idx, x): first_batch_on_or_after(ctx, x, e.arrival(s))
            for e in events
            if e.winner
            for x in e.lines
        }
        res = simulate(ctx, s, plan)
        for n_stop in res["stopped"].values():
            pairs += 1
            ok_pairs += n_stop == 0
        fixed = simulate(ctx, s, "fixed")
        for (idx, lid), bn in fixed["switch"].items():
            if bn is not None:
                ev = next(x for x in events if x.idx == idx)
                day = next(b["day"] for b in ctx["batches"][lid] if b["batch_no"] == bn)
                check(
                    day >= ev.notice,
                    f"fixed rule switched before notice ({ev.event_id})",
                )
    check(ok_pairs >= 0.95 * pairs, f"hindsight zero stoppage {ok_pairs}/{pairs}")
    cut_plan = {}
    for c in ctx["cutoffs"]:
        ev = next(x for x in events if x.event_id == c["event_id"])
        cut_plan[(ev.idx, c["line_id"])] = c["best_switch_batch_no"]
    res0 = simulate(ctx, 0, cut_plan)
    check(
        all(v == 0 for v in res0["stopped"].values()),
        "cutoffs replayed together stop a batch in scenario 0",
    )

    # schedule and key rules
    for lid in ctx["line_ids"]:
        bs = ctx["batches"][lid]
        check(
            [b["batch_no"] for b in bs] == list(range(1, len(bs) + 1)),
            f"{lid}: batch_no gaps",
        )
        per_day: dict[int, int] = {}
        for b in bs:
            per_day[b["day"]] = per_day.get(b["day"], 0) + 1
            check(20 <= b["qty"] <= 500, "batch_qty range")
            check(0 <= b["day"] < HORIZON, f"{lid}: batch outside the 90 days")
            check(
                ctx["prod_line"][b["product"]] == lid,
                f"{lid}: batch of a product made on another line",
            )
        check(
            max(per_day.values(), default=0) <= ctx["max_per_day"][lid],
            f"{lid}: too many batches a day",
        )
        check(2 <= len(ctx["line_products"][lid]) <= 5, f"{lid}: products per line")
    for (_, _), q in ctx["edges"].items():
        check(
            Decimal("0.25") <= Decimal(q) <= 8 and places_of(Decimal(q)) <= 2,
            "qty_per range",
        )
    ids = [p.part_id for p in parts]
    check(len(ids) == len(set(ids)), "part_id not unique")
    if errors:
        raise Retry("; ".join(errors[:6]))


def affected_lines(ctx: dict[str, Any], e: Event) -> list[str]:
    assert e.orig is not None
    out = set()
    for lid in ctx["line_ids"]:
        for b in ctx["batches"][lid]:
            if b["day"] >= e.notice and e.orig.key in ctx["use"][b["product"]]:
                out.add(lid)
                break
    return sorted(out)


# --------------------------------------------------------------------- output


def tables(ctx: dict[str, Any]) -> dict[str, Any]:
    events: list[Event] = sorted(ctx["events"], key=lambda e: e.event_id)
    parts: list[Part] = ctx["parts"]
    days: list[date] = ctx["days"]
    key_to_id = {p.key: p.part_id for p in parts}

    def node(n: str | int) -> str:
        return key_to_id[n] if isinstance(n, int) else n

    out: dict[str, Any] = {
        "plants": [{"plant_id": p} for p in ctx["plants"]],
        "lines": ctx["lines"],
        "products": [
            {
                "product_id": pid,
                "line_id": lid,
                "required_certifications": "|".join(ctx["prod_certs"][pid]),
            }
            for pid, lid in ctx["prod_line"].items()
        ],
        "bom": sorted(
            (
                {"parent_id": node(a), "child_id": node(b), "qty_per": q}
                for (a, b), q in ctx["edges"].items()
            ),
            key=lambda r: (r["parent_id"], r["child_id"]),
        ),
        "parts_catalogue": [
            {
                "part_id": p.part_id,
                "part_family": p.family,
                "supplier_id": p.supplier,
                "lead_time_days": p.lead,
                "unit_cost": f"{p.cost:.2f}",
                "status": p.status,
                "spec_text": p.spec_text,
            }
            for p in sorted(parts, key=lambda p: p.part_id)
        ],
        "stock": sorted(ctx["stock_rows"], key=lambda r: (r["part_id"], r["plant_id"])),
        "schedule": sorted(
            (
                {
                    "date": days[b["day"]].isoformat(),
                    "line_id": lid,
                    "product_id": b["product"],
                    "batch_no": b["batch_no"],
                    "batch_qty": b["qty"],
                }
                for lid in ctx["line_ids"]
                for b in ctx["batches"][lid]
            ),
            key=lambda r: (r["date"], r["line_id"], r["batch_no"]),
        ),
        "discontinuations": [
            {
                "event_id": e.event_id,
                "part_id": e.orig.part_id if e.orig else "",
                "notice_date": days[e.notice].isoformat(),
                "last_delivery_date": days[e.last_delivery].isoformat(),
            }
            for e in events
        ],
        "scenarios": [
            {
                "scenario_id": s,
                "date": days[d].isoformat(),
                "line_id": lid,
                "use_multiplier": m,
                "defect_rate": dr,
            }
            for s in range(N_SCENARIOS)
            for d in range(HORIZON)
            for lid in ctx["line_ids"]
            for m, dr in [ctx["scen"][s][lid][d]]
        ],
        "scenario_delays": [
            {
                "scenario_id": s,
                "event_id": e.event_id,
                "supplier_delay_days": e.delays[s],
            }
            for s in range(N_SCENARIOS)
            for e in events
        ],
    }
    out["answer_key"] = {
        "statement": STATEMENT,
        "seed": ctx["seed"],
        "records": {
            "events": [
                {
                    "event_id": e.event_id,
                    "correct_substitute": e.winner.part_id if e.winner else None,
                    "needs_recert": e.winner_recert if e.winner else False,
                    "rejected": [
                        {"part_id": pid, "failed_spec": f} for pid, f in e.rejected
                    ],
                    "tags": sorted(e.tags),
                    "qualifying": e.qualifying,
                }
                for e in events
            ],
            "cutoffs": ctx["cutoffs"],
        },
    }
    out["meta"] = {
        "statement": STATEMENT,
        "seed": ctx["seed"],
        "as_of_date": ctx["as_of"].isoformat(),
        "params": {"recert_days": RECERT_DAYS},
    }
    return out


CSV_TABLES = [
    "plants",
    "lines",
    "products",
    "bom",
    "parts_catalogue",
    "stock",
    "schedule",
    "discontinuations",
    "scenarios",
    "scenario_delays",
]


def write_csv(path: Path, rows: list[dict[str, Any]]) -> None:
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def generate(seed: int, out: Path) -> dict[str, int]:
    """Write the data dir. Returns row counts per table."""
    data = build(seed)
    (out / "_key").mkdir(parents=True, exist_ok=True)
    for table in CSV_TABLES:
        write_csv(out / f"{table}.csv", data[table])
    (out / "meta.json").write_text(json.dumps(data["meta"], indent=1), encoding="utf-8")
    (out / "_key" / "answer_key.json").write_text(
        json.dumps(data["answer_key"], indent=1), encoding="utf-8"
    )
    return {t: len(data[t]) for t in CSV_TABLES}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--out", type=Path, default=Path(__file__).parent / "out")
    args = parser.parse_args()
    t0 = time.perf_counter()
    counts = generate(args.seed, args.out)
    print(f"seed {args.seed}: " + ", ".join(f"{n} {t}" for t, n in counts.items()))
    print(
        f"wrote {args.out} in {time.perf_counter() - t0:.1f}s (all generator checks passed)"
    )


if __name__ == "__main__":
    main()
