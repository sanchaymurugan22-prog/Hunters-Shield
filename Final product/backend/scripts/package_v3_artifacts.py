"""Package ONLY the required V3 ML runtime artifacts for Render/container deployment.

Originals inside Hunters Shield ML System/ are never moved or altered.
Copies are verified with SHA-256 checksums recorded in manifest.json.
"""

from __future__ import annotations

import hashlib
import json
import platform
import shutil
from datetime import datetime, timezone
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
EXTERNAL_ML_ROOT = (BACKEND_ROOT / ".." / ".." / "Hunters Shield ML System").resolve()
PACKAGED_DIR = (BACKEND_ROOT / "app" / "ml" / "packaged_v3").resolve()

REQUIRED_ARTIFACTS = [
    ("models/scam_exposure_v3.pkl", "models/scam_exposure_v3.pkl"),
    ("models/transaction_fraud_v3.pkl", "models/transaction_fraud_v3.pkl"),
    ("models/model_features_v3.json", "models/model_features_v3.json"),
    ("reports/model_evaluation_v3.json", "reports/model_evaluation_v3.json"),
    ("reports/scenario_outcomes_v3.csv", "reports/scenario_outcomes_v3.csv"),
]


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def package_artifacts() -> dict:
    if not EXTERNAL_ML_ROOT.exists():
        raise FileNotFoundError(f"External ML folder not found: {EXTERNAL_ML_ROOT}")

    PACKAGED_DIR.mkdir(parents=True, exist_ok=True)
    manifest_files = []

    for src_rel, dst_rel in REQUIRED_ARTIFACTS:
        src = EXTERNAL_ML_ROOT / src_rel
        if not src.exists():
            raise FileNotFoundError(f"Missing required V3 artifact: {src}")
        dst = PACKAGED_DIR / dst_rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)

        src_hash = sha256_file(src)
        dst_hash = sha256_file(dst)
        if src_hash != dst_hash:
            raise RuntimeError(f"Checksum mismatch copying {src_rel}")

        manifest_files.append(
            {
                "artifact": dst_rel,
                "source_relative_path": f"Hunters Shield ML System/{src_rel}",
                "version": "v3",
                "size_bytes": dst.stat().st_size,
                "sha256": dst_hash,
            }
        )

    import joblib
    import numpy
    import pandas
    import sklearn

    manifest = {
        "package_version": "v3",
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "synthetic_data_warning": "V3 artifacts were trained on synthetic data only; prototype use.",
        "runtime_environment": {
            "python": platform.python_version(),
            "scikit_learn": sklearn.__version__,
            "numpy": numpy.__version__,
            "pandas": pandas.__version__,
            "joblib": joblib.__version__,
        },
        "files": manifest_files,
    }
    (PACKAGED_DIR / "manifest.json").write_text(
        json.dumps(manifest, indent=2), encoding="utf-8"
    )
    return manifest


if __name__ == "__main__":
    result = package_artifacts()
    print(f"Packaged {len(result['files'])} V3 artifacts into {PACKAGED_DIR}")
    for entry in result["files"]:
        print(f" - {entry['artifact']} ({entry['size_bytes']} bytes) sha256={entry['sha256'][:12]}...")
