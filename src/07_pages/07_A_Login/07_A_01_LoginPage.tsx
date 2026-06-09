import { motion } from 'framer-motion';
import { BuildingScene, LoginForm } from '../../06_components/06_A_auth';
import { Logo } from '../../06_components/06_B_common';

interface LoginPageProps {
  onLoginSuccess: () => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  return (
    <main className="min-h-screen overflow-hidden bg-[#EDEEF1] text-ink">
      <div className="grid min-h-screen grid-cols-1 xl:grid-cols-[65fr_35fr]">
        <section className="relative hidden min-h-[640px] overflow-hidden bg-[radial-gradient(circle_at_45%_35%,rgba(59,130,246,0.06),transparent_40%),linear-gradient(180deg,#EDEEF1_0%,#E9EAED_100%)] px-8 py-8 md:block xl:min-h-[720px]">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.03)_1px,transparent_1px)] bg-[size:52px_52px] opacity-30" />
          <div className="relative z-10">
            <Logo />
            <BuildingScene />
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.55 }}
              className="mx-auto -mt-16 max-w-5xl rounded-2xl border border-white/55 bg-slate-700/55 px-8 py-7 text-center text-white shadow-premium backdrop-blur-xl"
            >
              <h2 className="text-2xl font-extrabold tracking-normal sm:text-3xl">
                Connected Buildings. Smarter Decisions
              </h2>
              <p className="mt-3 text-base font-medium text-white/85 sm:text-lg">
                Monitor, automate, and optimize your building systems in one place.
              </p>
            </motion.div>
          </div>
        </section>

        <section className="flex min-h-screen items-center justify-center px-5 py-8 sm:px-8 md:min-h-[640px] xl:min-h-screen">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_70%_15%,rgba(59,130,246,0.08),transparent_30%)] lg:hidden" />
          <div className="w-full">
            <div className="mb-8 block lg:hidden">
              <Logo />
            </div>
            <LoginForm onLoginSuccess={onLoginSuccess} />
          </div>
        </section>
      </div>
    </main>
  );
}
