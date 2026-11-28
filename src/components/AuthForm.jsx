import { useState } from 'react';
import { SegmentedControl } from '../lib/motion';
import { IconAlert } from './Icons';

export default function AuthForm({ onLogin, onRegister, initialMode = 'login', layoutId = 'auth-mode-tabs' }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
  const [nama, setNama] = useState('');
  const [username, setUsername] = useState('');
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleNamaChange = (val) => {
    setNama(val);
    if (!usernameTouched) {
      setUsername(val.trim().toLowerCase().replace(/\s+/g, ''));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanUsername = username.trim().toLowerCase().replace(/\s+/g, '');

    if (mode === 'register') {
      if (nama.trim().length < 3) {
        setError('Nama tampilan minimal 3 huruf.');
        return;
      }
      if (cleanUsername.length < 3) {
        setError('Username minimal 3 karakter tanpa spasi.');
        return;
      }
      if (password.length < 6) {
        setError('Password minimal 6 karakter.');
        return;
      }
    } else {
      if (!cleanUsername || !password) {
        setError('Masukkan username dan password.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        await onRegister({ nama: nama.trim(), username: cleanUsername, password });
      } else {
        await onLogin({ username: cleanUsername, password });
      }
    } catch (err) {
      setError(err.message || 'Gagal memproses autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-center">
        <SegmentedControl
          ariaLabel="Pilih masuk atau daftar akun"
          layoutId={layoutId}
          value={mode}
          onChange={(next) => {
            setMode(next);
            setError('');
          }}
          options={[
            { id: 'login', label: 'Masuk' },
            { id: 'register', label: 'Daftar Akun' },
          ]}
        />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'register' && (
          <div className="space-y-1">
            <label
              htmlFor={`${layoutId}-nama`}
              className="block text-sm font-semibold text-[var(--color-ink-charcoal)]"
            >
              Nama lengkap atau panggilan
            </label>
            <input
              id={`${layoutId}-nama`}
              type="text"
              value={nama}
              onChange={(e) => handleNamaChange(e.target.value)}
              placeholder="Contoh: Budi Santoso"
              autoComplete="name"
              className="qz-input w-full min-h-[44px] px-3.5 py-2 text-sm"
            />
          </div>
        )}

        <div className="space-y-1">
          <label
            htmlFor={`${layoutId}-username`}
            className="block text-sm font-semibold text-[var(--color-ink-charcoal)]"
          >
            Username
          </label>
          <input
            id={`${layoutId}-username`}
            type="text"
            value={username}
            onChange={(e) => {
              setUsernameTouched(true);
              setUsername(e.target.value);
            }}
            placeholder="Contoh: budisantoso"
            autoComplete="username"
            className="qz-input w-full min-h-[44px] px-3.5 py-2 text-sm"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor={`${layoutId}-password`}
              className="block text-sm font-semibold text-[var(--color-ink-charcoal)]"
            >
              Password
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="text-xs font-semibold text-[var(--color-iris-bolt)] hover:underline"
            >
              {showPassword ? 'Sembunyikan' : 'Tampilkan'}
            </button>
          </div>
          <input
            id={`${layoutId}-password`}
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === 'register' ? 'Minimal 6 karakter' : 'Masukkan password'}
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            className="qz-input w-full min-h-[44px] px-3.5 py-2 text-sm"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="p-3 rounded-[8px] bg-[var(--color-wrong-bg)] border border-[var(--color-wrong)] text-xs font-semibold text-[var(--color-wrong)] flex items-start gap-2"
          >
            <IconAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="qz-btn-pill w-full min-h-[46px] px-6 text-sm disabled:opacity-60"
        >
          {loading
            ? 'Memproses...'
            : mode === 'register'
              ? 'Daftar & Masuk'
              : 'Masuk'}
        </button>
      </form>
    </div>
  );
}
