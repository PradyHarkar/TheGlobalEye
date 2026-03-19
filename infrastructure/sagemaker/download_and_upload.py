"""
Download Kaggle datasets and upload directly to S3 training bucket.

Usage:
  pip install kaggle boto3
  set KAGGLE_USERNAME=your_username
  set KAGGLE_KEY=your_api_key
  python infrastructure/sagemaker/download_and_upload.py

Or with kaggle.json in ~/.kaggle/kaggle.json (auto-detected by kaggle lib).
"""
import os
import subprocess
import boto3
import shutil
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor, as_completed

# ── Config ────────────────────────────────────────────────────────────────────
BUCKET = "global-eye-training-628132821189"
S3_PREFIX = "raw/kaggle"
DOWNLOAD_DIR = Path("./tmp_kaggle_downloads")
PARALLEL_UPLOADS = 32  # concurrent S3 uploads

DATASETS = [
    "arunrk7/surface-crack-detection",            # 244MB  — concrete surface cracks
    "ziya07/water-leak-dataset",                   # 33MB   — water leak images
    "talha97s/smart-water-leak-detection-dataset", # sensor + image leak data
    "sardaanaeginova/gas-pipelines",               # 426MB  — gas pipeline defects
]
# ──────────────────────────────────────────────────────────────────────────────

s3 = boto3.client("s3", region_name="ap-southeast-2")


def download_dataset(dataset: str, dest: Path) -> Path:
    dest.mkdir(parents=True, exist_ok=True)
    print(f"\nDownloading {dataset} ...")
    subprocess.run(
        ["kaggle", "datasets", "download", "-d", dataset, "-p", str(dest), "--unzip"],
        check=True,
    )
    return dest


def _upload_one(args):
    file_path, s3_key, dataset_slug = args
    s3.upload_file(
        str(file_path),
        BUCKET,
        s3_key,
        ExtraArgs={"Metadata": {"source-dataset": dataset_slug}},
    )
    return s3_key


def upload_folder(local_dir: Path, dataset_slug: str):
    """Walk local_dir and upload all image files to S3 in parallel."""
    IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".tiff", ".tif"}

    tasks = []
    for file_path in local_dir.rglob("*"):
        if file_path.suffix.lower() not in IMAGE_EXTS:
            continue
        s3_key = f"{S3_PREFIX}/{dataset_slug}/{file_path.relative_to(local_dir)}"
        s3_key = s3_key.replace("\\", "/")  # Windows path fix
        tasks.append((file_path, s3_key, dataset_slug))

    print(f"  Uploading {len(tasks)} images for {dataset_slug} ({PARALLEL_UPLOADS} threads)...")

    uploaded = 0
    failed = 0
    with ThreadPoolExecutor(max_workers=PARALLEL_UPLOADS) as executor:
        futures = {executor.submit(_upload_one, t): t for t in tasks}
        for i, future in enumerate(as_completed(futures), 1):
            try:
                future.result()
                uploaded += 1
                if i % 500 == 0 or i == len(tasks):
                    print(f"  {i}/{len(tasks)} uploaded...")
            except Exception as e:
                failed += 1
                print(f"  UPLOAD FAILED: {futures[future][1]} — {e}")

    print(f"  DONE: {uploaded} uploaded, {failed} failed for {dataset_slug}")
    return uploaded


def main():
    total = 0
    DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)

    for dataset in DATASETS:
        slug = dataset.split("/")[1]
        dest = DOWNLOAD_DIR / slug
        try:
            download_dataset(dataset, dest)
            total += upload_folder(dest, slug)
        except subprocess.CalledProcessError as e:
            print(f"  FAILED to download {dataset}: {e}")
        except Exception as e:
            print(f"  ERROR processing {dataset}: {e}")

    # Cleanup temp downloads
    shutil.rmtree(DOWNLOAD_DIR, ignore_errors=True)
    print(f"\nDone -- {total} images uploaded to s3://{BUCKET}/{S3_PREFIX}/")
    print(f"\nNext step: annotate images via SageMaker Ground Truth")
    print(f"  Training data path: s3://{BUCKET}/training/")
    print(f"  Role ARN: arn:aws:iam::628132821189:role/GlobalEye-SageMaker-ExecutionRole")


if __name__ == "__main__":
    main()
