"""Independent checker for Statement-4 generated data.

Purpose: verify a data folder made by `make data` against docs/statement_4.pdf
and data/SCHEMA.md, without trusting data/generate.py. It reads ONLY the
binding CSVs, meta.json and _key/answer_key.json, and re-derives everything
with its own code:

- its own spec_text parser (structured S1-S4 and free-form, SCHEMA section 5),
- its own hard-spec rule and ranking (statement "Hard-spec rule"),
- its own day-by-day simulator (statement "Simulation rules"), fixed rule,
  hindsight plan and scenario-0 cutoff search.

It never imports data/generate.py, so a bug there cannot hide here. It is also
the reference implementation for blocks 2 (parse spec text), 6 (hard specs),
8 and 9 (switch planning / simulator): see docs/DESIGN.md section 3.

Run (after `make data SEED=42 OUT=/tmp/s42`):

    uv run python research/tools/check_gen.py /tmp/s42
    uv run python research/tools/check_gen.py /tmp/s42 --other /tmp/s7

Prints one PASS/FAIL line per check (plus info lines) and exits 1 if any check
fails. `--other DIR` also reports how many spec_texts two seeds share.
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import re
import sys
from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import date
from decimal import ROUND_HALF_EVEN, ROUND_HALF_UP, Decimal
from pathlib import Path
from typing import Any

HORIZON = 90
N_SCENARIOS = 50
Q6 = Decimal("0.000001")

# ------------------------------------------------------------ SCHEMA vocabulary
BINDING_COLUMNS = {
    "plants": ["plant_id"],
    "lines": ["line_id", "plant_id", "batch_hours", "setup_minutes"],
    "products": ["product_id", "line_id", "required_certifications"],
    "bom": ["parent_id", "child_id", "qty_per"],
    "parts_catalogue": [
        "part_id",
        "part_family",
        "supplier_id",
        "lead_time_days",
        "unit_cost",
        "status",
        "spec_text",
    ],
    "stock": [
        "part_id",
        "plant_id",
        "on_hand",
        "on_order",
        "quality_hold_qty",
        "safety_stock",
    ],
    "schedule": ["date", "line_id", "product_id", "batch_no", "batch_qty"],
    "discontinuations": ["event_id", "part_id", "notice_date", "last_delivery_date"],
    "scenarios": ["scenario_id", "date", "line_id", "use_multiplier", "defect_rate"],
    "scenario_delays": ["scenario_id", "event_id", "supplier_delay_days"],
}
UNITS: dict[str, tuple[str, Decimal]] = {  # symbol -> (kind, factor to base unit)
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
    "newtons": "N",
    "kilonewtons": "kN",
    "milliamps": "mA",
    "amps": "A",
    "kilopascals": "kPa",
    "megapascals": "MPa",
    "newton centimetres": "Ncm",
    "newton metres": "Nm",
    "volts": "V",
    "kilovolts": "kV",
    "watts": "W",
    "kilowatts": "kW",
}
# (sibling families, dimensions in order, materials, allowed tolerances)
PAIRS: list[tuple[tuple[str, str], list[str], list[str], list[str]]] = [
    (
        ("ball_bearing", "roller_bearing"),
        ["bore", "outer diameter", "width"],
        ["chrome steel", "stainless steel 304", "stainless steel 316"],
        ["0.01", "0.02", "0.05"],
    ),
    (
        ("hex_bolt", "dowel_pin"),
        ["diameter", "length"],
        ["carbon steel", "stainless steel 304", "stainless steel 316", "brass"],
        ["0.05", "0.10", "0.20"],
    ),
    (
        ("relay", "contactor"),
        ["length", "width", "height"],
        ["PA66", "PBT", "polycarbonate"],
        ["0.10", "0.20", "0.50"],
    ),
    (
        ("o_ring", "quad_ring"),
        ["inner diameter", "cross section"],
        ["NBR", "FKM", "EPDM", "silicone"],
        ["0.10", "0.20", "0.50"],
    ),
    (
        ("spur_gear", "helical_gear"),
        ["pitch diameter", "face width", "bore"],
        ["alloy steel", "brass", "POM"],
        ["0.01", "0.02", "0.05"],
    ),
    (
        ("capacitor", "snubber_capacitor"),
        ["diameter", "height"],
        ["polypropylene", "polyester", "ceramic"],
        ["0.05", "0.10", "0.20"],
    ),
    (
        ("dc_motor", "gear_motor"),
        ["frame diameter", "length", "shaft diameter"],
        ["aluminium", "cast iron", "rolled steel"],
        ["0.10", "0.20", "0.50"],
    ),
]
FAMILY: dict[str, tuple[list[str], list[str], list[str]]] = {
    f: (dims, mats, tols) for fams, dims, mats, tols in PAIRS for f in fams
}
DISPLAY = {"o_ring": "O-ring", "quad_ring": "Quad ring", "dc_motor": "DC motor"}
DIM_SYNONYMS = {
    "bore": ["inner bore"],
    "outer diameter": ["OD", "outside diameter"],
    "inner diameter": ["ID", "inside diameter"],
    "cross section": ["cord", "section"],
    "width": ["wide"],
    "length": ["long"],
    "height": ["high", "tall"],
    "diameter": ["dia."],
    "pitch diameter": ["pitch circle"],
    "face width": ["face"],
    "frame diameter": ["frame"],
    "shaft diameter": ["shaft"],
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
CERTS = ["ISO 9001", "IATF 16949", "RoHS", "REACH", "CE", "ATEX"]
TAGS = ["multi_level", "recert", "late_substitute", "quality_hold", "same_line"]
NUM = r"\d+(?:\.\d+)?"
UNIT_RX = "|".join(sorted(UNITS, key=len, reverse=True))
TOL_PREFIX = r"(?:±|\+/-|plus or minus |Tol\. |held to )"

Row = dict[str, str]
Batch = tuple[int, int, str, int]  # (day index, batch_no, product_id, batch_qty)
Qual = tuple[Decimal, int, str, bool]  # (unit_cost, lead incl. recert, id, recert)
Plan = dict[tuple[str, str], int | None]  # (event_id, line_id) -> switch batch


# ------------------------------------------------------------ spec_text parser
@dataclass
class Spec:
    style: str  # S1..S4 or free_form
    dims: dict[str, Decimal]
    tol: Decimal
    rating: Decimal
    unit: str
    material: str  # canonical
    certs: set[str]


def display_name(family: str) -> str:
    return DISPLAY.get(family, family.replace("_", " ").capitalize())


def _certs(text: str | None) -> set[str]:
    text = (text or "none").strip()
    return set() if text == "none" else {c.strip() for c in text.split(",")}


def _named_dims(text: str, dims: list[str]) -> dict[str, Decimal] | None:
    out: dict[str, Decimal] = {}
    for piece in text.split(", "):
        m = re.fullmatch(rf"(.+) ({NUM}) mm", piece)
        if m is None:
            return None
        out[m.group(1)] = Decimal(m.group(2))
    return out if list(out) == dims else None


def parse_structured(text: str, family: str) -> Spec | None:
    """Read a text written with one of the SCHEMA 5.2 templates S1-S4."""
    dims, mats, _ = FAMILY[family]
    fam = re.escape(display_name(family))
    fam_lower = re.escape(display_name(family).lower())
    templates = {
        "S1": rf"{fam}, (?P<x>{NUM}(?: x {NUM})*) mm, tolerance ±(?P<tol>{NUM}) mm\. "
        rf"Rating (?P<r>{NUM}) (?P<u>{UNIT_RX})\. Material: (?P<m>.+?)\. "
        rf"Certifications: (?P<c>.+)\.",
        "S2": rf"{fam} / (?P<n>.+?) / ±(?P<tol>{NUM}) mm / (?P<r>{NUM}) (?P<u>{UNIT_RX}) / "
        rf"(?P<m>.+?) / certs: (?P<c>.+)",
        "S3": rf"(?P<m>.+?) {fam_lower}; size (?P<x>{NUM}(?: x {NUM})*) mm "
        rf"\(\+/-(?P<tol>{NUM}) mm\); rated (?P<r>{NUM}) (?P<u>{UNIT_RX}); "
        rf"certified: (?P<c>.+)\.",
        "S4": rf"Dimensions: (?P<n>.+?)\. Tol\. (?P<tol>{NUM}) mm\. Rated (?P<r>{NUM}) "
        rf"(?P<u>{UNIT_RX})\. Made of (?P<m>.+?)\. "
        rf"(?:Certified to (?P<c>.+)\.|No certifications\.)",
    }
    for style, rx in templates.items():
        m = re.fullmatch(rx, text)
        if m is None or m.group("m") not in mats:
            continue
        g = m.groupdict()
        if g.get("x"):
            values = [Decimal(v) for v in g["x"].split(" x ")]
            if len(values) != len(dims):
                continue
            found: dict[str, Decimal] | None = dict(zip(dims, values, strict=True))
        else:
            found = _named_dims(g["n"], dims)
        if found is None:
            continue
        return Spec(
            style,
            found,
            Decimal(g["tol"]),
            Decimal(g["r"]),
            g["u"],
            g["m"],
            _certs(g.get("c")),
        )
    return None


def parse_free_form(text: str, family: str) -> tuple[Spec | None, list[str]]:
    """Read a free-form text (SCHEMA 5.3 devices F1-F6) from the closed
    vocabulary: dimension names/synonyms next to an `x mm` value, a tolerance
    phrase, exactly one rating with a unit symbol or word, one material name or
    alias of the family, and certification names. Returns (spec, problems)."""
    dims, mats, _ = FAMILY[family]
    problems: list[str] = []
    tols = re.findall(rf"{TOL_PREFIX}({NUM}) mm", text)
    if len(set(tols)) != 1:
        problems.append(f"tolerance {tols}")
    names = sorted(
        ((s, d) for d in dims for s in [d, *DIM_SYNONYMS.get(d, [])]),
        key=lambda x: -len(x[0]),
    )
    alt = "|".join(re.escape(s) for s, _ in names)
    canonical = dict(names)
    found: dict[str, Decimal] = {}
    for m in re.finditer(rf"({NUM}) mm", text):
        value = m.group(1)
        if re.search(rf"{TOL_PREFIX}$", text[: m.start()]):
            continue  # the tolerance itself
        after = re.match(rf" mm (?:an? )?({alt})(?!\w)", text[m.end(1) :])
        before = re.search(rf"(?<!\w)({alt}) (?:of )?$", text[: m.start()])
        hits = [x.group(1) for x in (after, before) if x]
        if len(hits) != 1:
            problems.append(f"dimension {value}: {hits}")
            continue
        name = canonical[hits[0]]
        if name in found:
            problems.append(f"dimension {name} twice")
        found[name] = Decimal(value)
    if set(found) != set(dims):
        problems.append(f"dimensions {sorted(found)}")
    words = "|".join(sorted([*UNIT_WORDS, *UNITS], key=len, reverse=True))
    ratings = re.findall(rf"(?<![\w.])({NUM}) ({words})(?!\w)", text)
    if len(ratings) != 1:
        problems.append(f"rating {ratings}")
    materials = {
        c
        for c in mats
        for s in [c, *MATERIAL_ALIASES.get(c, [])]
        if re.search(rf"(?<![\w-]){re.escape(s)}(?!\w)", text)
    }
    if len(materials) != 1:
        problems.append(f"material {sorted(materials)}")
    if problems:
        return None, problems
    certs = {c for c in CERTS if re.search(rf"(?<!\w){re.escape(c)}(?!\w)", text)}
    value, unit = ratings[0]
    spec = Spec(
        "free_form",
        found,
        Decimal(tols[0]),
        Decimal(value),
        UNIT_WORDS.get(unit, unit),
        materials.pop(),
        certs,
    )
    return spec, []


# ------------------------------------------------------------ hard-spec rule
def hard_spec_failures(o: Spec, o_family: str, c: Spec, c_family: str) -> list[str]:
    """Statement hard-spec rule, read as SCHEMA 5.5 says. Failures in the order
    family, dimension, rating, material."""
    out = []
    if o_family != c_family:
        out.append("family")
    if any(n not in c.dims or abs(c.dims[n] - v) > o.tol for n, v in o.dims.items()):
        out.append("dimension")
    kind_o, factor_o = UNITS[o.unit]
    kind_c, factor_c = UNITS[c.unit]
    converted = (c.rating * factor_c / factor_o).quantize(Q6, ROUND_HALF_EVEN)
    if kind_o != kind_c or converted < o.rating.quantize(Q6, ROUND_HALF_EVEN):
        out.append("rating")
    if o.material != c.material:
        out.append("material")
    return out


@dataclass
class Answer:
    orig: str
    required: set[str]
    qualifying: list[Qual]  # ranked: cost, lead incl. recert, part_id
    rejected: set[tuple[str, str]]
    multi_fail: int

    @property
    def substitute(self) -> str | None:
        return self.qualifying[0][2] if self.qualifying else None

    @property
    def needs_recert(self) -> bool:
        return self.qualifying[0][3] if self.qualifying else False


def batch_need(
    qty: int, use: Decimal, mult: Decimal, defect: Decimal, mode: str
) -> int:
    """Statement: qty x use x multiplier x (1 + defect), 6 decimals, then up."""
    return math.ceil((Decimal(qty) * use * mult * (1 + defect)).quantize(Q6, mode))


# ------------------------------------------------------------ the checker
class Checker:
    def __init__(self, data_dir: Path) -> None:
        self.dir = data_dir
        self.lines_out: list[str] = []
        self.failed = 0

    # -- output
    def result(self, item: str, ok: bool, evidence: object = "") -> None:
        self.failed += not ok
        self.lines_out.append(f"[{'PASS' if ok else 'FAIL'}] {item}: {evidence}")

    def info(self, text: str) -> None:
        self.lines_out.append(f"       {text}")

    # -- loading
    def read(self, name: str) -> tuple[list[str], list[Row]]:
        with (self.dir / f"{name}.csv").open(newline="", encoding="utf-8") as f:
            reader = csv.reader(f)
            header = next(reader)
            return header, [dict(zip(header, row, strict=True)) for row in reader]

    def day(self, iso: str) -> int:
        return (date.fromisoformat(iso) - self.as_of).days

    def run(self) -> None:
        self.check_files()
        self.check_sizes()
        self.check_specs()
        self.check_answers()
        self.check_mix_and_tags()
        self.check_stock_and_scenarios()
        self.check_simulation()
        self.check_answer_key()

    def check_files(self) -> None:
        self.t: dict[str, list[Row]] = {}
        bad = []
        for name, columns in BINDING_COLUMNS.items():
            header, rows = self.read(name)
            self.t[name] = rows
            if header != columns:
                bad.append(f"{name}: {header}")
        self.result(
            "10 binding files, exact columns and order", not bad, bad or "all match"
        )
        meta = json.loads((self.dir / "meta.json").read_text(encoding="utf-8"))
        self.result(
            "meta.json",
            meta.get("statement") == 4
            and meta.get("params") == {"recert_days": 30}
            and set(meta) == {"statement", "seed", "as_of_date", "params"},
            meta,
        )
        self.as_of = date.fromisoformat(meta["as_of_date"])
        self.recert_days = int(meta["params"]["recert_days"])
        self.result(
            "as_of_date is a Monday", self.as_of.weekday() == 0, meta["as_of_date"]
        )
        self.key: dict[str, Any] = json.loads(
            (self.dir / "_key" / "answer_key.json").read_text(encoding="utf-8")
        )

    def check_sizes(self) -> None:
        t = self.t
        self.plants = [r["plant_id"] for r in t["plants"]]
        self.lines = {r["line_id"]: r for r in t["lines"]}
        self.plant_of = {lid: r["plant_id"] for lid, r in self.lines.items()}
        self.products = {r["product_id"]: r for r in t["products"]}
        self.cat = {r["part_id"]: r for r in t["parts_catalogue"]}
        children: dict[str, list[tuple[str, Decimal]]] = defaultdict(list)
        parents = {r["parent_id"] for r in t["bom"]}
        for r in t["bom"]:
            children[r["parent_id"]].append((r["child_id"], Decimal(r["qty_per"])))
        self.leaves = {r["child_id"] for r in t["bom"] if r["child_id"] not in parents}
        per_plant = Counter(self.plant_of.values())
        self.result(
            "sizes: >= 3 plants, >= 12 lines (>= 3 per plant), >= 40 products",
            len(self.plants) >= 3
            and len(self.lines) >= 12
            and all(per_plant[p] >= 3 for p in self.plants)
            and len(self.products) >= 40,
            f"{len(self.plants)} plants, {len(self.lines)} lines, "
            f"{len(self.products)} products",
        )
        self.result(
            "leaf parts >= 600, all PRT ids in the catalogue; no assembly in it",
            len(self.leaves) >= 600
            and all(x.startswith("PRT") and x in self.cat for x in self.leaves)
            and not any(x in self.cat for x in parents),
            f"{len(self.leaves)} leaf parts",
        )
        self.result("catalogue >= 1500 rows", len(self.cat) >= 1500, len(self.cat))

        # use per product unit (sum over every BOM path) and placements
        self.use: dict[str, dict[str, Decimal]] = defaultdict(
            lambda: defaultdict(Decimal)
        )
        self.placements: dict[str, set[tuple[str, int]]] = defaultdict(set)
        deepest: dict[str, int] = {}

        def walk(product: str, node: str, mult: Decimal, depth: int) -> None:
            for child, qty in children.get(node, []):
                if child in parents:
                    walk(product, child, mult * qty, depth + 1)
                else:
                    self.use[product][child] += mult * qty
                    self.placements[child].add((product, depth + 1))
                    deepest[product] = max(deepest.get(product, 0), depth + 1)

        for p in self.products:
            walk(p, p, Decimal(1), 0)
        depths = Counter(d for s in self.placements.values() for _, d in s)
        self.result(
            "BOM depth: deepest part per product 3-4; any part 1-4",
            all(deepest.get(p) in (3, 4) for p in self.products)
            and set(depths) <= {1, 2, 3, 4},
            f"deepest per product {dict(Counter(deepest.values()))}; "
            f"part depths {dict(sorted(depths.items()))}",
        )

        self.sched: dict[str, list[Batch]] = defaultdict(list)
        for r in t["schedule"]:
            self.sched[r["line_id"]].append(
                (
                    self.day(r["date"]),
                    int(r["batch_no"]),
                    r["product_id"],
                    int(r["batch_qty"]),
                )
            )
        for bs in self.sched.values():
            bs.sort(key=lambda b: b[1])
        days = sorted({self.day(r["date"]) for r in t["schedule"]})
        gapless = all(
            [b[1] for b in bs] == list(range(1, len(bs) + 1))
            and [b[0] for b in bs] == sorted(b[0] for b in bs)
            for bs in self.sched.values()
        )
        own_line = all(
            self.products[r["product_id"]]["line_id"] == r["line_id"]
            for r in t["schedule"]
        )
        per_day = Counter((r["line_id"], r["date"]) for r in t["schedule"])
        cap = all(
            n <= 24 // int(self.lines[lid]["batch_hours"])
            for (lid, _), n in per_day.items()
        )
        self.result(
            "schedule: inside the 90 days, batch_no 1..n gapless in date order, "
            "product on its line, daily cap",
            days[0] >= 0 and days[-1] < HORIZON and gapless and own_line and cap,
            f"days {days[0]}..{days[-1]} ({len(days)} with batches), "
            f"{len(t['schedule'])} batches",
        )

        self.events = {r["event_id"]: r for r in t["discontinuations"]}
        self.result(
            "10 events, one per part, notice/last delivery within SCHEMA windows",
            len(self.events) == 10
            and len({e["part_id"] for e in self.events.values()}) == 10
            and all(
                0 <= self.day(e["notice_date"]) <= 28
                and 0
                <= self.day(e["last_delivery_date"]) - self.day(e["notice_date"])
                <= 21
                for e in self.events.values()
            ),
            sorted(self.events),
        )
        self.scen: dict[int, dict[tuple[str, int], tuple[Decimal, Decimal]]] = (
            defaultdict(dict)
        )
        for r in t["scenarios"]:
            self.scen[int(r["scenario_id"])][(r["line_id"], self.day(r["date"]))] = (
                Decimal(r["use_multiplier"]),
                Decimal(r["defect_rate"]),
            )
        self.result(
            "50 scenarios x 90 days x every line",
            sorted(self.scen) == list(range(N_SCENARIOS))
            and all(len(v) == HORIZON * len(self.lines) for v in self.scen.values()),
            f"{len(self.scen)} scenarios, {len(t['scenarios'])} rows",
        )

    def check_specs(self) -> None:
        self.spec: dict[str, Spec] = {}
        unread = []
        for pid, r in self.cat.items():
            s = parse_structured(r["spec_text"], r["part_family"])
            if s is None:
                s, problems = parse_free_form(r["spec_text"], r["part_family"])
                if s is None:
                    unread.append((pid, problems))
                    continue
            self.spec[pid] = s
        self.result(
            "own parser reads every spec_text",
            not unread,
            f"{len(self.spec)}/{len(self.cat)} read"
            + (f"; e.g. {unread[:3]}" if unread else ""),
        )
        bad = [
            pid
            for pid, s in self.spec.items()
            if not all(Decimal(1) <= v <= Decimal(400) for v in s.dims.values())
            or str(s.tol) not in FAMILY[self.cat[pid]["part_family"]][2]
        ]
        self.result(
            "dimensions 1-400 mm, tolerance from the family's list", not bad, len(bad)
        )
        share = {}
        for f in FAMILY:
            active = [
                p
                for p, r in self.cat.items()
                if r["part_family"] == f and r["status"] == "active"
            ]
            free = sum(self.style(p) == "free_form" for p in active)
            share[f] = (free, len(active))
        self.result(
            "free-form 10% (rounded up) to 25% of active parts per family; >= 60 active",
            all(
                math.ceil(0.1 * a) <= n <= 0.25 * a and a >= 60
                for n, a in share.values()
            ),
            {f: f"{n}/{a}" for f, (n, a) in share.items()},
        )
        event_parts = {e["part_id"] for e in self.events.values()}
        disc = sum(r["status"] == "discontinued" for r in self.cat.values())
        self.result(
            "5-10% discontinued; event parts discontinued; other BOM parts active",
            0.05 <= disc / len(self.cat) <= 0.10
            and all(self.cat[p]["status"] == "discontinued" for p in event_parts)
            and all(
                self.cat[p]["status"] == "active" for p in self.leaves - event_parts
            ),
            f"{disc}/{len(self.cat)} = {disc / len(self.cat):.1%}",
        )
        self.result(
            "event originals use a structured template",
            all(self.style(p) != "free_form" for p in event_parts),
            {e: self.style(r["part_id"]) for e, r in sorted(self.events.items())},
        )

    def style(self, pid: str) -> str:
        s = self.spec.get(pid)
        return s.style if s else "unread"

    def failures(self, o: str, c: str) -> list[str]:
        return hard_spec_failures(
            self.spec[o],
            self.cat[o]["part_family"],
            self.spec[c],
            self.cat[c]["part_family"],
        )

    def products_with(self, part: str) -> set[str]:
        return {p for p in self.products if part in self.use[p]}

    def check_answers(self) -> None:
        self.ans: dict[str, Answer] = {}
        for eid, e in sorted(self.events.items()):
            o = e["part_id"]
            required = {
                c
                for p in self.products_with(o)
                for c in self.products[p]["required_certifications"].split("|")
                if c
            }
            qual: list[Qual] = []
            rejected: set[tuple[str, str]] = set()
            multi = 0
            for c, r in self.cat.items():
                if c == o or r["status"] != "active":
                    continue
                failed = self.failures(o, c)
                if not failed:
                    recert = not required <= self.spec[c].certs
                    lead = int(r["lead_time_days"]) + (
                        self.recert_days if recert else 0
                    )
                    qual.append((Decimal(r["unit_cost"]), lead, c, recert))
                elif len(failed) == 1:
                    rejected.add((c, failed[0]))
                else:
                    multi += 1
            qual.sort()
            self.ans[eid] = Answer(o, required, qual, rejected, multi)

        self.kev = {x["event_id"]: x for x in self.key["records"]["events"]}
        diff = []
        for eid, a in self.ans.items():
            k = self.kev[eid]
            key_rej = {(x["part_id"], x["failed_spec"]) for x in k["rejected"]}
            if (a.substitute, a.needs_recert) != (
                k["correct_substitute"],
                k["needs_recert"],
            ):
                diff.append(f"{eid} substitute mine={a.substitute},{a.needs_recert}")
            if a.rejected != key_rej:
                diff.append(f"{eid} rejected mine={sorted(a.rejected)}")
            if sorted(q[2] for q in a.qualifying) != sorted(k["qualifying"]):
                diff.append(f"{eid} qualifying mine={[q[2] for q in a.qualifying]}")
        self.result(
            "own hard-spec rule == key (substitute, needs_recert, rejected, qualifying)",
            not diff,
            diff or "all 10 events agree",
        )
        self.result(
            "each event exactly 2 near-misses; every other non-qualifying active part fails >= 2",
            all(len(a.rejected) == 2 for a in self.ans.values()),
            {
                e: f"rejected={sorted(f for _, f in a.rejected)} qualifying={len(a.qualifying)} "
                f"fail>=2={a.multi_fail}"
                for e, a in self.ans.items()
            },
        )

        notes, ties = [], 0
        for eid, a in self.ans.items():
            if not a.qualifying:
                continue
            w = a.qualifying[0]
            for q in a.qualifying[1:]:
                if q[0] == w[0]:
                    ties += 1
                    ok = abs(q[1] - w[1]) >= 3
                    notes.append(
                        f"{eid}: tie {w[2]} (lead incl. recert {w[1]}) beats {q[2]} "
                        f"({q[1]}, raw lead {self.cat[q[2]]['lead_time_days']})"
                        + ("" if ok else " BY < 3 DAYS")
                    )
                elif q[0] < w[0] * Decimal("1.02"):
                    notes.append(f"{eid}: {q[2]} within 2% of the substitute's cost")
        self.info("ranking: " + ("; ".join(notes) or "no ties"))
        self.result(
            ">= 2 cost ties decided by lead incl. recert (>= 3 days); others >= 2% dearer",
            ties >= 2 and not any("within 2%" in n or "< 3 DAYS" in n for n in notes),
            f"{ties} ties",
        )
        self.result(
            "near-misses are cheaper than the correct substitute",
            all(
                Decimal(self.cat[c]["unit_cost"]) < a.qualifying[0][0]
                for a in self.ans.values()
                if a.qualifying
                for c, _ in a.rejected
            ),
        )
        lookalikes = sum(
            any(
                r["status"] == "discontinued"
                and c != a.orig
                and c not in self.leaves
                and not self.failures(a.orig, c)
                and Decimal(r["unit_cost"]) < a.qualifying[0][0]
                for c, r in self.cat.items()
            )
            for a in self.ans.values()
            if a.qualifying
        )
        self.result(
            ">= 3 events with a cheaper discontinued look-alike",
            lookalikes >= 3,
            lookalikes,
        )
        alt_unit = [
            eid
            for eid, a in self.ans.items()
            if any(
                self.spec[c].unit != self.spec[a.orig].unit
                for c in [q[2] for q in a.qualifying] + [c for c, _ in a.rejected]
            )
        ]
        self.info(
            f"ratings in another unit among qualifying/near-miss parts: {alt_unit}"
        )
        free_subs = sum(
            self.style(a.substitute) == "free_form"
            for a in self.ans.values()
            if a.substitute
        )
        free_near = sum(
            self.style(c) == "free_form"
            for a in self.ans.values()
            for c, _ in a.rejected
        )
        self.result(
            ">= 3 substitutes and >= 4 near-misses are free-form",
            free_subs >= 3 and free_near >= 4,
            f"{free_subs} substitutes, {free_near} near-misses",
        )

    def check_mix_and_tags(self) -> None:
        kinds = {
            eid: "none"
            if not a.qualifying
            else ("recert" if all(q[3] for q in a.qualifying) else "exact")
            for eid, a in self.ans.items()
        }
        self.affected: dict[str, list[str]] = {}
        for eid, e in self.events.items():
            prods = self.products_with(e["part_id"])
            notice = self.day(e["notice_date"])
            self.affected[eid] = sorted(
                lid
                for lid, bs in self.sched.items()
                if any(b[0] >= notice and b[2] in prods for b in bs)
            )
        week = {
            eid: date.fromisoformat(e["notice_date"]).isocalendar()[:2]
            for eid, e in self.events.items()
        }
        same: set[str] = set()
        for a in self.events:
            for b in self.events:
                if (
                    a < b
                    and set(self.affected[a]) & set(self.affected[b])
                    and week[a] == week[b]
                ):
                    same |= {a, b}
        mix = Counter(kinds.values())
        self.result(
            "planted mix: 7 exact (incl. same_line), 2 recert-only, 1 none",
            mix == Counter(exact=7, recert=2, none=1),
            dict(mix),
        )
        self.result(
            "same_line: one pair sharing a line in one Mon-Sun week, both with a substitute",
            len(same) == 2 and all(kinds[x] == "exact" for x in same),
            {
                x: (self.affected[x], self.events[x]["notice_date"])
                for x in sorted(same)
            },
        )

        self.stock = {
            (r["part_id"], r["plant_id"]): {
                k: int(v) for k, v in r.items() if k not in ("part_id", "plant_id")
            }
            for r in self.t["stock"]
        }
        self.delays: dict[str, dict[int, int]] = defaultdict(dict)
        for r in self.t["scenario_delays"]:
            self.delays[r["event_id"]][int(r["scenario_id"])] = int(
                r["supplier_delay_days"]
            )
        mine: dict[str, set[str]] = {}
        for eid, e in self.events.items():
            o, tags = e["part_id"], set()
            pl = self.placements[o]
            if len({p for p, _ in pl}) >= 2 and len({d for _, d in pl}) >= 2:
                tags.add("multi_level")
            if self.ans[eid].substitute and self.ans[eid].needs_recert:
                tags.add("recert")
            if any(v > 0 for v in self.delays[eid].values()):
                tags.add("late_substitute")
            plants = {self.plant_of[x] for x in self.affected[eid]}
            if plants and all(
                0.10
                <= self.stock[(o, p)]["quality_hold_qty"]
                / self.stock[(o, p)]["on_hand"]
                <= 0.40
                for p in plants
            ):
                tags.add("quality_hold")
            if eid in same:
                tags.add("same_line")
            mine[eid] = tags
        diff = [
            f"{e}: mine={sorted(mine[e])} key={self.kev[e]['tags']}"
            for e in self.events
            if sorted(mine[e]) != sorted(self.kev[e]["tags"])
        ]
        self.result(
            "tags from their conditions == key tags", not diff, diff or "all agree"
        )
        n = Counter(t for ts in mine.values() for t in ts)
        late_with_sub = sum(
            "late_substitute" in mine[e] and self.ans[e].substitute is not None
            for e in self.events
        )
        self.result(
            "each tag >= 2 (recert and same_line exactly 2; late_substitute on >= 2 "
            "events with a substitute)",
            all(n[t] >= 2 for t in TAGS)
            and n["recert"] == 2
            and n["same_line"] == 2
            and late_with_sub >= 2,
            dict(n),
        )

    def check_stock_and_scenarios(self) -> None:
        normal = all(v == (Decimal(1), Decimal(0)) for v in self.scen[0].values())
        ranges = all(
            Decimal("0.700") <= m <= Decimal("1.400")
            and Decimal(0) <= d <= Decimal("0.08")
            for s in self.scen.values()
            for m, d in s.values()
        )
        self.result(
            "scenario 0: multiplier 1, no defects, no delays; all values in range",
            normal and ranges and all(self.delays[e][0] == 0 for e in self.events),
        )
        ok, seen = True, {}
        for e in self.events:
            late = {s: v for s, v in self.delays[e].items() if v}
            ok &= len(self.delays[e]) == N_SCENARIOS
            if late:
                seen[e] = (
                    f"{len(late)} scenarios, {min(late.values())}-{max(late.values())} d"
                )
                ok &= (
                    "late_substitute" in self.kev[e]["tags"]
                    and 10 <= len(late) <= 25
                    and all(3 <= v <= 21 for v in late.values())
                )
        self.result(
            "delays only on late_substitute events; 10-25 of s1-49; 3-21 days", ok, seen
        )
        per_plant = {
            e: Counter(self.plant_of[x] for x in ls) for e, ls in self.affected.items()
        }
        self.result(
            "at most one affected line per plant per event",
            all(max(c.values(), default=0) <= 1 for c in per_plant.values()),
            {e: self.affected[e] for e in sorted(self.events)},
        )
        event_parts = {e["part_id"] for e in self.events.values()}
        held = {
            self.events[e]["part_id"]
            for e in self.events
            if "quality_hold" in self.kev[e]["tags"]
        }
        self.result(
            "stock: a row per BOM part x plant; on_order only on event parts; hold only "
            "on quality_hold events; hold <= on_hand",
            set(self.stock) == {(p, pl) for p in self.leaves for pl in self.plants}
            and all(
                not v["on_order"] or k[0] in event_parts for k, v in self.stock.items()
            )
            and all(
                not v["quality_hold_qty"] or k[0] in held for k, v in self.stock.items()
            )
            and all(v["quality_hold_qty"] <= v["on_hand"] for v in self.stock.values()),
            f"{len(self.stock)} rows",
        )
        differ = 0
        for lid, bs in self.sched.items():
            for d, _, product, qty in bs:
                for use in self.use[product].values():
                    for s in range(N_SCENARIOS):
                        m, dr = self.scen[s][(lid, d)]
                        differ += batch_need(
                            qty, use, m, dr, ROUND_HALF_EVEN
                        ) != batch_need(qty, use, m, dr, ROUND_HALF_UP)
        self.info(
            f"rounding: half-even vs half-up batch need differs in {differ} cases"
        )

    # -- simulator (statement "Simulation rules")
    def arrival(self, eid: str, s: int, expected: bool = False) -> int:
        a = self.ans[eid]
        assert a.substitute is not None
        lead = int(self.cat[a.substitute]["lead_time_days"])
        lead += self.recert_days if a.needs_recert else 0
        delay = 0 if expected else self.delays[eid][s]
        return self.day(self.events[eid]["notice_date"]) + lead + delay

    def last_batch(self, lid: str) -> int:
        return self.sched[lid][-1][1]

    def first_batch_on_or_after(self, lid: str, d: int) -> int:
        return next(
            (b[1] for b in self.sched[lid] if b[0] >= d), self.last_batch(lid) + 1
        )

    def simulate(
        self, s: int, plan: Plan, evs: list[str] | None = None, fixed: bool = False
    ) -> tuple[Counter[str], dict[tuple[str, str], int], Plan]:
        """Replay scenario s. Returns (stopped batches per line, usable old stock
        per (event, plant) at the end of day 90, final switch per (event, line))."""
        evs = evs if evs is not None else self.with_sub
        usable: dict[tuple[str, str], int] = {}
        by_line: dict[str, list[str]] = defaultdict(list)
        for e in evs:
            for lid in self.affected[e]:
                st = self.stock[(self.ans[e].orig, self.plant_of[lid])]
                usable[(e, self.plant_of[lid])] = st["on_hand"] - st["quality_hold_qty"]
                by_line[lid].append(e)
        switch = dict(plan)
        todo = sorted(
            (b[0], lid, b[1], b[2], b[3]) for lid in by_line for b in self.sched[lid]
        )
        stopped: Counter[str] = Counter(dict.fromkeys(by_line, 0))
        i = 0
        for d in range(HORIZON):
            for e in evs:
                if self.day(self.events[e]["last_delivery_date"]) == d:
                    # statement: stock is per plant, so on_order arrives once per
                    # plant (not once per affected line there)
                    for plant in sorted({self.plant_of[x] for x in self.affected[e]}):
                        usable[(e, plant)] += self.stock[(self.ans[e].orig, plant)][
                            "on_order"
                        ]
            while i < len(todo) and todo[i][0] == d:
                _, lid, bn, product, qty = todo[i]
                i += 1
                plant = self.plant_of[lid]
                if fixed:
                    for e in by_line[lid]:
                        safety = self.stock[(self.ans[e].orig, plant)]["safety_stock"]
                        if (
                            switch.get((e, lid)) is None
                            and d >= self.day(self.events[e]["notice_date"])
                            and usable[(e, plant)] <= safety
                        ):
                            switch[(e, lid)] = bn
                ok, takes = True, []
                for e in by_line[lid]:
                    use = self.use[product].get(self.ans[e].orig)
                    if use is None:
                        continue
                    k = switch.get((e, lid))
                    if k is not None and bn >= k:
                        ok &= d >= self.arrival(e, s)
                    else:
                        m, dr = self.scen[s][(lid, d)]
                        n = batch_need(qty, use, m, dr, ROUND_HALF_EVEN)
                        ok &= usable[(e, plant)] >= n
                        takes.append(((e, plant), n))
                if ok:
                    for k2, n in takes:
                        usable[k2] -= n
                else:
                    stopped[lid] += 1
        return stopped, usable, switch

    def scrap(self, usable: dict[tuple[str, str], int], switch: Plan) -> Decimal:
        """Usable old units at end of day 90 x cost, at plants where every
        affected line of the event switched (switch <= last batch_no)."""
        total = Decimal(0)
        for e in self.with_sub:
            for plant in {self.plant_of[x] for x in self.affected[e]}:
                at_plant = [x for x in self.affected[e] if self.plant_of[x] == plant]
                if all(
                    (k := switch.get((e, x))) is not None and k <= self.last_batch(x)
                    for x in at_plant
                ):
                    total += usable[(e, plant)] * Decimal(
                        self.cat[self.ans[e].orig]["unit_cost"]
                    )
        return total

    def hours(self, stopped: Counter[str]) -> int:
        return sum(int(self.lines[x]["batch_hours"]) * n for x, n in stopped.items())

    def check_simulation(self) -> None:
        self.with_sub = [e for e, a in sorted(self.ans.items()) if a.substitute]
        never: Plan = {(e, x): None for e in self.with_sub for x in self.affected[e]}
        no_runout = []
        for s in range(N_SCENARIOS):
            stopped, _, _ = self.simulate(s, never)
            no_runout += [
                (s, e, x)
                for e in self.with_sub
                for x in self.affected[e]
                if stopped[x] == 0
            ]
        self.result(
            "old part runs out (no switch -> stoppage) in every scenario on every affected line",
            not no_runout,
            f"{len(no_runout)} exceptions {no_runout[:5]}",
        )
        pairs = zero = 0
        fixed_scrap, fixed_hours, early = Decimal(0), 0, []
        for s in range(N_SCENARIOS):
            plan: Plan = {
                (e, x): self.first_batch_on_or_after(x, self.arrival(e, s))
                for e in self.with_sub
                for x in self.affected[e]
            }
            stopped, _, _ = self.simulate(s, plan)
            pairs += len(stopped)
            zero += sum(v == 0 for v in stopped.values())
            f_stop, f_usable, f_switch = self.simulate(s, {}, fixed=True)
            fixed_scrap += self.scrap(f_usable, f_switch)
            fixed_hours += self.hours(f_stop)
            for (e, x), bn in f_switch.items():
                if bn is not None:
                    d = next(b[0] for b in self.sched[x] if b[1] == bn)
                    if d < self.day(self.events[e]["notice_date"]):
                        early.append((s, e, x, bn))
        self.result(
            "hindsight plan: zero stoppage in >= 95% of scenario x line pairs",
            zero >= 0.95 * pairs,
            f"{zero}/{pairs}",
        )
        self.result(
            "fixed rule never switches before notice_date", not early, len(early)
        )
        self.info(
            f"fixed rule, 50 scenarios: scrap {fixed_scrap:,.2f}, stoppage {fixed_hours} h"
        )

        normal_use: Counter[tuple[str, str]] = Counter()
        for lid, bs in self.sched.items():
            for d, _, product, qty in bs:
                m, dr = self.scen[0][(lid, d)]
                for part, use in self.use[product].items():
                    normal_use[(part, self.plant_of[lid])] += batch_need(
                        qty, use, m, dr, ROUND_HALF_EVEN
                    )
        bad = []
        for k, v in self.stock.items():
            daily = Decimal(normal_use[k]) / HORIZON
            ok = (
                v["safety_stock"] == 0
                if daily == 0
                else 5 * daily <= v["safety_stock"] <= 20 * daily
            )
            if not ok:
                bad.append((k, v["safety_stock"], float(daily)))
        unused = sum(normal_use[k] == 0 for k in self.stock)
        self.result(
            "safety stock 5-20 days of normal use on every row (0 where use is 0)",
            not bad,
            f"{len(bad)} bad {bad[:4]}; {unused} rows with no normal use",
        )

    def check_answer_key(self) -> None:
        records = self.key["records"]
        event_fields = {
            "event_id",
            "correct_substitute",
            "needs_recert",
            "rejected",
            "tags",
            "qualifying",
        }
        self.result(
            "answer key: events have 6 fields, cutoffs 3 fields with integer batches",
            set(records) == {"events", "cutoffs"}
            and all(
                set(x) == event_fields
                and all(set(r) == {"part_id", "failed_spec"} for r in x["rejected"])
                for x in records["events"]
            )
            and all(
                set(c) == {"event_id", "line_id", "best_switch_batch_no"}
                and isinstance(c["best_switch_batch_no"], int)
                for c in records["cutoffs"]
            ),
            f"{len(records['events'])} events, {len(records['cutoffs'])} cutoffs",
        )
        cutoffs = {
            (c["event_id"], c["line_id"]): c["best_switch_batch_no"]
            for c in records["cutoffs"]
        }
        expected = {(e, x) for e in self.with_sub for x in self.affected[e]}
        self.result(
            "one cutoff per (event with a substitute, affected line)",
            set(cutoffs) == expected,
            f"{len(expected)} pairs",
        )
        diff = []
        for e in self.with_sub:
            cost = Decimal(self.cat[self.ans[e].orig]["unit_cost"])
            for x in self.affected[e]:
                best: tuple[bool, Decimal, int] | None = None
                start = self.first_batch_on_or_after(
                    x, self.arrival(e, 0, expected=True)
                )
                for k in range(start, self.last_batch(x) + 2):
                    plan: Plan = {
                        (e, y): self.last_batch(y) + 1 for y in self.affected[e]
                    }
                    plan[(e, x)] = k
                    stopped, usable, _ = self.simulate(0, plan, evs=[e])
                    scrap = (
                        usable[(e, self.plant_of[x])] * cost
                        if k <= self.last_batch(x)
                        else Decimal(0)
                    )
                    rank = (stopped[x] > 0, scrap, k)
                    if best is None or rank < best:
                        best = rank
                if best is not None and best[2] != cutoffs.get((e, x)):
                    diff.append(f"{e}/{x} mine={best[2]} key={cutoffs.get((e, x))}")
        self.result(
            "own scenario-0 cutoff search == key cutoffs", not diff, diff or "all agree"
        )
        plan = {k: v for k, v in cutoffs.items()}
        stopped, _, _ = self.simulate(0, plan)
        self.result(
            "key cutoffs replayed together in scenario 0: zero stoppage",
            all(v == 0 for v in stopped.values()),
            dict(stopped),
        )
        total_scrap, total_hours = Decimal(0), 0
        for s in range(N_SCENARIOS):
            stopped, usable, switch = self.simulate(s, plan)
            total_scrap += self.scrap(usable, switch)
            total_hours += self.hours(stopped)
        self.info(
            f"optimise once on scenario 0 (key cutoffs), 50 scenarios: scrap "
            f"{total_scrap:,.2f}, stoppage {total_hours} h"
        )


def spec_texts(data_dir: Path) -> set[str]:
    with (data_dir / "parts_catalogue.csv").open(newline="", encoding="utf-8") as f:
        return {r["spec_text"] for r in csv.DictReader(f)}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Independent check of a Statement-4 data folder."
    )
    parser.add_argument("data_dir", type=Path)
    parser.add_argument(
        "--other", type=Path, help="second data folder: report shared spec_texts"
    )
    args = parser.parse_args(argv)
    checker = Checker(args.data_dir)
    checker.run()
    if args.other:
        shared = len(spec_texts(args.data_dir) & spec_texts(args.other))
        checker.result(
            f"spec_text differs from {args.other}", shared == 0, f"{shared} shared"
        )
    print("\n".join(checker.lines_out))
    passed = sum(line.startswith("[PASS]") for line in checker.lines_out)
    print(f"\n{passed} passed, {checker.failed} failed")
    return 1 if checker.failed else 0


if __name__ == "__main__":
    sys.exit(main())
