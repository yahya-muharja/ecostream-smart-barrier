import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Logo from '../components/Logo';

export default function LoginPage() {
  const [email, setEmail] = useState('admin.dlh@bengkaliskab.go.id');
  const [password, setPassword] = useState('EcoStream#2026');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="eco-login">
      <div className="eco-login-card">
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ margin: '0 auto 14px', width: 72 }}>
            <Logo size={72} />
          </div>
          <h1 style={{ margin: 0, color: '#1E3A5F', fontSize: 26 }}>EcoStream</h1>
          <p style={{ margin: '6px 0 0', color: '#64748B', fontSize: 14 }}>
            Smart Trash Barrier IoT &middot; DLH Bengkalis
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div className="eco-notice" style={{ background: '#FEE2E2', color: '#991B1B' }}>
              {error}
            </div>
          )}

          <label className="eco-field" style={{ marginBottom: 16 }}>
            <span>Email</span>
            <input
              className="eco-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
              style={{ padding: '12px 16px', fontSize: 16 }}
              placeholder="admin.dlh@bengkaliskab.go.id"
            />
          </label>

          <label className="eco-field" style={{ marginBottom: 22 }}>
            <span>Password</span>
            <input
              className="eco-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              style={{ padding: '12px 16px', fontSize: 16 }}
              placeholder="EcoStream#2026"
            />
          </label>

          <button
            className="eco-submit"
            type="submit"
            disabled={loading}
            style={{ opacity: loading ? 0.7 : 1 }}
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <p style={{ marginTop: 18, textAlign: 'center', fontSize: 12, color: '#94A3B8' }}>
          Demo: admin.dlh@bengkaliskab.go.id / EcoStream#2026
        </p>
      </div>
    </div>
  );
}
