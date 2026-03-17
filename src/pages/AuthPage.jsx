import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGlobal } from '../context/GlobalContext';
import { apiRequest } from '../api';
import { KeyRound, User, Users, ArrowRight, ArrowLeft } from 'lucide-react';

export const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { setToken, setUser, setServerUrl, showError } = useGlobal();
  const context = useGlobal();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      showError("Please fill out all fields.");
      return;
    }

    setLoading(true);
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';

    try {
      const res = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({ username, password })
      }, context);

      if (res.token && res.user) {
        setToken(res.token);
        setUser(res.user);
        navigate('/chat');
      } else {
        showError("Authentication failed: Missing token or user in response.");
      }
    } catch (err) {
      // Errors handled by api wrapper
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = () => {
    setServerUrl('');
    setToken('');
    setUser(null);
    navigate('/');
  };

  return (
    <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <button 
        onClick={handleDisconnect}
        className="btn"
        style={{ position: 'absolute', top: '24px', left: '24px', background: 'transparent', color: 'var(--text-secondary)' }}
      >
        <ArrowLeft size={20} /> Change Server
      </button>

      <div className="glass-panel animate-slide-in" style={{ padding: '40px', maxWidth: '400px', width: '100%' }}>
        
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
           <div style={{ background: 'var(--bg-secondary)', padding: '16px', borderRadius: '50%', border: 'var(--border-glass)' }}>
              <Users size={40} color="var(--accent-primary)" />
           </div>
        </div>

        <h2 style={{ textAlign: 'center', marginBottom: '8px' }}>
          {isLogin ? 'Welcome Back' : 'Create an Account'}
        </h2>
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '0.9rem' }}>
          {isLogin ? 'Enter your credentials to access the chat.' : 'Register to start chatting with your team.'}
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', fontWeight: '500', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              <User size={16} /> Username
            </label>
            <input 
              type="text" 
              className="input" 
              placeholder="Username" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
            />
          </div>
          
          <div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', fontWeight: '500', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              <KeyRound size={16} /> Password
            </label>
            <input 
              type="password" 
              className="input" 
              placeholder="••••••••" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ marginTop: '8px', width: '100%', justifyContent: 'center' }} disabled={loading}>
            {loading ? <span className="animate-spin">⌛</span> : <ArrowRight size={20} />}
            {isLogin ? 'Login' : 'Register'}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
           {isLogin ? "Don't have an account? " : "Already have an account? "}
           <button 
             onClick={() => setIsLogin(!isLogin)}
             style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', cursor: 'pointer', fontWeight: '600' }}
           >
             {isLogin ? "Register here" : "Login here"}
           </button>
        </div>

      </div>
    </div>
  );
};
