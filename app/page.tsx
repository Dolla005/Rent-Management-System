import Link from "next/link";
import { Building2, CheckCircle, Bell, Receipt, TrendingUp, Shield } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-blue-500 flex items-center justify-center">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <span className="text-white font-bold text-lg">RentMan</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-slate-300 hover:text-white text-sm font-medium transition-colors">Log in</Link>
          <Link href="/register" className="bg-blue-500 hover:bg-blue-400 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">Get started free</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="text-center px-6 pt-20 pb-24 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 rounded-full px-4 py-1.5 mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
          <span className="text-blue-300 text-sm font-medium">Built for landlords</span>
        </div>
        <h1 className="text-5xl md:text-6xl font-bold text-white leading-tight mb-6">
          Stop chasing rent.<br />
          <span className="text-blue-400">Start managing it.</span>
        </h1>
        <p className="text-slate-400 text-xl max-w-2xl mx-auto mb-10">
          Track payments, send M-Pesa requests, calculate late fees, and issue digital receipts — all in one place. No cash disputes. No missed payments.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/register" className="bg-blue-500 hover:bg-blue-400 text-white font-semibold px-8 py-3.5 rounded-xl transition-colors text-lg">Start for free</Link>
          <Link href="/login" className="border border-slate-600 hover:border-slate-400 text-slate-300 hover:text-white font-semibold px-8 py-3.5 rounded-xl transition-colors text-lg">Sign in</Link>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 pb-24 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { icon: CheckCircle, color: "text-green-400", bg: "bg-green-500/10", title: "Payment Tracking", desc: "Log every payment with date, method, and amount. See at a glance who has paid and who hasn't." },
            { icon: Bell, color: "text-yellow-400", bg: "bg-yellow-500/10", title: "M-Pesa Integration", desc: "Send an STK push directly to the tenant's phone. Payment confirmed automatically — no manual entry." },
            { icon: Receipt, color: "text-blue-400", bg: "bg-blue-500/10", title: "Digital Receipts", desc: "Every payment generates a numbered receipt. Proof on both sides, always." },
            { icon: TrendingUp, color: "text-purple-400", bg: "bg-purple-500/10", title: "Late Fee Calculation", desc: "Set your rules once — flat fee or percentage — and let the system calculate automatically." },
            { icon: Building2, color: "text-orange-400", bg: "bg-orange-500/10", title: "Multi-Property", desc: "Manage multiple properties and units from a single dashboard." },
            { icon: Shield, color: "text-red-400", bg: "bg-red-500/10", title: "Full Audit Trail", desc: "Every tenant has a complete payment history. No disputes, no memory lapses." },
          ].map(({ icon: Icon, color, bg, title, desc }) => (
            <div key={title} className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/8 transition-colors">
              <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center mb-4`}>
                <Icon className={`w-5 h-5 ${color}`} />
              </div>
              <h3 className="text-white font-semibold text-lg mb-2">{title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 pb-24 max-w-3xl mx-auto text-center">
        <div className="bg-blue-600/20 border border-blue-500/30 rounded-3xl p-12">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to take control of your rent?</h2>
          <p className="text-slate-400 mb-8">Join landlords who have stopped chasing payments and started managing them.</p>
          <Link href="/register" className="bg-blue-500 hover:bg-blue-400 text-white font-semibold px-10 py-4 rounded-xl transition-colors text-lg inline-block">Create your free account</Link>
        </div>
      </section>

      <footer className="text-center pb-8 text-slate-600 text-sm">© {new Date().getFullYear()} RentMan. All rights reserved.</footer>
    </div>
  );
}
