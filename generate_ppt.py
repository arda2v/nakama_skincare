from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_AUTO_SHAPE_TYPE

def set_bg(slide, rgb):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = RGBColor(*rgb)

def add_title(slide, title, subtitle=None):
    tp = slide.shapes.add_textbox(Inches(0.7), Inches(0.7), Inches(9.0), Inches(1.5)).text_frame
    p = tp.paragraphs[0]; p.text = title; p.font.size = Pt(48); p.font.bold = True; p.font.color.rgb = RGBColor(255,255,255)
    if subtitle:
        sp = slide.shapes.add_textbox(Inches(0.7), Inches(2.2), Inches(9.0), Inches(1.0)).text_frame
        ps = sp.paragraphs[0]; ps.text = subtitle; ps.font.size = Pt(22); ps.font.color.rgb = RGBColor(255,153,51)

def add_box(slide, x, y, w, h, title, bullets, accent_rgb=(0,153,153)):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h)).text_frame
    p0 = box.paragraphs[0]; p0.text = title; p0.font.size = Pt(20); p0.font.bold = True; p0.font.color.rgb = RGBColor(*accent_rgb)
    for b in bullets:
        p = box.add_paragraph(); p.text = b; p.level = 1; p.font.size = Pt(16); p.font.color.rgb = RGBColor(220,220,220)

def add_bullets(slide, x, y, w, h, title, bullets):
    tf = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h)).text_frame
    p0 = tf.paragraphs[0]; p0.text = title; p0.font.size = Pt(22); p0.font.bold = True; p0.font.color.rgb = RGBColor(255,255,255)
    for b in bullets:
        p = tf.add_paragraph(); p.text = b; p.level = 1; p.font.size = Pt(18); p.font.color.rgb = RGBColor(220,220,220)

def add_pipeline(slide, steps):
    x = 0.8; y = 2.1
    for i, s in enumerate(steps):
        tf = slide.shapes.add_textbox(Inches(x + i*2.2), Inches(y), Inches(2.0), Inches(0.9)).text_frame
        p = tf.paragraphs[0]; p.text = s; p.font.size = Pt(16); p.font.bold = True; p.font.color.rgb = RGBColor(255,255,255); p.alignment = PP_ALIGN.CENTER
        r = slide.shapes.add_shape(MSO_AUTO_SHAPE_TYPE.ROUNDED_RECTANGLE, Inches(x + i*2.2), Inches(y), Inches(2.0), Inches(0.9))
        r.fill.solid(); r.fill.fore_color.rgb = RGBColor(30,30,30); r.line.color.rgb = RGBColor(255,153,51)
        if i < len(steps)-1:
            arrow = slide.shapes.add_textbox(Inches(x + i*2.2 + 2.05), Inches(y+0.35), Inches(0.3), Inches(0.3)).text_frame
            pa = arrow.paragraphs[0]; pa.text = "➜"; pa.font.size = Pt(20); pa.font.color.rgb = RGBColor(255,153,51)

prs = Presentation()

s1 = prs.slides.add_slide(prs.slide_layouts[6]); set_bg(s1, (15,15,15))
add_title(s1, "Nakama Skin AI", "AI-Powered Skin Analysis with Expert System & Face Login")

s2 = prs.slides.add_slide(prs.slide_layouts[6]); set_bg(s2, (15,15,15))
add_title(s2, "System Architecture")
add_box(s2, 0.7, 2.3, 4.3, 2.2, "Frontend", ["HTML/CSS/Bootstrap 5", "Camera access (Web API)", "Auto-login face modal"], (255,153,51))
add_box(s2, 5.2, 2.3, 4.3, 2.2, "Backend (Flask)", ["YOLO inference", "Expert System rules", "Face ID endpoints"], (0,153,153))
add_bullets(s2, 0.7, 4.8, 8.8, 2.0, "Storage", ["Uploads & results: static/", "History: static/results/history.json", "Face embeddings: static/faces.json"])

s3 = prs.slides.add_slide(prs.slide_layouts[6]); set_bg(s3, (15,15,15))
add_title(s3, "Key Features")
add_bullets(s3, 0.7, 2.0, 9.0, 3.5, "Highlights", [
    "Face Login: Haar Cascade (frontal + profile flip), 128-d embedding, cosine ≥ 0.85",
    "Skin Analysis: YOLO detects Acne, Blackheads, Dark Spots, Dry, Pores, Eyebags, Oily, Redness, Whiteheads, Wrinkles",
    "Expert System: forward-chaining rules + base routine (Cleanser, Sunscreen)",
    "Live Stream: overlay boxes, tracking & periodic re-detect",
    "History: auto-saved entries with summary status"
])

s4 = prs.slides.add_slide(prs.slide_layouts[6]); set_bg(s4, (15,15,15))
add_title(s4, "AI Pipeline")
add_pipeline(s4, ["Upload/Camera", "YOLO Predict", "Aggregate Labels", "Expert Rules", "Recommendations", "Save & Render"])

s5 = prs.slides.add_slide(prs.slide_layouts[6]); set_bg(s5, (15,15,15))
add_title(s5, "Expert System Logic")
add_box(s5, 0.7, 2.2, 4.3, 3.2, "Detection-driven", [
    "Acne → Spot Treatment + BHA Toner",
    "Comedones → Double Cleansing + Niacinamide",
    "Dark Spots → Vitamin C + Sunscreen",
    "Redness/Sensitive → Soothing + Gentle Cleanser"], (255,153,51))
add_box(s5, 5.2, 2.2, 4.3, 3.2, "Questionnaire Hints", [
    "viscosity: oily hint",
    "dry: dry-skin hint",
    "sensitive: redness hint",
    "comedones: rekomendasi meski deteksi nol"], (0,153,153))
add_bullets(s5, 0.7, 5.6, 8.8, 1.6, "Routine Assembly", ["Always add Cleanser + Sunscreen", "Combine specific steps from rules"])

s6 = prs.slides.add_slide(prs.slide_layouts[6]); set_bg(s6, (15,15,15))
add_title(s6, "Face Recognition Design")
add_bullets(s6, 0.7, 2.0, 9.0, 3.5, "Method", [
    "Detection: Haar frontal + profile; flip horizontal for right profile",
    "Preprocess: grayscale, ROI crop, resize 112×112, histogram equalization",
    "Features: 64-bin intensity + 64-bin Sobel magnitude → 128-d normalized",
    "Enroll: 3 captures (front/left/right), average normalized embedding",
    "Match: cosine similarity vs stored embedding; threshold 0.85"
])

s7 = prs.slides.add_slide(prs.slide_layouts[6]); set_bg(s7, (15,15,15))
add_title(s7, "Model & Parameters")
add_bullets(s7, 0.7, 2.0, 9.0, 3.5, "Settings", [
    "YOLO conf: 0.15",
    "Similarity threshold: 0.85",
    "Cascade scaleFactor: 1.1, minNeighbors: 3–5",
    "History summary: counts → Status (Sehat/Perawatan/Perlu Tindakan)"
])

s8 = prs.slides.add_slide(prs.slide_layouts[6]); set_bg(s8, (15,15,15))
add_title(s8, "User Flow")
add_bullets(s8, 0.7, 2.0, 9.0, 3.5, "Steps", [
    "Register → auto-enroll face (modal, 3 captures)",
    "Login → auto-capture, JSON mode, redirect on success",
    "Patient page → upload/camera/live → analyze",
    "Results → boxes, metrics, routine, lifestyle form",
    "Records → history list & detail"
])

s9 = prs.slides.add_slide(prs.slide_layouts[6]); set_bg(s9, (15,15,15))
add_title(s9, "Security & Privacy")
add_bullets(s9, 0.7, 2.0, 9.0, 3.0, "Notes", [
    "Local-only storage for embeddings and history",
    "No cloud upload of face data",
    "Session-based access control"
])

s10 = prs.slides.add_slide(prs.slide_layouts[6]); set_bg(s10, (15,15,15))
add_title(s10, "Future Work")
add_bullets(s10, 0.7, 2.0, 9.0, 3.5, "Roadmap", [
    "Replace Haar with MediaPipe for robust detection",
    "Switch embedding to ArcFace/InsightFace",
    "Calibrate thresholds per user",
    "Expand questionnaire-driven personalization"
])

s11 = prs.slides.add_slide(prs.slide_layouts[6]); set_bg(s11, (15,15,15))
add_title(s11, "Thank You", "Nakama Skin AI")

prs.save(r"d:\AI_project_finall\Nakama_Skin_AI.pptx")