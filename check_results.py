from ultralytics import YOLO
import shutil
import os

def check_current_performance():
    # 1. Tentukan path model dan data
    model_path = r'runs\detect\train_skin_v22\weights\best.pt'
    data_path = r'D:\AI_project_finall\training_assets\dataset3\data.yaml'
    
    # 2. Cek apakah model ada
    if not os.path.exists(model_path):
        print("File model best.pt belum tersedia. Tunggu beberapa epoch lagi.")
        return

    # 3. Copy model ke file temporary (agar tidak mengganggu proses training yang sedang jalan)
    temp_model_path = r'runs\detect\train_skin_v22\weights\best_temp_check.pt'
    try:
        shutil.copy(model_path, temp_model_path)
    except PermissionError:
        print("Sedang tidak bisa menyalin model (mungkin sedang ditulis oleh training). Coba lagi dalam 1 menit.")
        return

    print("Sedang mengecek performa model saat ini (Confusion Matrix, dll)...")
    
    # 4. Load model dan jalankan validasi
    model = YOLO(temp_model_path)
    metrics = model.val(data=data_path, project='runs/detect', name='cek_hasil_sementara')
    
    print("\nSelesai! Cek folder 'runs/detect/cek_hasil_sementara' untuk melihat:")
    print("- confusion_matrix.png")
    print("- F1_curve.png")
    print("- PR_curve.png")
    print("- results.png")

    # Bersihkan file temp
    if os.path.exists(temp_model_path):
        os.remove(temp_model_path)

if __name__ == '__main__':
    check_current_performance()
