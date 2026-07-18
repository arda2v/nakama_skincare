def get_skincare_recommendation(detections, answers=None):
    """
    LOGIC EXPERT SYSTEM V2.0 (DETAILED MODE)
    Label: ['Acne', 'Blackheads', 'Dark-Spots', 'Dry-Skin', 'Englarged-Pores', 
            'Eyebags', 'Oily-Skin', 'Skin-Redness', 'Whiteheads', 'Wrinkles']
    """
    
    analysis_report = []
    routine_skincare = []
    routine_lifestyle = []
    
    # Helper untuk format saran
    def add_recommendation(problem, desc, ingredients, steps):
        analysis_report.append({
            "problem": problem,
            "description": desc,
            "ingredients": ingredients
        })
        routine_skincare.extend(steps)

    # --- 1. ACNE (Jerawat) ---
    if detections.get('Acne', 0) > 0:
        add_recommendation(
            "Jerawat Aktif (Acne Vulgaris)",
            "Terjadi akibat penyumbatan folikel rambut oleh minyak dan sel kulit mati yang meradang karena bakteri P. acnes.",
            ["Salicylic Acid (BHA)", "Benzoyl Peroxide", "Tea Tree Oil", "Centella Asiatica"],
            [
                {"step": "Spot Treatment", "product": "Acne Patch / Obat Totol", "note": "Gunakan hanya pada titik jerawat aktif untuk membunuh bakteri."},
                {"step": "Toner", "product": "Exfoliating Toner (BHA)", "note": "Membantu membuka pori yang tersumbat (Gunakan 2-3x seminggu)."}
            ]
        )

    # --- 2. KOMEDO (Blackheads/Whiteheads) ---
    if detections.get('Blackheads', 0) > 0 or detections.get('Whiteheads', 0) > 0:
        add_recommendation(
            "Komedo (Clogged Pores)",
            "Penumpukan sebum dan keratin yang teroksidasi (blackhead) atau tertutup (whitehead).",
            ["Salicylic Acid", "Niacinamide", "Retinol"],
            [
                {"step": "Double Cleansing", "product": "Cleansing Oil/Balm", "note": "Wajib dilakukan malam hari untuk meluruhkan minyak di pori."},
                {"step": "Serum", "product": "Niacinamide Serum", "note": "Mengontrol produksi minyak agar pori tidak cepat tersumbat."}
            ]
        )

    # --- 3. DARK SPOTS (Flek/Bekas Jerawat) ---
    if detections.get('Dark-Spots', 0) > 0:
        add_recommendation(
            "Hiperpigmentasi (Dark Spots)",
            "Produksi melanin berlebih akibat peradangan (PIH) atau paparan sinar UV matahari.",
            ["Vitamin C", "Alpha Arbutin", "Tranexamic Acid", "Symwhite 377"],
            [
                {"step": "Serum Pagi", "product": "Vitamin C 10-15%", "note": "Antioksidan kuat untuk mencerahkan noda hitam."},
                {"step": "Protection", "product": "Sunscreen SPF 50++", "note": "HARGA MATI! Flek tidak akan pudar jika terus terpapar matahari."}
            ]
        )

    oily_hint = None
    visc = None
    if answers and isinstance(answers, dict):
        visc = str(answers.get('viscosity_detail', '')).lower()
        if visc in ('fluid','waxy'):
            oily_hint = True
        elif visc == 'dry':
            oily_hint = False
    # --- 4. OILY SKIN (Berminyak) ---
    if detections.get('Oily-Skin', 0) > 0 or oily_hint is True:
        add_recommendation(
            "Produksi Minyak Berlebih (Sebum)",
            "Kelenjar sebaceous yang terlalu aktif, seringkali dipicu hormon atau dehidrasi kulit.",
            ["Niacinamide", "Zinc PCA", "Clay (Kaolin/Bentonite)"],
            [
                {"step": "Masker", "product": "Clay Mask / Mugwort", "note": "Gunakan 1-2x seminggu untuk menyerap kelebihan minyak."},
                {"step": "Moisturizer", "product": "Gel Moisturizer (Water based)", "note": "Pilih tekstur gel ringan agar tidak menyumbat pori."},
                {"step": "Cleanser", "product": "Oil-Control Cleanser", "note": "Gunakan malam hari untuk mengurangi kilap berlebih."}
            ]
        )
        if visc == 'fluid':
            routine_skincare.append({"step": "Support", "product": "Kertas minyak / loose powder oil-control", "note": "Gunakan saat siang untuk mengontrol kilap."})
        if visc == 'waxy':
            routine_skincare.append({"step": "Double Cleansing", "product": "Oil/Balm Cleanser", "note": "Minyak kental lebih efektif larut oleh minyak pembersih."})

    dry_hint = None
    if answers and isinstance(answers, dict):
        stype = str(answers.get('skin_type', '')).lower()
        if stype == 'dry':
            dry_hint = True
    # --- 5. DRY SKIN (Kering) ---
    if detections.get('Dry-Skin', 0) > 0 or dry_hint is True:
        add_recommendation(
            "Kulit Kering (Dehidrasi)",
            "Kurangnya kadar air di lapisan epidermis dan lemahnya skin barrier.",
            ["Hyaluronic Acid", "Ceramide", "Glycerin", "Panthenol"],
            [
                {"step": "Hydration", "product": "Hydrating Toner (Hyaluronic)", "note": "Gunakan metode 2-3 layer untuk hidrasi maksimal."},
                {"step": "Moisturizer", "product": "Cream Moisturizer (Ceramide)", "note": "Tekstur krim tebal untuk mengunci kelembapan."},
                {"step": "Serum", "product": "Panthenol / Beta-Glucan", "note": "Memperkuat barrier dan menenangkan kulit kering."}
            ]
        )

    # --- 6. WRINKLES (Kerutan) ---
    if detections.get('Wrinkles', 0) > 0:
        add_recommendation(
            "Tanda Penuaan (Aging)",
            "Penurunan produksi kolagen dan elastisitas kulit seiring bertambahnya usia.",
            ["Retinol", "Peptide", "Bakuchiol"],
            [
                {"step": "Night Treatment", "product": "Retinol Serum", "note": "Gold standard anti-aging. Gunakan malam hari saja (Mulai dari dosis rendah)."},
                {"step": "Moisturizer", "product": "Peptide / Collagen Cream", "note": "Membantu menstimulasi kekenyalan kulit."}
            ]
        )

    # --- 7. EYEBAGS (Mata Panda) ---
    if detections.get('Eyebags', 0) > 0:
        add_recommendation(
            "Kantung Mata / Lingkaran Hitam",
            "Pelebaran pembuluh darah atau penumpukan cairan di area bawah mata.",
            ["Caffeine", "Peptide", "Vitamin K"],
            [
                {"step": "Eye Care", "product": "Eye Cream with Caffeine", "note": "Membantu melancarkan sirkulasi darah dan mengurangi bengkak."}
            ]
        )

    sens_hint = None
    if answers and isinstance(answers, dict):
        stype = str(answers.get('skin_type', '')).lower()
        if stype == 'sensitive':
            sens_hint = True
    # --- 8. REDNESS (Kemerahan) ---
    if detections.get('Skin-Redness', 0) > 0 or sens_hint is True:
        add_recommendation(
            "Kemerahan / Kulit Sensitif",
            "Reaksi inflamasi atau skin barrier yang terganggu.",
            ["Centella Asiatica (Cica)", "Aloe Vera", "Allantoin", "Mugwort"],
            [
                {"step": "Calming", "product": "Soothing Gel / Cica Serum", "note": "Fokus menenangkan kulit, hindari bahan aktif keras (AHA/BHA) dulu."},
                {"step": "Cleanser", "product": "Low pH Gentle Cleanser", "note": "Minim iritasi, aman untuk kulit sensitif."}
            ]
        )

    comed_hint = None
    if answers and isinstance(answers, dict):
        c = str(answers.get('comedones', 'unsure')).lower()
        if c == 'yes':
            comed_hint = True
        elif c == 'no':
            comed_hint = False
    if comed_hint is True and detections.get('Blackheads', 0) == 0 and detections.get('Whiteheads', 0) == 0:
        add_recommendation(
            "Komedo (Clogged Pores)",
            "Penumpukan sebum dan keratin di pori.",
            ["Salicylic Acid", "Niacinamide"],
            [
                {"step": "Toner", "product": "BHA/PHA Toner", "note": "Frekuensi rendah untuk kulit sensitif."}
            ]
        )

    if answers and isinstance(answers, dict):
        trig = str(answers.get('acne_trigger', '')).lower()
        if trig == 'hormonal':
            routine_lifestyle.append({"step": "Lifestyle", "product": "Kurangi susu/gula & atur tidur", "note": "Jerawat hormonal kurang responsif terhadap produk luar saja."})
        elif trig == 'bacteria':
            routine_lifestyle.append({"step": "Makeup Care", "product": "Pilih non-comedogenic & bersihkan tuntas", "note": "Gunakan sunscreen, hindari oklusif saat panas."})
        elif trig == 'chronic':
            routine_lifestyle.append({"step": "Monitoring", "product": "Konsisten 8–12 minggu & konsultasi bila perlu", "note": "Pertimbangkan pemeriksaan lebih lanjut bila tidak membaik."})

    if answers and isinstance(answers, dict):
        sun = str(answers.get('sun_exposure', '')).lower()
        reap = str(answers.get('sunscreen_reapply', '')).lower()
        if sun in ('medium','high'):
            routine_skincare.append({"step": "Sunscreen", "product": "SPF 50 PA++++ (re-apply)", "note": "Paparan UV tinggi: re-apply tiap ~3 jam, gunakan topi/payung."})
            if sun == 'high':
                routine_skincare.append({"step": "Protection", "product": "Physical sunscreen (ZnO/TiO2)", "note": "Stabil di outdoor, cocok untuk aktivitas berat."})
            if reap != 'regular':
                routine_lifestyle.append({"step": "Reminder", "product": "Alarm re-apply 3 jam", "note": "Setel pengingat agar re-apply konsisten saat aktivitas siang."})
        elif reap == 'never':
            routine_lifestyle.append({"step": "Reminder", "product": "Alarm re-apply 3 jam", "note": "Efektivitas sunscreen turun drastis tanpa re-apply."})
        diet = str(answers.get('diet_sugar_dairy', '')).lower()
        if diet == 'high':
            routine_lifestyle.append({"step": "Diet", "product": "Kurangi gula olahan & susu", "note": "Mengurangi flare jerawat terutama tipe hormonal."})
        makeup = str(answers.get('makeup_frequency', '')).lower()
        if makeup in ('often','daily'):
            routine_skincare.append({"step": "Double Cleansing", "product": "Oil/Balm lalu gentle wash", "note": "Menurunkan risiko sumbatan pori dari makeup berat."})
        sleep = str(answers.get('sleep_quality', '')).lower()
        if sleep in ('poor','medium'):
            routine_lifestyle.append({"step": "Lifestyle", "product": "Sleep hygiene 7–8 jam", "note": "Prioritaskan tidur teratur untuk menyeimbangkan hormon."})
        water = str(answers.get('water_intake', '')).lower()
        if water == 'low':
            routine_lifestyle.append({"step": "Hydration", "product": "Tambahkan air minum & HA toner", "note": "Asupan cairan rendah memperburuk dehidrasi kulit."})
        exercise = str(answers.get('exercise_level', '')).lower()
        if exercise == 'low':
            routine_lifestyle.append({"step": "Lifestyle", "product": "Olahraga 3x/minggu", "note": "Meningkatkan sirkulasi & keseimbangan hormon."})
        smoking = str(answers.get('smoking', '')).lower()
        if smoking == 'daily':
            routine_lifestyle.append({"step": "Lifestyle", "product": "Kurangi/berhenti merokok", "note": "Mengurangi inflamasi & kerusakan kolagen."})
        alcohol = str(answers.get('alcohol', '')).lower()
        if alcohol == 'frequent':
            routine_lifestyle.append({"step": "Hydration", "product": "Tambahkan moisturizer humektan", "note": "Alkohol dapat dehidrasi kulit."})
        exfol = str(answers.get('exfoliation_freq', '')).lower()
        if exfol == 'none' and (detections.get('Blackheads',0)>0 or detections.get('Whiteheads',0)>0 or detections.get('Acne',0)>0):
            routine_skincare.append({"step": "Exfoliation", "product": "AHA/BHA ringan 1–2x/minggu", "note": "Membantu meluruhkan sumbatan pori."})
        if exfol == 'daily':
            routine_skincare.append({"step": "Barrier", "product": "Kurangi eksfoliasi, fokus ceramide", "note": "Eksfoliasi berlebih merusak barrier."})
        shave = str(answers.get('shaving_irritation', '')).lower()
        if shave == 'severe':
            routine_lifestyle.append({"step": "Post-shave", "product": "Cica gel & balm", "note": "Kurangi iritasi, gunakan teknik shaving yang aman."})

    # --- BASIC ROUTINE (DEFAULT BUAT SEMUA) ---
    basic = [
        {"step": "1. Cleanser", "product": "Gentle Face Wash", "note": "Cuci muka pagi & malam (pH Balance)."},
        {"step": "2. Sunscreen", "product": "SPF 50 PA++++", "note": "Wajib pakai tiap pagi, re-apply tiap 3 jam."}
    ]
    
    # Gabungkan Basic + Skincare Spesifik
    final_skincare = basic + routine_skincare

    # Kalau wajah bersih
    if not analysis_report:
        analysis_report.append({
            "problem": "Kulit Tampak Sehat",
            "description": "Kondisi kulit sangat baik. Pertahankan kelembapan dan perlindungan UV.",
            "ingredients": ["Antioxidants", "Hyaluronic Acid"]
        })

    return {
        "details": analysis_report,
        "skincare": final_skincare,
        "lifestyle": routine_lifestyle
    }
