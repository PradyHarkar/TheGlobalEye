"""
Prepare YOLO training data from Kaggle datasets and upload to S3.

Sources:
  - arunrk7/surface-crack-detection  → class: crack_structural (4)
  - sardaanaeginova/gas-pipelines      → classes: pipe_visible (2), pipe_corroded (3)

Steps:
  1. Download both datasets
  2. Convert annotations to YOLO format
  3. Create train/val split
  4. Upload to s3://global-eye-training-{account}/training/

Usage:
  python infrastructure/sagemaker/prepare_training_data.py
"""
import os
import json
import shutil
import random
import subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor, as_completed

import boto3

# ── Config ────────────────────────────────────────────────────────────────────
BUCKET = "global-eye-training-628132821189"
S3_TRAINING_PREFIX = "training"
WORK_DIR = Path("./tmp_yolo_prep")
VAL_SPLIT = 0.15
PARALLEL_UPLOADS = 32
MAX_CRACK_IMAGES = 5000   # cap surface-crack images (20k is overkill for initial training)
MAX_PIPELINE_IMAGES = 5000

# YOLO class IDs (must match dataset.yaml and inference.py)
CLASS_CRACK_STRUCTURAL = 4
CLASS_PIPE_VISIBLE = 2
CLASS_PIPE_CORRODED = 3

# Gas-pipeline COCO category → our YOLO class
COCO_TO_YOLO = {
    1: CLASS_PIPE_CORRODED,   # coating degradation → pipe_corroded
    2: CLASS_PIPE_CORRODED,   # corrosion           → pipe_corroded
    3: CLASS_PIPE_VISIBLE,    # deformation         → pipe_visible
    4: CLASS_PIPE_VISIBLE,    # gas-pipelines       → pipe_visible
}
# ──────────────────────────────────────────────────────────────────────────────

s3 = boto3.client("s3", region_name="ap-southeast-2")


def run(cmd):
    subprocess.run(cmd, check=True, shell=True)


def download(dataset: str, dest: Path):
    dest.mkdir(parents=True, exist_ok=True)
    print(f"Downloading {dataset}...")
    subprocess.run(
        ["kaggle", "datasets", "download", "-d", dataset, "-p", str(dest), "--unzip"],
        check=True,
    )


def coco_bbox_to_yolo(bbox, img_w, img_h):
    """COCO [x,y,w,h] absolute → YOLO [cx,cy,w,h] normalized."""
    x, y, w, h = bbox
    cx = (x + w / 2) / img_w
    cy = (y + h / 2) / img_h
    w_n = w / img_w
    h_n = h / img_h
    return cx, cy, w_n, h_n


def prepare_gas_pipelines(src: Path, out_images: Path, out_labels: Path, max_images: int):
    """Convert COCO gas-pipelines annotations to YOLO format."""
    out_images.mkdir(parents=True, exist_ok=True)
    out_labels.mkdir(parents=True, exist_ok=True)

    processed = 0
    for split in ["train", "valid", "test"]:
        ann_file = src / split / "_annotations.coco.json"
        if not ann_file.exists():
            continue

        with open(ann_file) as f:
            coco = json.load(f)

        # Build image id → annotation list
        img_to_anns = {}
        for ann in coco["annotations"]:
            img_id = ann["image_id"]
            img_to_anns.setdefault(img_id, []).append(ann)

        # Build image id → image info
        id_to_img = {img["id"]: img for img in coco["images"]}

        for img_id, anns in img_to_anns.items():
            if processed >= max_images:
                break

            img_info = id_to_img[img_id]
            img_file = src / split / img_info["file_name"]
            if not img_file.exists():
                continue

            img_w = img_info["width"]
            img_h = img_info["height"]

            # Build YOLO label lines
            lines = []
            for ann in anns:
                cat_id = ann["category_id"]
                yolo_class = COCO_TO_YOLO.get(cat_id)
                if yolo_class is None:
                    continue
                cx, cy, w, h = coco_bbox_to_yolo(ann["bbox"], img_w, img_h)
                # Clamp to [0,1]
                cx = max(0.0, min(1.0, cx))
                cy = max(0.0, min(1.0, cy))
                w = max(0.001, min(1.0, w))
                h = max(0.001, min(1.0, h))
                lines.append(f"{yolo_class} {cx:.6f} {cy:.6f} {w:.6f} {h:.6f}")

            if not lines:
                continue

            stem = f"gas_{img_id}"
            shutil.copy(img_file, out_images / f"{stem}.jpg")
            (out_labels / f"{stem}.txt").write_text("\n".join(lines))
            processed += 1

        if processed >= max_images:
            break

    print(f"  Gas pipelines: {processed} images prepared")
    return processed


def prepare_surface_cracks(src: Path, out_images: Path, out_labels: Path, max_images: int):
    """Use surface-crack Positive images with whole-image bbox as crack_structural."""
    out_images.mkdir(parents=True, exist_ok=True)
    out_labels.mkdir(parents=True, exist_ok=True)

    positive_dir = src / "Positive"
    if not positive_dir.exists():
        print("  WARNING: surface-crack-detection/Positive not found")
        return 0

    images = sorted(positive_dir.glob("*.jpg"))[:max_images]
    for img_file in images:
        stem = f"crack_{img_file.stem}"
        shutil.copy(img_file, out_images / f"{stem}.jpg")
        # Whole-image bounding box: center=0.5,0.5 size=1.0x1.0
        (out_labels / f"{stem}.txt").write_text(
            f"{CLASS_CRACK_STRUCTURAL} 0.500000 0.500000 1.000000 1.000000"
        )

    print(f"  Surface cracks: {len(images)} images prepared")
    return len(images)


def split_dataset(all_images: Path, all_labels: Path, out_dir: Path):
    """Split into train/val sets."""
    stems = [p.stem for p in all_images.glob("*.jpg")]
    random.shuffle(stems)

    split_idx = int(len(stems) * (1 - VAL_SPLIT))
    train_stems = stems[:split_idx]
    val_stems = stems[split_idx:]

    for split, s_stems in [("train", train_stems), ("val", val_stems)]:
        (out_dir / split / "images").mkdir(parents=True, exist_ok=True)
        (out_dir / split / "labels").mkdir(parents=True, exist_ok=True)
        for stem in s_stems:
            src_img = all_images / f"{stem}.jpg"
            src_lbl = all_labels / f"{stem}.txt"
            if src_img.exists():
                shutil.copy(src_img, out_dir / split / "images" / f"{stem}.jpg")
            if src_lbl.exists():
                shutil.copy(src_lbl, out_dir / split / "labels" / f"{stem}.txt")

    print(f"  Split: {len(train_stems)} train, {len(val_stems)} val")
    return len(train_stems), len(val_stems)


def upload_folder(local_dir: Path, s3_prefix: str):
    """Upload folder to S3 in parallel."""
    tasks = []
    for f in local_dir.rglob("*"):
        if not f.is_file():
            continue
        rel = f.relative_to(local_dir).as_posix()
        s3_key = f"{s3_prefix}/{rel}"
        tasks.append((f, s3_key))

    print(f"  Uploading {len(tasks)} files to s3://{BUCKET}/{s3_prefix}/...")
    uploaded = 0
    with ThreadPoolExecutor(max_workers=PARALLEL_UPLOADS) as executor:
        futures = {executor.submit(s3.upload_file, str(t[0]), BUCKET, t[1]): t for t in tasks}
        for i, future in enumerate(as_completed(futures), 1):
            future.result()
            uploaded += 1
            if i % 1000 == 0 or i == len(tasks):
                print(f"  {i}/{len(tasks)} uploaded...")

    print(f"  Upload done: {uploaded} files")


def write_dataset_yaml(out_dir: Path):
    yaml_content = f"""# GlobalEye YOLOv8 training dataset
path: /opt/ml/input/data/training
train: train/images
val: val/images

nc: 7
names:
  0: leak_confirmed
  1: leak_suspected
  2: pipe_visible
  3: pipe_corroded
  4: crack_structural
  5: thermal_anomaly
  6: pooling_water
"""
    (out_dir / "dataset.yaml").write_text(yaml_content)
    print("  dataset.yaml written")


def main():
    random.seed(42)
    WORK_DIR.mkdir(parents=True, exist_ok=True)

    dl_dir = WORK_DIR / "downloads"
    flat_images = WORK_DIR / "all_images"
    flat_labels = WORK_DIR / "all_labels"
    yolo_dir = WORK_DIR / "yolo_dataset"

    # 1. Download datasets
    download("sardaanaeginova/gas-pipelines", dl_dir / "gas-pipelines")
    download("arunrk7/surface-crack-detection", dl_dir / "surface-crack-detection")

    # 2. Prepare annotations
    print("\nPreparing gas-pipelines annotations...")
    prepare_gas_pipelines(dl_dir / "gas-pipelines", flat_images, flat_labels, MAX_PIPELINE_IMAGES)

    print("\nPreparing surface-crack annotations...")
    prepare_surface_cracks(dl_dir / "surface-crack-detection", flat_images, flat_labels, MAX_CRACK_IMAGES)

    # 3. Split into train/val
    print("\nSplitting dataset...")
    split_dataset(flat_images, flat_labels, yolo_dir)

    # 4. Write dataset.yaml
    write_dataset_yaml(yolo_dir)

    # 5. Upload to S3
    print(f"\nUploading to s3://{BUCKET}/{S3_TRAINING_PREFIX}/...")
    upload_folder(yolo_dir, S3_TRAINING_PREFIX)

    # Cleanup
    shutil.rmtree(WORK_DIR, ignore_errors=True)
    print(f"\nDone! Training data at: s3://{BUCKET}/{S3_TRAINING_PREFIX}/")
    print(f"  dataset.yaml: s3://{BUCKET}/{S3_TRAINING_PREFIX}/dataset.yaml")


if __name__ == "__main__":
    main()
