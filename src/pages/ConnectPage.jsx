import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGlobal } from '../context/GlobalContext';
import { apiRequest } from '../api';
import { Globe, ArrowRight, Activity } from 'lucide-react';

export const ConnectPage = () => {
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const { setServerUrl, showError } = useGlobal();
  const navigate = useNavigate();

  const handleConnect = async (e) => {
    e.preventDefault();
    if (!urlInput) return;
    
    // Normalize URL (remove trailing slash)
    let url = urlInput.trim();
    if (url.endsWith('/')) url = url.slice(0, -1);
    
    // Ensure it starts with http:// or https://
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
    }

    setLoading(true);
    try {
      // Create a temporary context object to use with apiRequest since we haven't set it in global yet
      const tempContext = { 
        serverUrl: url, 
        token: null, 
        showError, 
        logout: () => {} 
      };
      
      const res = await apiRequest('/api/health', {}, tempContext);
      
      if (res.status === 'ok') {
        setServerUrl(url); // Set the valid URL
        navigate('/auth'); // Move to login/register
      } else {
        showError("Invalid response from server health check.");
      }
    } catch (err) {
      // Error is already handled by apiRequest wrapper, but we catch it here to stop navigation
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div className="glass-panel animate-fade-in" style={{ padding: '40px', maxWidth: '480px', width: '100%', textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
           <div style={{ background: 'var(--accent-gradient)', padding: '16px', borderRadius: '50%' }}>
              <Globe size={48} color="white" />
           </div>
        </div>
        <h1 style={{ marginBottom: '10px' }}>Bizcord</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '30px' }}>
          Connect to your team's real-time messaging backend.
        </p>
        
        <form onSubmit={handleConnect} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ textAlign: 'left' }}>
             <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.9rem' }}>
               Server URL
             </label>
             <input 
               type="text" 
               className="input" 
               placeholder="http://localhost:3000" 
               value={urlInput}
               onChange={(e) => setUrlInput(e.target.value)}
               autoFocus
             />
          </div>
          
          <button type="submit" className="btn btn-primary" disabled={loading || !urlInput}>
            {loading ? <Activity size={20} className="animate-spin" /> : <ArrowRight size={20} />}
            {loading ? "Testing Connection..." : "Connect"}
          </button>
        </form>
        
        <div style={{ marginTop: '30px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
           Need to test your server fully? <a href="/grader" style={{ color: 'var(--accent-primary)', textDecoration: 'none' }}>Go to Grader Tool &rarr;</a>
        </div>
      </div>
    </div>
  );
};
