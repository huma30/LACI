import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogIn,
  Mail,
  MailCheck,
  RefreshCw,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { LACI_BRAND_LOGO } from '../../data/seedData';
import {
  mapFirebaseAuthErrorMessage,
  validatePasswordCredentials,
} from '../../utils/authHelpers';

type AuthMode = 'LOGIN' | 'REGISTER' | 'RESET';

export const AdminLoginPage: React.FC = () => {
  const {
    signIn,
    signInWithGoogle,
    registerWithPassword,
    sendPasswordReset,
    resendVerificationEmail,
    refreshVerificationStatus,
    signOut,
    closeLogin,
    currentUser,
    adminProfile,
    pendingVerificationEmail,
    authError,
  } = useAuth();

  const canReturnToActiveSession = Boolean(
    currentUser && currentUser.emailVerified && adminProfile?.isActive
  );

  const [mode, setMode] = useState<AuthMode>('LOGIN');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setLocalError(null);
    setInfoMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setInfoMessage(null);

    if (mode === 'RESET') {
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setLocalError('Masukkan alamat email yang valid.');
        return;
      }
      try {
        setIsSubmitting(true);
        await sendPasswordReset(email);
        setInfoMessage(`Tautan reset password telah dikirim ke ${email.trim()}.`);
      } catch (err) {
        setLocalError(mapFirebaseAuthErrorMessage(err));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const validationError =
      mode === 'REGISTER'
        ? validatePasswordCredentials(email, password, confirmPassword)
        : validatePasswordCredentials(email, password);

    if (validationError) {
      setLocalError(validationError);
      return;
    }

    if (mode === 'REGISTER' && !name.trim()) {
      setLocalError('Masukkan nama lengkap Anda.');
      return;
    }

    try {
      setIsSubmitting(true);
      if (mode === 'REGISTER') {
        await registerWithPassword(email, password, name);
        setInfoMessage(
          `Akun dibuat! Cek kotak masuk ${email.trim()} dan klik tautan verifikasi untuk melanjutkan.`
        );
      } else {
        await signIn(email, password);
      }
    } catch (err) {
      setLocalError(mapFirebaseAuthErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckVerification = async () => {
    setLocalError(null);
    setInfoMessage(null);
    try {
      setIsSubmitting(true);
      const verified = await refreshVerificationStatus();
      if (!verified) {
        setLocalError(
          'Email Anda belum terverifikasi. Klik tautan di inbox/spam email Anda lalu coba lagi.'
        );
      }
    } catch (err) {
      setLocalError(mapFirebaseAuthErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    setLocalError(null);
    try {
      setIsSubmitting(true);
      await resendVerificationEmail();
      setInfoMessage('Email verifikasi baru telah dikirim ulang.');
    } catch (err) {
      setLocalError(mapFirebaseAuthErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLocalError(null);
    setInfoMessage(null);
    try {
      setIsGoogleSubmitting(true);
      await signInWithGoogle();
    } catch (err) {
      setLocalError(mapFirebaseAuthErrorMessage(err));
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  const activeError = localError || authError;
  const anySubmitting = isSubmitting || isGoogleSubmitting;

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#F5F5F7] flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[540px] h-[540px] rounded-full bg-[#FF4500]/12 blur-[120px]" />

      <div className="clay-card w-full max-w-md rounded-3xl p-6 sm:p-8 relative z-10 space-y-5">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#FF4500]/40 shadow-[0_8px_24px_rgba(255,69,0,0.28)] bg-[#1C1C22]">
            <img
              src={LACI_BRAND_LOGO}
              alt="LACI POS Kasir"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#F5F5F7]">
              LACI POS
            </h1>
            {(pendingVerificationEmail || mode === 'RESET') && (
              <p className="text-xs text-[#9A9AA6] mt-1">
                {pendingVerificationEmail
                  ? 'Verifikasi email sebelum melanjutkan'
                  : 'Reset password akun'}
              </p>
            )}
          </div>
        </div>

        {!pendingVerificationEmail && mode !== 'RESET' && (
          <div className="space-y-4">
            <button
              type="button"
              disabled={anySubmitting}
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 px-4 rounded-2xl bg-[#F5F5F7] hover:bg-white text-[#0A0A0C] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2.5 shadow-sm transition-colors duration-75 disabled:opacity-60 cursor-pointer"
            >
              {isGoogleSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#0A0A0C]" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.14H1.02v3.14C3.03 21.14 7.21 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.03 14.01c-.25-.73-.39-1.51-.39-2.31s.14-1.58.39-2.31V6.25H1.02C.37 7.55 0 9.01 0 11.7c0 2.69.37 4.15 1.02 5.45l4.01-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.55c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.09 15.3 0 12 0 7.21 0 3.03 2.86 1.02 7.05l4.01 3.14c.98-2.95 3.73-5.64 6.97-5.64z"
                  />
                </svg>
              )}
              <span>Masuk dengan Google</span>
            </button>

            <div className="flex items-center gap-3 text-[11px] font-semibold text-[#6E6E7A]">
              <div className="h-px flex-1 bg-white/10" />
              <span>atau dengan email</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#1C1C22] border border-white/10">
              <button
                type="button"
                aria-pressed={mode === 'LOGIN'}
                onClick={() => switchMode('LOGIN')}
                className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors duration-75 cursor-pointer ${
                  mode === 'LOGIN'
                    ? 'bg-[#FF4500] text-white shadow-sm'
                    : 'text-[#9A9AA6] hover:text-[#F5F5F7]'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Masuk</span>
              </button>
              <button
                type="button"
                aria-pressed={mode === 'REGISTER'}
                onClick={() => switchMode('REGISTER')}
                className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors duration-75 cursor-pointer ${
                  mode === 'REGISTER'
                    ? 'bg-[#FF4500] text-white shadow-sm'
                    : 'text-[#9A9AA6] hover:text-[#F5F5F7]'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Buat Akun</span>
              </button>
            </div>
          </div>
        )}

        {activeError && (
          <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-start gap-2.5 text-rose-200 text-xs">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{activeError}</span>
          </div>
        )}

        {infoMessage && (
          <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-start gap-2.5 text-emerald-200 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{infoMessage}</span>
          </div>
        )}

        {pendingVerificationEmail ? (
          <div className="p-4 rounded-2xl bg-[#1C1C22] border border-white/10 space-y-3 text-center">
            <div className="w-11 h-11 rounded-2xl bg-[#FF4500]/15 border border-[#FF4500]/35 flex items-center justify-center text-[#FF5A1F] mx-auto">
              <MailCheck className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold text-[#F5F5F7]">
                Menunggu Verifikasi Email
              </p>
              <p className="text-[11px] text-[#9A9AA6] leading-relaxed">
                Tautan verifikasi telah dikirim ke{' '}
                <span className="text-[#F5F5F7] font-semibold">
                  {pendingVerificationEmail}
                </span>
                . Klik tautan tersebut lalu tekan tombol lanjut di bawah.
              </p>
            </div>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleCheckVerification}
                className="clay-button-primary w-full py-2.5 px-4 text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Saya Sudah Verifikasi</span>
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleResendVerification}
                  className="clay-button-secondary py-2 px-3 text-[11px] cursor-pointer"
                >
                  Kirim Ulang
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="py-2 px-3 rounded-2xl bg-rose-500/12 border border-rose-500/25 text-[11px] font-bold text-rose-200 cursor-pointer"
                >
                  Ganti Akun
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'REGISTER' && (
              <div>
                <label
                  htmlFor="register-name"
                  className="block text-xs font-bold text-[#D1D1DA] mb-1.5"
                >
                  Nama Kasir / Pemilik
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#9A9AA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="register-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Nama lengkap"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl bg-[#1C1C22] text-[#F5F5F7] placeholder:text-[#6E6E7A] text-sm border border-white/10 focus:outline-hidden focus:border-[#FF4500] focus:ring-1 focus:ring-[#FF4500]"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-bold text-[#D1D1DA] mb-1.5"
              >
                Email Staf / Pemilik
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#9A9AA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="kasir@toko.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl bg-[#1C1C22] text-[#F5F5F7] placeholder:text-[#6E6E7A] text-sm border border-white/10 focus:outline-hidden focus:border-[#FF4500] focus:ring-1 focus:ring-[#FF4500]"
                />
              </div>
            </div>

            {mode !== 'RESET' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-bold text-[#D1D1DA]"
                  >
                    Password
                  </label>
                  {mode === 'LOGIN' && (
                    <button
                      type="button"
                      onClick={() => switchMode('RESET')}
                      className="text-[11px] font-bold text-[#FF7847] hover:text-[#FF5A1F] cursor-pointer"
                    >
                      Lupa Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#9A9AA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      mode === 'REGISTER' ? 'new-password' : 'current-password'
                    }
                    placeholder="Minimal 6 karakter"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-[#1C1C22] text-[#F5F5F7] placeholder:text-[#6E6E7A] text-sm border border-white/10 focus:outline-hidden focus:border-[#FF4500] focus:ring-1 focus:ring-[#FF4500]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9A9AA6] hover:text-[#F5F5F7] p-1 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {mode === 'REGISTER' && (
              <div>
                <label
                  htmlFor="register-confirm-password"
                  className="block text-xs font-bold text-[#D1D1DA] mb-1.5"
                >
                  Konfirmasi Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#9A9AA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="register-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Ulangi password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-[#1C1C22] text-[#F5F5F7] placeholder:text-[#6E6E7A] text-sm border border-white/10 focus:outline-hidden focus:border-[#FF4500] focus:ring-1 focus:ring-[#FF4500]"
                  />
                  <button
                    type="button"
                    aria-label={
                      showConfirmPassword
                        ? 'Sembunyikan konfirmasi password'
                        : 'Lihat konfirmasi password'
                    }
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9A9AA6] hover:text-[#F5F5F7] p-1 cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={anySubmitting}
              className="clay-button-primary w-full py-3 px-4 text-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : mode === 'REGISTER' ? (
                <UserPlus className="w-4 h-4" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              <span>
                {mode === 'RESET'
                  ? 'Kirim Tautan Reset'
                  : mode === 'REGISTER'
                  ? 'Buat Akun'
                  : 'Masuk'}
              </span>
            </button>

            {mode === 'RESET' && (
              <button
                type="button"
                onClick={() => switchMode('LOGIN')}
                className="w-full py-2.5 rounded-2xl bg-[#1C1C22] border border-white/10 hover:bg-[#23232C] text-xs font-bold text-[#D1D1DA] flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali</span>
              </button>
            )}

            {canReturnToActiveSession && (
              <button
                type="button"
                onClick={closeLogin}
                className="w-full py-2.5 rounded-2xl bg-[#1C1C22] border border-white/10 hover:bg-[#23232C] text-xs font-bold text-[#D1D1DA] flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#FF5A1F]" />
                <span>Kembali ke Kasir</span>
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
