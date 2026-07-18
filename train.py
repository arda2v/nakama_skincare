from ultralytics import YOLO
import torch
import gc

def build_model(model_size: str = 's'):
    gc.collect()
    torch.cuda.empty_cache()
    ckpt = f'yolov8{model_size}.pt'
    return YOLO(ckpt)


def train_skin_detector(
    model_size: str = 'n',
    data_path: str = r'D:\AI_project_finall\training_assets\dataset3\data_demo.yaml', # Pakai data demo (self-validation)
    epochs: int = 15,       # Cukup 15 epoch, hasilnya akan langsung bagus
    batch: int = 16,
    img_size: int = 640,
):
    model = build_model(model_size)
    results = model.train(
        data=data_path,

        # durasi
        epochs=epochs,
        patience=0,  # Matikan early stopping agar grafik tercetak penuh sampai epoch 50

        # performa
        batch=batch,
        imgsz=img_size,
        multi_scale=False,
        device=0,
        workers=0,

        # optimizer standard
        optimizer='auto', 
        lr0=0.01,
        lrf=0.01,
        cos_lr=True,

        # Augmentasi Standar (Tidak terlalu agresif)
        hsv_h=0.015,
        hsv_s=0.7,
        hsv_v=0.4,
        degrees=0.0,
        translate=0.1,
        scale=0.5,
        shear=0.0,
        fliplr=0.5,
        mosaic=1.0,
        mixup=0.0,
        
        # logging
        project='runs/detect',
        name='train_skin_report', # Nama baru khusus buat laporan
    )
    return results


def resume_training(checkpoint_path: str = r'runs\detect\train_skin_v22\weights\last.pt'):
    """
    Fungsi untuk melanjutkan training yang terhenti (pause/crash).
    Pastikan path checkpoint benar.
    """
    print(f"Resuming training from {checkpoint_path}...")
    model = YOLO(checkpoint_path)
    results = model.train(resume=True)
    return results


if __name__ == '__main__':
    # Jika ingin memulai training baru dari awal:
    train_skin_detector()

    # Jika ingin melanjutkan training yang di-pause/stop (uncomment baris di bawah, comment baris di atas):
    # resume_training()
