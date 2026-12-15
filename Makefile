# make help    lists the targets. Every target runs inside the repo's .venv via uv.
# Settings in .env (copy .env.example) are passed to every target.
-include .env
export

SEED ?= 42
OUT ?= data/out
DATA_DIR ?= data/out
# make eval: auto = free technique measures + model ones when MODEL_PROVIDER is set; free; off
TECHNIQUES ?= auto
SAMPLE := examples/sample_reviews
SAMPLE_DATA_DIR ?= $(SAMPLE)/data/out

.PHONY: help setup check format data eval demo sample-data sample-eval sample-demo clean studio-api studio-web studio-test

help:
	@echo "make setup         create .venv and install everything (uv)"
	@echo "make check         format check, lint, types, tests (run before you push)"
	@echo "make format        apply ruff formatting and safe lint fixes"
	@echo "make data SEED=42 OUT=data/out   run data/generate.py (key goes to OUT/_key/)"
	@echo "make eval DATA_DIR=data/out      unattended run + techniques measured on that data -> research/results.json, scorecard.md, scorecard.json (TECHNIQUES=auto|free|off)"
	@echo "make demo DATA_DIR=data/out      run usecase/usecase.yaml as a dry run"
	@echo "make sample-data | sample-eval | sample-demo   the same for the worked sample"
	@echo "make studio-api    start the Studio API on 127.0.0.1:8000 (demo/api)"
	@echo "make studio-web    start the Studio front end on :5173 (needs Node 20.19+)"
	@echo "make studio-test   test the Studio API"

setup:
	uv sync --all-extras

# Tests never call a real model: MODEL_PROVIDER is cleared for pytest.
check:
	uv run ruff format --check .
	uv run ruff check .
	uv run mypy
	MODEL_PROVIDER= uv run pytest

format:
	uv run ruff format .
	uv run ruff check --fix .

data:
	uv run python data/generate.py --seed $(SEED) --out $(OUT)

eval:
	uv run python -m research.eval --data-dir $(DATA_DIR) --techniques $(TECHNIQUES)

demo:
	uv run python -m usecase.run usecase/usecase.yaml --dry-run --data-dir $(DATA_DIR)

sample-data:
	uv run python $(SAMPLE)/data/generate.py --seed $(SEED) --out $(SAMPLE_DATA_DIR)

sample-eval:
	uv run python -m examples.sample_reviews.research.eval --data-dir $(SAMPLE_DATA_DIR)

sample-demo:
	uv run python -m usecase.run $(SAMPLE)/usecase.yaml --dry-run --data-dir $(SAMPLE_DATA_DIR)

# The Studio (demo/api + frontend/roizor-studio). Run studio-api and studio-web in two terminals.
studio-api:
	uv run --extra studio python -m demo.api --reload

studio-web:
	cd frontend/roizor-studio && npm install && npm run dev

studio-test:
	uv run --extra studio pytest demo/api -q

clean:
	rm -rf runs outbox $(SAMPLE)/outbox .mypy_cache .ruff_cache .pytest_cache
