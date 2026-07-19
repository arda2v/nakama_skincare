"use client";

import { useState } from 'react';

type QuestionItem = {
  id: string;
  question: string;
  icon: string;
  options: { label: string; value: string }[];
  condition?: (problems: any) => boolean;
};

const QUESTIONS: QuestionItem[] = [
  {
    id: "viscosity_detail",
    question: "Kondisi minyak saat bangun tidur",
    icon: "fa-oil-can",
    options: [
      { label: "Cair & mengkilap", value: "fluid" },
      { label: "Kental & lengket", value: "waxy" },
      { label: "Kering / kesat", value: "dry" }
    ],
    condition: (p) => p['Oily-Skin'] || p['Acne'] || p['Whiteheads'] || p['Blackheads'] || !p['Dry-Skin']
  },
  {
    id: "acne_trigger",
    question: "Kapan jerawat paling parah?",
    icon: "fa-bacteria",
    options: [
      { label: "Menjelang haid / stres", value: "hormonal" },
      { label: "Setelah makeup / panas", value: "bacteria" },
      { label: "Muncul terus tiap hari", value: "chronic" }
    ],
    condition: (p) => !!(p['Acne'] || p['Whiteheads'] || p['Blackheads'])
  },
  {
    id: "skin_type",
    question: "Tipe kulit saat ini",
    icon: "fa-feather",
    options: [
      { label: "Normal", value: "normal" },
      { label: "Berminyak", value: "oily" },
      { label: "Kering", value: "dry" },
      { label: "Kombinasi", value: "combination" },
      { label: "Sensitif", value: "sensitive" }
    ],
    condition: (p) => !p['Oily-Skin'] && !p['Dry-Skin']
  },
  {
    id: "sun_exposure",
    question: "Paparan matahari tanpa pelindung",
    icon: "fa-sun",
    options: [
      { label: "Jarang (< 30 menit/hari)", value: "low" },
      { label: "Cukup sering (≈ 1–2 jam/hari)", value: "medium" },
      { label: "Sangat sering / kerja outdoor", value: "high" }
    ]
  },
  {
    id: "sunscreen_reapply",
    question: "Kebiasaan re-apply sunscreen",
    icon: "fa-shield-halved",
    options: [
      { label: "Tidak pernah", value: "never" },
      { label: "Kadang-kadang", value: "sometimes" },
      { label: "Rutin tiap ~3 jam", value: "regular" }
    ]
  },
  {
    id: "diet_sugar_dairy",
    question: "Konsumsi gula/susu harian",
    icon: "fa-utensils",
    options: [
      { label: "Rendah", value: "low" },
      { label: "Sedang", value: "medium" },
      { label: "Tinggi", value: "high" }
    ],
    condition: (p) => !!(p['Acne'] || p['Whiteheads'] || p['Blackheads'])
  },
  {
    id: "makeup_frequency",
    question: "Frekuensi pakai makeup berat",
    icon: "fa-paint-brush",
    options: [
      { label: "Tidak pakai", value: "none" },
      { label: "Jarang", value: "rare" },
      { label: "Sering", value: "often" },
      { label: "Tiap hari", value: "daily" }
    ],
    condition: (p) => !!(p['Acne'] || p['Whiteheads'] || p['Blackheads'])
  },
  {
    id: "sleep_quality",
    question: "Kualitas tidur",
    icon: "fa-bed",
    options: [
      { label: "Baik", value: "good" },
      { label: "Sedang", value: "medium" },
      { label: "Buruk", value: "poor" }
    ]
  },
  {
    id: "water_intake",
    question: "Asupan air minum per hari",
    icon: "fa-tint",
    options: [
      { label: "Rendah (< 1L)", value: "low" },
      { label: "Sedang (~1–2L)", value: "medium" },
      { label: "Tinggi (> 2L)", value: "high" }
    ]
  },
  {
    id: "exercise_level",
    question: "Aktivitas fisik mingguan",
    icon: "fa-dumbbell",
    options: [
      { label: "Rendah (< 1x/minggu)", value: "low" },
      { label: "Sedang (2–3x/minggu)", value: "medium" },
      { label: "Tinggi (≥4x/minggu)", value: "high" }
    ]
  },
  {
    id: "smoking",
    question: "Kebiasaan merokok",
    icon: "fa-smoking",
    options: [
      { label: "Tidak merokok", value: "none" },
      { label: "Kadang-kadang", value: "occasionally" },
      { label: "Setiap hari", value: "daily" }
    ]
  },
  {
    id: "alcohol",
    question: "Konsumsi alkohol",
    icon: "fa-wine-glass",
    options: [
      { label: "Tidak minum", value: "none" },
      { label: "Kadang-kadang", value: "occasionally" },
      { label: "Sering", value: "frequent" }
    ]
  },
  {
    id: "exfoliation_freq",
    question: "Frekuensi eksfoliasi (AHA/BHA)",
    icon: "fa-soap",
    options: [
      { label: "Tidak pernah", value: "none" },
      { label: "1x/minggu", value: "weekly" },
      { label: "2–3x/minggu", value: "twice" },
      { label: "Setiap hari", value: "daily" }
    ],
    condition: (p) => !!(p['Acne'] || p['Whiteheads'] || p['Blackheads'])
  },
  {
    id: "sensitive",
    question: "Kulit sensitif?",
    icon: "fa-heart",
    options: [
      { label: "Ya, sering iritasi", value: "yes" },
      { label: "Tidak", value: "no" },
      { label: "Kurang yakin", value: "unsure" }
    ]
  }
];

interface Props {
  problems: Record<string, number>;
  onClose: () => void;
  onSubmit: (answers: Record<string, string>) => void;
}

export default function QuestionnaireModal({ problems, onClose, onSubmit }: Props) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  
  // Filter questions based on conditions
  const activeQuestions = QUESTIONS.filter(q => !q.condition || q.condition(problems));

  const handleSelect = (qId: string, value: string) => {
    setAnswers(prev => ({ ...prev, [qId]: value }));
  };

  const handleSubmit = () => {
    // Fill default values for unanswered questions
    const finalAnswers: Record<string, string> = { ...answers };
    activeQuestions.forEach(q => {
      if (!finalAnswers[q.id]) {
        finalAnswers[q.id] = q.options[0].value;
      }
    });
    onSubmit(finalAnswers);
  };

  return (
    <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-300">
      <div className="bg-white rounded-[2rem] w-full max-w-2xl shadow-2xl flex flex-col max-h-full overflow-hidden border border-white">
        
        {/* Header */}
        <div className="px-8 py-6 border-b border-gray-100 flex justify-between items-center bg-white/50 sticky top-0 z-10">
          <div>
            <h3 className="text-2xl font-bold text-gray-900">Lifestyle Feedback</h3>
            <p className="text-sm text-gray-500 mt-1">Bantu AI menyempurnakan rekomendasinya untukmu.</p>
          </div>
          <button onClick={onClose} className="w-10 h-10 bg-gray-100 text-gray-500 hover:text-gray-900 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors">
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* Body */}
        <div className="px-8 py-6 overflow-y-auto custom-scrollbar flex-1 bg-gray-50/30">
          <div className="space-y-6">
            {activeQuestions.map(q => (
              <div key={q.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center mb-4">
                  <div className="w-10 h-10 bg-[var(--color-teal-light)] text-[var(--color-teal-primary)] rounded-xl flex items-center justify-center mr-3 shadow-inner">
                    <i className={`fas ${q.icon}`}></i>
                  </div>
                  <h4 className="font-semibold text-gray-800">{q.question}</h4>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {q.options.map(opt => {
                    const isSelected = answers[q.id] === opt.value;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => handleSelect(q.id, opt.value)}
                        className={`px-4 py-3 text-sm font-medium rounded-xl border transition-all duration-200 text-left ${
                          isSelected 
                            ? 'bg-[var(--color-teal-primary)] border-[var(--color-teal-primary)] text-white shadow-md shadow-teal-500/20 scale-[1.02]' 
                            : 'bg-white border-gray-200 text-gray-600 hover:border-[var(--color-teal-primary)] hover:bg-[var(--color-teal-light)] hover:text-[var(--color-teal-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 py-5 border-t border-gray-100 bg-white flex justify-end gap-3 sticky bottom-0">
          <button onClick={onClose} className="px-6 py-2.5 bg-gray-100 text-gray-600 font-medium rounded-full hover:bg-gray-200 transition-colors">
            Lewati
          </button>
          <button onClick={handleSubmit} className="px-8 py-2.5 bg-[var(--color-dark-blue)] text-white font-bold rounded-full shadow-lg hover:bg-gray-900 transition-transform active:scale-95 flex items-center">
            <i className="fas fa-magic mr-2"></i> Refine Results
          </button>
        </div>

      </div>
    </div>
  );
}
