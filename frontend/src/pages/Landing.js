import { Link } from "react-router-dom";
import { ArrowRight, SparkleIcon, ChartLineUp, Lightning } from "@phosphor-icons/react";
import { useAuth } from "../context/AuthContext";

const Landing = () => {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-[#050505] text-white relative overflow-hidden" data-testid="landing-page">
      <div className="absolute inset-0 bg-grid opacity-40 pointer-events-none" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-[#3377FF]/15 blur-[120px] rounded-full pointer-events-none" />

      <header className="relative z-10 max-w-[1200px] mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-md bg-gradient-to-br from-[#3377FF] to-[#8855FF] grid place-items-center">
            <SparkleIcon size={18} weight="fill" />
          </div>
          <span className="font-display text-lg font-bold">AdScope</span>
        </div>
        <div className="flex items-center gap-3">
          {user ? (
            <Link
              to="/dashboard"
              className="bg-white text-black px-4 py-2 rounded-md text-sm font-medium hover:bg-[#E0E0E0] transition-colors"
              data-testid="goto-dashboard-btn"
            >
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="text-sm text-[#8B8B93] hover:text-white" data-testid="login-link">
                Sign in
              </Link>
              <Link
                to="/register"
                className="bg-white text-black px-4 py-2 rounded-md text-sm font-medium hover:bg-[#E0E0E0] transition-colors"
                data-testid="get-started-btn"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </header>

      <main className="relative z-10 max-w-[1100px] mx-auto px-6 pt-20 pb-24 text-left">
        <div className="inline-flex items-center gap-2 border border-[#1F1F22] bg-[#0F0F11] px-3 py-1 rounded-full text-xs text-[#8B8B93] mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00C566]" />
          AI-Powered • Claude Sonnet 4.5
        </div>
        <h1 className="font-display font-bold tracking-tight text-4xl sm:text-5xl lg:text-6xl leading-[1.05] max-w-3xl">
          Analyze ad performance.{" "}
          <span className="text-[#8B8B93]">Get optimization plans</span> written by AI.
        </h1>
        <p className="mt-6 text-base text-[#8B8B93] max-w-xl">
          Upload your Facebook, Google, and TikTok campaigns. AdScope computes CTR, CPC, CPA, and
          ROAS, then generates a written audit with prioritized actions.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            to={user ? "/dashboard" : "/register"}
            data-testid="hero-cta"
            className="group bg-[#3377FF] hover:bg-[#5588FF] text-white px-5 py-3 rounded-md text-sm font-medium flex items-center gap-2 transition-colors shadow-[0_0_40px_-12px_rgba(51,119,255,0.8)]"
          >
            Start free analysis
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            to="/login"
            className="border border-[#1F1F22] hover:border-[#3377FF] px-5 py-3 rounded-md text-sm transition-colors"
            data-testid="hero-secondary"
          >
            Sign in
          </Link>
        </div>

        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { icon: ChartLineUp, title: "Unified KPIs", body: "CTR, CPC, CPA, ROAS aggregated across platforms in seconds." },
            { icon: SparkleIcon, title: "AI Audit", body: "Claude Sonnet 4.5 reviews each campaign, flags losers, suggests fixes." },
            { icon: Lightning, title: "Action Items", body: "Prioritized P0/P1/P2 to-dos. Export as PDF for your team." },
          ].map((f) => (
            <div
              key={f.title}
              className="border border-[#1F1F22] bg-[#0F0F11] p-6 rounded-md hover:border-[#3377FF] transition-colors"
            >
              <f.icon size={22} weight="duotone" className="text-[#3377FF] mb-4" />
              <div className="font-display font-bold text-lg">{f.title}</div>
              <div className="text-sm text-[#8B8B93] mt-1">{f.body}</div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Landing;
