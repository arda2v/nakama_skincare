import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* NAVBAR */}
      <nav className="sticky top-0 z-50 py-3 bg-white/55 backdrop-blur-md border-b border-white/35">
        <div className="container mx-auto px-5 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex flex-col">
              <span className="font-bold text-gray-900 leading-none">Nakama Skin AI</span>
              <span className="text-gray-500 text-xs">Dermatology Intelligence</span>
            </div>
          </Link>
          
          <div className="hidden md:flex gap-6 items-center">
            <Link href="/" className="text-[var(--color-teal-primary)] font-medium"><i className="fas fa-house mr-2"></i>Home</Link>
            <Link href="#features" className="text-gray-700 hover:text-[var(--color-teal-primary)] transition-colors"><i className="fas fa-star mr-2"></i>Features</Link>
            <Link href="/patient" className="text-gray-700 hover:text-[var(--color-teal-primary)] transition-colors"><i className="fas fa-camera mr-2"></i>Scan Skin</Link>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/login" className="px-4 py-2 border border-gray-200 rounded-full text-gray-700 hover:bg-gray-50 transition-colors bg-white">
              Login
            </Link>
            <Link href="/patient" className="px-5 py-2 bg-[var(--color-teal-primary)] text-white rounded-full hover:bg-[var(--color-teal-hover)] transition-colors">
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="container mx-auto px-5 pt-16 pb-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-block bg-[var(--color-teal-light)] text-[var(--color-teal-primary)] px-4 py-2 rounded-full mb-6 font-medium">
              <i className="fas fa-bolt mr-2"></i>AI-Powered Skin Analysis
            </span>
            <h1 className="text-5xl lg:text-7xl font-bold text-gray-900 leading-tight mb-6">
              Your Skin's <br /> <span className="text-[var(--color-teal-primary)]">Digital Expert</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-lg">
              Advanced deep learning technology delivers clinical-grade skin analysis in seconds, giving you personalized insights for healthier skin.
            </p>
            <div className="flex gap-4">
              <Link href="/patient" className="px-8 py-4 bg-[var(--color-teal-primary)] text-white rounded-xl shadow-teal hover:bg-[var(--color-teal-hover)] transition-all flex items-center">
                <i className="fas fa-camera mr-2"></i>Start Analysis
              </Link>
              <button className="px-8 py-4 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 transition-colors">
                Learn More
              </button>
            </div>
          </div>
          
          <div className="relative">
            <div className="hero-blob"></div>
            <div className="bg-white-glass rounded-[2rem] p-6 shadow-xl relative z-10 border border-white/40">
              <div className="w-full h-[420px] rounded-2xl overflow-hidden">
                <img src={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/static/img/team.jpg`} className="w-full h-full object-cover" alt="Hero" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section id="features" className="bg-gray-50 py-20">
        <div className="container mx-auto px-5">
          <div className="text-center mb-16">
            <span className="inline-block bg-white border border-gray-200 text-gray-500 px-4 py-1.5 rounded-full mb-4 text-sm font-medium">Advanced Technology</span>
            <h2 className="text-4xl font-bold mb-4">Comprehensive Analysis</h2>
            <p className="text-gray-500 text-lg">Focused features: Skin Problem Detection, Deep Learning, and Face Mapping</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white rounded-3xl p-8 shadow-sm hover-up text-center border border-gray-100">
              <div className="w-16 h-16 bg-[var(--color-teal-light)] text-[var(--color-teal-primary)] rounded-2xl flex items-center justify-center text-2xl mx-auto mb-6">
                <i className="fas fa-magnifying-glass"></i>
              </div>
              <h6 className="text-xl font-bold mb-3">Skin Problem Detection</h6>
              <p className="text-gray-500">Detects skin conditions such as acne, dark spots, and comedones</p>
            </div>
            
            <div className="bg-white rounded-3xl p-8 shadow-sm hover-up text-center border border-gray-100">
              <div className="w-16 h-16 bg-[var(--color-teal-light)] text-[var(--color-teal-primary)] rounded-2xl flex items-center justify-center text-2xl mx-auto mb-6">
                <i className="fas fa-brain"></i>
              </div>
              <h6 className="text-xl font-bold mb-3">Deep Learning</h6>
              <p className="text-gray-500">YOLO model plus expert system for accurate classification</p>
            </div>

            <div className="bg-white rounded-3xl p-8 shadow-sm hover-up text-center border border-gray-100">
              <div className="w-16 h-16 bg-[var(--color-teal-light)] text-[var(--color-teal-primary)] rounded-2xl flex items-center justify-center text-2xl mx-auto mb-6">
                <i className="fas fa-camera-retro"></i>
              </div>
              <h6 className="text-xl font-bold mb-3">Face Mapping</h6>
              <p className="text-gray-500">Per-area face analysis for precise recommendations</p>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-20">
        <div className="container mx-auto px-5">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-gray-500 text-lg">Three simple steps to healthier skin</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="how-step">
              <div className="step-num">01</div>
              <div className="absolute inset-0 p-8 flex flex-col justify-center">
                <h5 className="text-2xl font-bold mb-2">Upload Image</h5>
                <p className="text-gray-500">Take a clear photo of your face in good lighting</p>
              </div>
            </div>
            <div className="how-step">
              <div className="step-num">02</div>
              <div className="absolute inset-0 p-8 flex flex-col justify-center">
                <h5 className="text-2xl font-bold mb-2">AI Analysis</h5>
                <p className="text-gray-500">Our deep learning model examines your skin in detail</p>
              </div>
            </div>
            <div className="how-step">
              <div className="step-num">03</div>
              <div className="absolute inset-0 p-8 flex flex-col justify-center">
                <h5 className="text-2xl font-bold mb-2">Get Results</h5>
                <p className="text-gray-500">Receive personalized recommendations and insights</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-5 pb-20">
        <div className="bg-[var(--color-dark-blue)] rounded-[2.5rem] p-16 text-center text-white">
          <h2 className="text-4xl font-bold mb-6">Ready to Transform Your Skincare?</h2>
          <p className="text-xl text-white/75 mb-10 max-w-2xl mx-auto">Join thousands of users who trust Nakama Skin AI for professional-grade skin analysis</p>
          <Link href="/patient" className="inline-block bg-white text-[var(--color-dark-blue)] font-bold px-10 py-4 rounded-xl hover:bg-gray-100 transition-colors">
            Get Started Free
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[var(--color-dark-blue)] py-8 text-center text-white border-t border-white/10">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-8 h-8 bg-[var(--color-teal-primary)] rounded-lg flex items-center justify-center">
            <i className="fas fa-sparkles"></i>
          </div>
          <span className="font-bold text-xl">Nakama Skin AI</span>
        </div>
        <p className="text-white/50 text-sm">© 2026 Nakama Skin AI. Empowering healthier skin through AI.</p>
      </footer>
    </div>
  );
}
