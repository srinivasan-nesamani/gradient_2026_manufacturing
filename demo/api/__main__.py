"""Start the Studio API: python -m demo.api [--port 8000] [--reload]."""

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import uvicorn  # noqa: E402

parser = argparse.ArgumentParser(description="ROIzor Studio API")
parser.add_argument("--port", type=int, default=8000)
parser.add_argument("--reload", action="store_true", help="restart when code changes")
args = parser.parse_args()

# The model settings from .env, so a run from the Studio calls the same model as the
# command line (make studio-api exports .env too; this covers `python -m demo.api`).
from usecase.run import load_env_file  # noqa: E402

load_env_file()

# 127.0.0.1 only: the API runs the use case and must not be reachable from the network
uvicorn.run(
    "demo.api.app:app",
    host="127.0.0.1",
    port=args.port,
    reload=args.reload,
    reload_dirs=[str(ROOT / "demo"), str(ROOT / "blocks"), str(ROOT / "usecase")] if args.reload else None,
)
