import { motion } from "framer-motion";
import { ArrowRight, GraduationCap, MapPin, BookOpen, User } from "lucide-react";
import StudentForm from "../components/StudentForm";

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-zinc-900 font-sans selection:bg-zinc-900 selection:text-white">
      {/* Navbar */}
      <nav className="fixed top-0 w-full bg-white/80 backdrop-blur-md z-50 border-b border-zinc-100">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-zinc-900 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight">NextStep.</span>
          </div>
          <a
            href="#form-section"
            className="text-sm font-medium text-zinc-600 hover:text-zinc-900 transition-colors"
          >
            Register
          </a>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-40 pb-20 px-6 max-w-5xl mx-auto flex flex-col items-start">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-3 py-1 bg-zinc-100 text-zinc-600 text-xs font-medium uppercase tracking-widest mb-8"
        >
          <span className="w-1.5 h-1.5 bg-zinc-900 animate-pulse" />
          Kerala +2 Passed Students
        </motion.div>
        
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-6xl md:text-8xl font-medium tracking-tighter text-zinc-900 mb-6 leading-[0.9]"
        >
          Find your <br /> next step.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-lg md:text-xl text-zinc-500 max-w-xl mb-10 font-light"
        >
          Discover the best colleges, courses, and career paths tailored to your stream. Join thousands of students planning their future.
        </motion.p>

        <motion.a
          href="#form-section"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="inline-flex items-center justify-center gap-2 bg-zinc-900 text-white px-8 py-4 font-medium text-sm hover:bg-zinc-800 transition-all"
        >
          Start Application <ArrowRight className="w-4 h-4" />
        </motion.a>
      </section>

      {/* Interactive Journey Section */}
      <section className="py-24 bg-zinc-50 border-y border-zinc-100">
        <div className="max-w-5xl mx-auto px-6">
          <div className="mb-16">
            <h2 className="text-3xl font-medium tracking-tight text-zinc-900 mb-2">How it works</h2>
            <p className="text-zinc-500 font-light">Three simple steps to find your dream course.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            {[
              {
                icon: User,
                title: "01. Tell us about yourself",
                desc: "Share your +2 stream and basic details so we can understand your background."
              },
              {
                icon: BookOpen,
                title: "02. Share your interests",
                desc: "Let us know what courses and cities you prefer for your higher studies."
              },
              {
                icon: MapPin,
                title: "03. Get guided",
                desc: "Our experts will help you find the best colleges matching your profile."
              }
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex flex-col items-start"
              >
                <div className="w-12 h-12 bg-white border border-zinc-200 flex items-center justify-center mb-6">
                  <feature.icon className="w-5 h-5 text-zinc-900" />
                </div>
                <h3 className="text-lg font-medium text-zinc-900 mb-3">{feature.title}</h3>
                <p className="text-zinc-500 font-light leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Form Section */}
      <section id="form-section" className="py-32 px-6 max-w-3xl mx-auto">
        <div className="mb-12">
          <h2 className="text-3xl font-medium tracking-tight text-zinc-900 mb-2">Application Form</h2>
          <p className="text-zinc-500 font-light">Enter your details to get started. It takes less than 2 minutes.</p>
        </div>
        
        <div className="bg-white border border-zinc-200 p-6 md:p-10">
          <StudentForm />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-100 py-12 text-center">
        <div className="flex items-center justify-center gap-2 mb-4">
          <GraduationCap className="w-5 h-5 text-zinc-400" />
          <span className="font-bold text-lg text-zinc-900 tracking-tight">NextStep.</span>
        </div>
        <p className="text-zinc-400 text-sm font-light">© {new Date().getFullYear()} NextStep Kerala. All rights reserved.</p>
      </footer>
    </div>
  );
}
