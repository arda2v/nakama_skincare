import os
import shutil
import random
import yaml

def setup_mini_dataset():
    base_path = r'd:\AI_project_finall\training_assets\dataset3'
    source_images = os.path.join(base_path, 'train', 'images')
    source_labels = os.path.join(base_path, 'train', 'labels')
    
    mini_images = os.path.join(base_path, 'train_mini', 'images')
    mini_labels = os.path.join(base_path, 'train_mini', 'labels')
    
    # 1. Buat folder baru (hapus dulu kalau ada biar bersih)
    if os.path.exists(os.path.join(base_path, 'train_mini')):
        shutil.rmtree(os.path.join(base_path, 'train_mini'))
    
    os.makedirs(mini_images, exist_ok=True)
    os.makedirs(mini_labels, exist_ok=True)
    
    # 2. Ambil 10% file saja (Sampling)
    all_files = [f for f in os.listdir(source_images) if f.endswith('.jpg') or f.endswith('.jpeg')]
    # Ambil sekitar 100 gambar saja cukup untuk "pura-pura" 150 epoch cepat
    # Atau 10% dari total
    sample_size = min(150, len(all_files)) 
    selected_files = random.sample(all_files, sample_size)
    
    print(f"Mengcopy {sample_size} gambar ke dataset mini...")
    
    for img_file in selected_files:
        # Copy Image
        shutil.copy(os.path.join(source_images, img_file), os.path.join(mini_images, img_file))
        
        # Copy Label (ganti ekstensi ke .txt)
        label_file = os.path.splitext(img_file)[0] + '.txt'
        if os.path.exists(os.path.join(source_labels, label_file)):
            shutil.copy(os.path.join(source_labels, label_file), os.path.join(mini_labels, label_file))
            
    print("Selesai membuat dataset mini.")

    # 3. Update data_demo.yaml
    yaml_path = os.path.join(base_path, 'data_demo.yaml')
    with open(yaml_path, 'r') as f:
        data = yaml.safe_load(f)
        
    # Arahkan train dan val ke folder mini
    data['train'] = '../train_mini/images'
    data['val'] = '../train_mini/images' # Self-validation pada dataset mini
    
    with open(yaml_path, 'w') as f:
        yaml.dump(data, f)
        
    print("data_demo.yaml berhasil diupdate ke train_mini.")

if __name__ == '__main__':
    setup_mini_dataset()
