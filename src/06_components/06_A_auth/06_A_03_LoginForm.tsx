import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { Bot, ChevronRight, Eye, EyeOff, Fingerprint, Mail, Apple } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Logo } from '../06_B_common';
import { login } from '../../03_services/03_A_authService';
import { authStore } from '../../04_store/04_A_authStore';
import { usePasswordVisibility } from '../../05_hooks/05_A_usePasswordVisibility';
import type { LoginFormValues } from '../../02_types/02_A_auth';
import { AuthInput } from './06_A_01_AuthInput';
import { SocialButton } from './06_A_04_SocialButton';

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  rememberMe: z.boolean(),
});

interface LoginFormProps {
  onLoginSuccess: () => void;
}

export function LoginForm({ onLoginSuccess }: LoginFormProps) {
  const [serverMessage, setServerMessage] = useState('');
  const { inputType, isPasswordVisible, togglePasswordVisibility } = usePasswordVisibility();

  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
  } = useForm<LoginFormValues>({
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: LoginFormValues) {
    setServerMessage('');
    await login(values);
    authStore.setLastLogin(values);
    setServerMessage('Authenticated. Dashboard handoff is ready.');
    setTimeout(() => {
      onLoginSuccess();
    }, 650);
  }

  return (
    <motion.section
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.7, ease: 'easeOut' }}
      className="w-full max-w-[460px] rounded-2xl border border-slate-200 bg-white p-6 shadow-premium sm:p-8 lg:p-10"
      aria-labelledby="login-title"
    >
      <Logo compact className="mb-9" />

      <div className="mb-8">
        <h1 id="login-title" className="text-3xl font-extrabold tracking-normal text-ink">
          Welcome Back
        </h1>
        <p className="mt-3 text-base font-medium leading-7 text-slate-500">
          Sign in to your facility management account
        </p>
      </div>

      <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
        <AuthInput
          id="email"
          label="Email Address"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          icon={<Mail className="h-5 w-5" aria-hidden="true" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <AuthInput
          id="password"
          label="Password"
          type={inputType}
          autoComplete="current-password"
          placeholder="Enter your password"
          icon={<Eye className="h-5 w-5" aria-hidden="true" />}
          error={errors.password?.message}
          rightElement={
            <button
              type="button"
              onClick={togglePasswordVisibility}
              className="rounded-md p-1 text-slate-400 transition hover:text-blue-600"
              aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
            >
              {isPasswordVisible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          }
          {...register('password')}
        />

        <div className="flex items-center justify-between gap-4 text-sm">
          <label className="flex items-center gap-3 font-medium text-slate-600">
            <input
              type="checkbox"
              className="h-5 w-5 rounded border-slate-300 text-primary focus:ring-primary"
              {...register('rememberMe')}
            />
            Remember me
          </label>
          <a href="#forgot-password" className="font-bold text-blue-600 transition hover:text-blue-700">
            Forgot Password?
          </a>
        </div>

        <Button type="submit" className="w-full text-base" isLoading={isSubmitting}>
          Login to Dashboard
        </Button>
      </form>

      {serverMessage ? (
        <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700" role="status">
          {serverMessage}
        </p>
      ) : null}

      <div className="my-7 flex items-center gap-4 text-sm font-medium text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        or continue with
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SocialButton icon={<GoogleMark />} label="Google" />
        <SocialButton icon={<MicrosoftMark />} label="Microsoft" />
        <SocialButton icon={<Apple className="h-5 w-5 fill-black text-black" aria-hidden="true" />} label="Apple" />
      </div>

      <div className="mt-5 space-y-3">
        <button
          type="button"
          className="flex min-h-12 w-full items-center justify-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
        >
          <Fingerprint className="h-5 w-5 text-blue-500" aria-hidden="true" />
          Sign in with Face ID
        </button>

        <button
          type="button"
          className="flex min-h-14 w-full items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 text-left transition hover:border-blue-200 hover:bg-blue-50"
        >
          <span className="grid h-9 w-9 place-items-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600">
            <Bot className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold text-slate-500">Need help?</span>
            <span className="block text-sm font-extrabold text-slate-800">Ask AI Assistant</span>
          </span>
          <ChevronRight className="h-5 w-5 text-slate-400" aria-hidden="true" />
        </button>
      </div>
    </motion.section>
  );
}

function GoogleMark() {
  return (
    <span className="relative h-5 w-5 rounded-full" aria-hidden="true">
      <span className="absolute inset-0 rounded-full border-[5px] border-[#4285F4] border-l-[#FBBC05] border-t-[#EA4335]" />
      <span className="absolute bottom-0 left-0 h-2.5 w-2.5 rounded-bl-full border-b-[5px] border-l-[5px] border-[#34A853]" />
      <span className="absolute right-0 top-2 h-1.5 w-2.5 bg-[#4285F4]" />
    </span>
  );
}

function MicrosoftMark() {
  return (
    <span className="grid h-5 w-5 grid-cols-2 gap-0.5" aria-hidden="true">
      <span className="bg-[#F25022]" />
      <span className="bg-[#7FBA00]" />
      <span className="bg-[#00A4EF]" />
      <span className="bg-[#FFB900]" />
    </span>
  );
}
