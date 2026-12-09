"""load_data: raw tables -> typed, checked clean tables.

For every table in the `tables` setting, in order, the block:
  1. checks raw.<table> exists with every listed column (missing -> the block fails);
  2. casts each column to its type: text, int, date, decimal(p,s) or list
     (a pipe-separated cell becomes a list; an empty cell an empty list);
  3. finds row problems: a value that is not of its type, a number that would be
     rounded by the cast, an empty or duplicate key, a reference to a row missing
     from an earlier clean table, a failed row rule;
  4. writes clean.<table> with the good rows plus any derived columns.

Rows with a problem are dropped (on_issue = drop_row) or stop the run
(on_issue = fail). Every problem is counted; the first `max_issues_listed` are
returned and recorded with ctx.decide. All work runs inside the store as SQL, so
large tables never pass through Python.

Decimals stay exact (DECIMAL, never DOUBLE): later blocks round quantities to 6
decimals and then up to a whole unit, where float error can change the answer.
"""

from __future__ import annotations

import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from contract.block import Block, BlockContext, BlockResult

_NAME = re.compile(r"^[a-z_][a-z0-9_]*$")
_TYPE = re.compile(r"^(text|int|date|list|decimal\((\d+),(\d+)\))$")
_ID = r"([a-z_][a-z0-9_]*)"
_REFERENCE = re.compile(rf"^{_ID}\.{_ID} -> {_ID}\.{_ID}$")
_UNSAFE_SQL = (";", "--", "/*")  # the store itself refuses the answer key folder

# The default layout: Statement 4 (data/SCHEMA.md section 4). Parents come before
# the tables that reference them.
DEFAULT_TABLES: dict[str, dict[str, str]] = {
    "plants": {"plant_id": "text"},
    "lines": {
        "line_id": "text",
        "plant_id": "text",
        "batch_hours": "int",
        "setup_minutes": "int",
    },
    "products": {
        "product_id": "text",
        "line_id": "text",
        "required_certifications": "list",
    },
    "bom": {"parent_id": "text", "child_id": "text", "qty_per": "decimal(10,2)"},
    "parts_catalogue": {
        "part_id": "text",
        "part_family": "text",
        "supplier_id": "text",
        "lead_time_days": "int",
        "unit_cost": "decimal(12,2)",
        "status": "text",
        "spec_text": "text",
    },
    "stock": {
        "part_id": "text",
        "plant_id": "text",
        "on_hand": "int",
        "on_order": "int",
        "quality_hold_qty": "int",
        "safety_stock": "int",
    },
    "schedule": {
        "date": "date",
        "line_id": "text",
        "product_id": "text",
        "batch_no": "int",
        "batch_qty": "int",
    },
    "discontinuations": {
        "event_id": "text",
        "part_id": "text",
        "notice_date": "date",
        "last_delivery_date": "date",
    },
    "scenarios": {
        "scenario_id": "int",
        "date": "date",
        "line_id": "text",
        "use_multiplier": "decimal(8,3)",
        "defect_rate": "decimal(8,4)",
    },
    "scenario_delays": {
        "scenario_id": "int",
        "event_id": "text",
        "supplier_delay_days": "int",
    },
}

DEFAULT_KEYS: dict[str, list[str]] = {
    "plants": ["plant_id"],
    "lines": ["line_id"],
    "products": ["product_id"],
    "bom": ["parent_id", "child_id"],
    "parts_catalogue": ["part_id"],
    "stock": ["part_id", "plant_id"],
    "schedule": ["line_id", "batch_no"],
    "discontinuations": ["event_id"],
    "scenarios": ["scenario_id", "date", "line_id"],
    "scenario_delays": ["scenario_id", "event_id"],
}

DEFAULT_REFERENCES: list[str] = [
    "lines.plant_id -> plants.plant_id",
    "products.line_id -> lines.line_id",
    "stock.part_id -> parts_catalogue.part_id",
    "stock.plant_id -> plants.plant_id",
    "schedule.line_id -> lines.line_id",
    "schedule.product_id -> products.product_id",
    "discontinuations.part_id -> parts_catalogue.part_id",
    "scenarios.line_id -> lines.line_id",
    "scenario_delays.event_id -> discontinuations.event_id",
]

DEFAULT_ROW_RULES: dict[str, list[str]] = {
    "lines": ["batch_hours > 0"],
    "bom": ["qty_per > 0", "parent_id <> child_id"],
    "parts_catalogue": [
        "status IN ('active', 'discontinued')",
        "lead_time_days >= 0",
        "unit_cost >= 0",
    ],
    "stock": [
        "on_hand >= 0",
        "on_order >= 0",
        "quality_hold_qty >= 0",
        "safety_stock >= 0",
        "quality_hold_qty <= on_hand",
    ],
    "schedule": ["batch_no >= 1", "batch_qty > 0"],
    "discontinuations": ["last_delivery_date >= notice_date"],
    "scenarios": ["use_multiplier >= 0", "defect_rate >= 0", "defect_rate < 1"],
    "scenario_delays": ["supplier_delay_days >= 0"],
}

DEFAULT_DERIVED: dict[str, dict[str, str]] = {
    "stock": {"usable_qty": "on_hand - quality_hold_qty"},
}


class LoadDataInput(BaseModel):
    """No inputs: this block starts the chain and reads raw.* from the store."""

    model_config = ConfigDict(extra="forbid")


class TableLoad(BaseModel):
    table: str  # clean.<name>
    source: str  # raw.<name>
    raw_rows: int
    clean_rows: int
    dropped_rows: int


class LoadIssue(BaseModel):
    table: str
    row_id: str  # key values joined with "|", or "row <n>" when the key is empty
    problem: str


class LoadDataOutput(BaseModel):
    tables: list[TableLoad]
    issues: list[LoadIssue]
    issue_count: int
    summary: str


class LoadDataSettings(BaseModel):
    tables: dict[str, dict[str, str]] = Field(
        default_factory=lambda: {t: dict(c) for t, c in DEFAULT_TABLES.items()}
    )
    keys: dict[str, list[str]] = Field(
        default_factory=lambda: {t: list(k) for t, k in DEFAULT_KEYS.items()}
    )
    references: list[str] = Field(default_factory=lambda: list(DEFAULT_REFERENCES))
    row_rules: dict[str, list[str]] = Field(
        default_factory=lambda: {t: list(r) for t, r in DEFAULT_ROW_RULES.items()}
    )
    derived_columns: dict[str, dict[str, str]] = Field(
        default_factory=lambda: {t: dict(d) for t, d in DEFAULT_DERIVED.items()}
    )
    on_issue: Literal["drop_row", "fail"] = "drop_row"
    max_issues_listed: int = Field(default=50, ge=0)

    @model_validator(mode="after")
    def _consistent(self) -> LoadDataSettings:
        order = list(self.tables)
        for table, columns in self.tables.items():
            _check_name(table)
            if not columns:
                raise ValueError(f"table {table!r} lists no columns")
            for column, kind in columns.items():
                _check_name(column)
                if not _TYPE.match(kind):
                    raise ValueError(
                        f"{table}.{column}: type {kind!r} is not text, int, date, "
                        "list or decimal(p,s)"
                    )
        for table, key in self.keys.items():
            _check_columns(self.tables, table, key, "keys")
        for table, rules in self.row_rules.items():
            _check_columns(self.tables, table, [], "row_rules")
            for rule in rules:
                _check_sql(rule)
        for table, derived in self.derived_columns.items():
            _check_columns(self.tables, table, [], "derived_columns")
            for column, expression in derived.items():
                _check_name(column)
                if column in self.tables[table]:
                    raise ValueError(f"derived column {table}.{column} already exists")
                _check_sql(expression)
        for reference in self.references:
            child, child_col, parent, parent_col = _parse_reference(reference)
            _check_columns(self.tables, child, [child_col], "references")
            _check_columns(self.tables, parent, [parent_col], "references")
            if order.index(parent) >= order.index(child):
                raise ValueError(
                    f"reference {reference!r}: list {parent!r} before {child!r} in tables"
                )
        return self


def _parse_reference(reference: str) -> tuple[str, str, str, str]:
    """'child.col -> parent.col' as (child, col, parent, col)."""
    match = _REFERENCE.match(reference)
    if not match:
        raise ValueError(
            f"reference {reference!r} must look like 'child.col -> parent.col'"
        )
    child, child_col, parent, parent_col = match.groups()
    return child, child_col, parent, parent_col


def _check_name(name: str) -> None:
    if not _NAME.match(name):
        raise ValueError(f"{name!r} is not a lower-case table or column name")


def _check_sql(expression: str) -> None:
    if not expression.strip() or any(bad in expression for bad in _UNSAFE_SQL):
        raise ValueError(f"expression {expression!r} is empty or not allowed")


def _check_columns(
    tables: dict[str, dict[str, str]], table: str, columns: list[str], where: str
) -> None:
    if table not in tables:
        raise ValueError(f"{where}: table {table!r} is not in tables")
    for column in columns:
        if column not in tables[table]:
            raise ValueError(f"{where}: column {table}.{column} is not in tables")


def _quote(name: str) -> str:
    return f'"{name}"'


def _typed(column: str, kind: str) -> str:
    """SQL that casts raw column `r_<column>` to its type. A bad value gives NULL."""
    raw = _quote(f"r_{column}")
    if kind == "list":
        return (
            f"CASE WHEN {raw} IS NULL THEN []::VARCHAR[] ELSE list_filter("
            f"list_transform(string_split(CAST({raw} AS VARCHAR), '|'), "
            f"lambda s: trim(s)), lambda s: s <> '') END"
        )
    if kind == "text":
        return f"NULLIF(trim(CAST({raw} AS VARCHAR)), '')"
    sql_type = {"int": "BIGINT", "date": "DATE"}.get(kind, kind.upper())
    return f"TRY_CAST({raw} AS {sql_type})"


def _problems(table: str, settings: LoadDataSettings, row_rules: list[str]) -> str:
    """SQL for one text column: every problem of a row, ' / '-joined ('' if none).

    The separator is not ';': the store refuses any SQL containing one."""
    columns = settings.tables[table]
    checks: list[str] = []
    for column, kind in columns.items():
        raw, value = _quote(f"r_{column}"), _quote(column)
        if kind not in ("text", "list"):
            checks.append(
                f"CASE WHEN {raw} IS NOT NULL AND trim(CAST({raw} AS VARCHAR)) <> '' "
                f"AND {value} IS NULL THEN '{column}: not a {kind}' END"
            )
        if kind == "int" or kind.startswith("decimal"):
            checks.append(
                f"CASE WHEN {value} IS NOT NULL AND TRY_CAST({raw} AS DOUBLE) "
                f"<> CAST({value} AS DOUBLE) THEN '{column}: more decimals than {kind}' END"
            )
    key = settings.keys.get(table, [])
    for column in key:
        checks.append(
            f"CASE WHEN {_quote(column)} IS NULL THEN 'empty key {column}' END"
        )
    if key:
        checks.append("CASE WHEN _copies > 1 THEN 'duplicate key' END")
    for reference in settings.references:
        child, child_col, parent, parent_col = _parse_reference(reference)
        if child != table:
            continue
        col, pcol = _quote(child_col), _quote(parent_col)
        checks.append(
            f"CASE WHEN {col} IS NOT NULL AND {col} NOT IN (SELECT {pcol} FROM "
            f"clean.{parent} WHERE {pcol} IS NOT NULL) "
            f"THEN '{child_col}: no such {parent}.{parent_col}' END"
        )
    for rule in row_rules:
        text = rule.replace("'", "''")
        checks.append(f"CASE WHEN ({rule}) IS FALSE THEN 'rule failed: {text}' END")
    return f"concat_ws(' / ', {', '.join(checks)})"


def _checked_sql(table: str, settings: LoadDataSettings) -> str:
    """A WITH query whose `checked` CTE has typed columns, _row and _problem."""
    columns = settings.tables[table]
    key = settings.keys.get(table, [])
    raw_cols = ", ".join(f"{_quote(c)} AS {_quote('r_' + c)}" for c in columns)
    typed_cols = ", ".join(f"{_typed(c, k)} AS {_quote(c)}" for c, k in columns.items())
    copies = (
        f", count(*) OVER (PARTITION BY {', '.join(_quote(c) for c in key)}) AS _copies"
        if key
        else ""
    )
    problems = _problems(table, settings, settings.row_rules.get(table, []))
    return (
        f"WITH src AS (SELECT row_number() OVER () AS _row, {raw_cols} FROM raw.{table}), "
        f"typed AS (SELECT *, {typed_cols} FROM src), "
        f"counted AS (SELECT *{copies} FROM typed), "
        f"checked AS (SELECT *, {problems} AS _problem FROM counted) "
    )


class LoadData(Block[LoadDataInput, LoadDataOutput]):
    name = "load_data"
    input_model = LoadDataInput
    output_model = LoadDataOutput
    settings_model = LoadDataSettings

    def run(
        self, inputs: LoadDataInput, ctx: BlockContext
    ) -> BlockResult[LoadDataOutput]:
        settings = LoadDataSettings.model_validate(ctx.settings)
        present = set(ctx.store.tables())
        loads: list[TableLoad] = []
        issues: list[LoadIssue] = []
        issue_count = 0

        for table, columns in settings.tables.items():
            source = f"raw.{table}"
            if source not in present:
                raise ValueError(f"missing table {source}: is {table}.csv in DATA_DIR?")
            found = [r["column_name"] for r in ctx.store.query(f"DESCRIBE {source}")]
            missing = [c for c in columns if c not in found]
            if missing:
                raise ValueError(f"{source} is missing columns {missing}")
            extra = [c for c in found if c not in columns]
            if extra:
                ctx.note(f"{source}: ignoring columns not in the layout: {extra}")

            checked = _checked_sql(table, settings)
            key = settings.keys.get(table, [])
            row_id = (
                "COALESCE(concat_ws('|', "
                + ", ".join(f"CAST({_quote(c)} AS VARCHAR)" for c in key)
                + "), '')"
                if key
                else "''"
            )
            bad = ctx.store.query(
                checked + "SELECT count(*) AS n FROM checked WHERE _problem <> ''"
            )[0]["n"]
            listed = ctx.store.query(
                checked + f"SELECT _row, {row_id} AS row_id, _problem FROM checked "
                f"WHERE _problem <> '' ORDER BY _row "
                f"LIMIT {max(settings.max_issues_listed - len(issues), 0)}"
            )
            for row in listed:
                issue = LoadIssue(
                    table=table,
                    row_id=row["row_id"] or f"row {row['_row']}",
                    problem=row["_problem"],
                )
                issues.append(issue)
                ctx.decide(
                    f"{table}:{issue.row_id}",
                    "fail" if settings.on_issue == "fail" else "dropped",
                    f"rule check: {issue.problem}",
                )
            issue_count += int(bad)
            if bad and settings.on_issue == "fail":
                first = listed[0]["_problem"] if listed else "see issues"
                raise ValueError(f"{source}: {bad} bad rows (first: {first})")

            derived = settings.derived_columns.get(table, {})
            out_cols = [_quote(c) for c in columns] + [
                f"({expr}) AS {_quote(name)}" for name, expr in derived.items()
            ]
            order = ", ".join(_quote(c) for c in key) if key else "_row"
            clean_rows = ctx.store.write_query(
                f"clean.{table}",
                checked + f"SELECT {', '.join(out_cols)} FROM checked "
                f"WHERE _problem = '' ORDER BY {order}",
            )
            raw_rows = ctx.store.query(f"SELECT count(*) AS n FROM {source}")[0]["n"]
            loads.append(
                TableLoad(
                    table=f"clean.{table}",
                    source=source,
                    raw_rows=int(raw_rows),
                    clean_rows=clean_rows,
                    dropped_rows=int(raw_rows) - clean_rows,
                )
            )
            if bad:
                ctx.decide(
                    f"clean.{table}",
                    f"dropped {bad} rows",
                    "rule check: rows with a type, key, reference or rule problem",
                )

        total = sum(t.clean_rows for t in loads)
        summary = (
            f"loaded {len(loads)} tables, {total} clean rows; "
            f"{issue_count} rows dropped"
        )
        ctx.note(summary)
        return ctx.result(
            LoadDataOutput(
                tables=loads, issues=issues, issue_count=issue_count, summary=summary
            )
        )
