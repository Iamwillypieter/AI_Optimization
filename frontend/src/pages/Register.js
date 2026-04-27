import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";
import { SparkleIcon, ArrowRight } from "@phosphor-icons/react";

const Register = () => {
  const { register } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await register(name, email, password);
      toast.success("Account created");
      nav("/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Registration failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] grid md:grid-cols-2" data-testid="register-page">
      <div className="hidden md:block relative overflow-hidden border-r border-[#1F1F22]">
        <img
          src="https://images.pexels.com/photos/29333569/pexels-photo-29333569.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/60 to-transparent" />
        <div className="relative z-10 h-full flex flex-col justify-between p-10">
          <Link to="/" className="flex items-center gap-2 text-white" data-testid="brand-link">
            <div className="w-7 h-7 rounded-md bg-gradient-to-br from-[#3377FF] to-[#8855FF] grid place-items-center">
              <SparkleIcon size={16} weight="fill" />
            </div>
            <span className="font-display font-bold">AdScope</span>
          </Link>
          <div className="text-white">
            <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-tight max-w-md">
              Stop guessing. Start optimizing.
            </h2>
            <p className="mt-3 text-sm text-[#8B8B93] max-w-md">
              Create your free account and run your first AI campaign audit in under a minute.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-12">
        <form onSubmit={submit} className="w-full max-w-md" data-testid="register-form">
          <div className="md:hidden flex items-center gap-2 mb-8">
            <div className="w-7 h-7 rounded-md bg-gradient-to-br from-[#3377FF] to-[#8855FF] grid place-items-center">
              <SparkleIcon size={16} weight="fill" />
            </div>
            <span className="font-display font-bold text-white">AdScope</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-white">Create account</h1>
          <p className="text-sm text-[#8B8B93] mt-2">Free. No credit card required.</p>

          <div className="mt-8 space-y-4">
            <div>
              <label className="text-xs text-[#8B8B93] block mb-2">Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                data-testid="register-name-input"
                className="w-full bg-[#050505] border border-[#1F1F22] focus:border-[#3377FF] focus:ring-1 focus:ring-[#3377FF] outline-none rounded-md px-3 h-10 text-sm text-white"
                placeholder="Jane Marketer"
              />
            </div>
            <div>
              <label className="text-xs text-[#8B8B93] block mb-2">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="register-email-input"
                className="w-full bg-[#050505] border border-[#1F1F22] focus:border-[#3377FF] focus:ring-1 focus:ring-[#3377FF] outline-none rounded-md px-3 h-10 text-sm text-white"
                placeholder="you@company.com"
              />
            </div>
            <div>
              <label className="text-xs text-[#8B8B93] block mb-2">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                data-testid="register-password-input"
                className="w-full bg-[#050505] border border-[#1F1F22] focus:border-[#3377FF] focus:ring-1 focus:ring-[#3377FF] outline-none rounded-md px-3 h-10 text-sm text-white"
                placeholder="At least 6 characters"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              data-testid="register-submit-btn"
              className="w-full h-10 bg-white text-black font-medium rounded-md hover:bg-[#E0E0E0] transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {busy ? "Creating..." : (<>Create account <ArrowRight size={16} /></>)}
            </button>
          </div>

          <p className="text-sm text-[#8B8B93] mt-6">
            Already have an account?{" "}
            <Link to="/login" className="text-[#3377FF] hover:text-[#5588FF]" data-testid="goto-login">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Register;
