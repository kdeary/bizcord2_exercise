import React, { useState } from 'react';
import { ShieldCheck, ServerCrash, Activity, Globe, CheckCircle2, XCircle } from 'lucide-react';

export const GraderPage = () => {
  const [serverUrl, setServerUrl] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState([]);
  
  const addResult = (name, passed, message) => {
     setResults(prev => [...prev, { name, passed, message }]);
  };

  const runTests = async (e) => {
    e.preventDefault();
    if (!serverUrl) return;
    
    let url = serverUrl.trim();
    if (url.endsWith('/')) url = url.slice(0, -1);
    if (!url.startsWith('http')) url = 'https://' + url;

    setIsRunning(true);
    setResults([]);

    let token = null;
    let wsUrl = url.replace(/^http/, 'ws') + '/ws';
    const randomUser = `testuser_${Math.random().toString(36).substring(7)}`;
    const randomPass = 'password123';

    try {
      // 1. Health Check
      try {
        const res = await fetch(`${url}/api/health`);
        const data = await res.json();
        if (data.status === 'ok') addResult('Health Check (/api/health)', true, 'Returned status: ok');
        else addResult('Health Check (/api/health)', false, 'Status was not ok');
      } catch (err) {
        addResult('Health Check (/api/health)', false, `Fetch failed: ${err.message}`);
        throw new Error('Health check failed, aborting further tests.');
      }

      // 2. Auth - Register
      try {
        const res = await fetch(`${url}/api/auth/register`, {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ username: randomUser, password: randomPass })
        });
        if (res.ok) {
           const data = await res.json();
           if (data.token && data.user) {
              addResult('Register User', true, 'Successfully registered dynamic user');
              token = data.token;
           } else {
              addResult('Register User', false, 'Missing token or user object in response');
           }
        } else {
           addResult('Register User', false, `Status ${res.status}`);
        }
      } catch (err) {
         addResult('Register User', false, `Request failed: ${err.message}`);
      }

      // 3. Channels check
      if (token) {
          try {
             let res = await fetch(`${url}/api/channels`, {
                 headers: { 'Authorization': `Bearer ${token}` }
             });
             if (res.ok) {
                 addResult('List Channels', true, 'Successfully fetched channels');
             } else {
                 addResult('List Channels', false, `Auth or endpoint failed, status ${res.status}`);
             }
             
             // Create channel
             const newChanName = `test_channel_${Math.floor(Math.random() * 1000)}`;
             res = await fetch(`${url}/api/channels`, {
                 method: 'POST',
                 headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                 body: JSON.stringify({ name: newChanName })
             });
             
             if (res.ok) {
                 const data = await res.json();
                 if (data.id && data.name === newChanName) {
                     addResult('Create Channel', true, 'Successfully created channel');
                     
                     // Delete channel
                     const delRes = await fetch(`${url}/api/channels/${data.id}`, {
                         method: 'DELETE',
                         headers: { 'Authorization': `Bearer ${token}` }
                     });
                     if (delRes.ok) {
                         addResult('Delete Channel', true, 'Successfully deleted channel');
                     } else {
                         addResult('Delete Channel', false, 'Failed to delete created channel');
                     }
                 } else {
                     addResult('Create Channel', false, 'Invalid response format');
                 }
             } else {
                 addResult('Create Channel', false, 'Failed to create channel');
             }

          } catch (err) {
             addResult('Channels API', false, `Channels check failed: ${err.message}`);
          }
      } else {
         addResult('Channels API', false, 'Skipped due to failing Registration (no token)');
      }

      // 4. WebSocket test
      if (token) {
         addResult('WebSocket Authentication', null, 'Testing WebSocket connection...');
         try {
            await new Promise((resolve, reject) => {
                const ws = new WebSocket(wsUrl);
                const timeout = setTimeout(() => {
                    ws.close();
                    reject(new Error("Timeout waiting for WS messages"));
                }, 5000);

                ws.onopen = () => {
                    ws.send(JSON.stringify({ type: 'auth', token }));
                };

                let authSuccess = false;

                ws.onmessage = (event) => {
                    const data = JSON.parse(event.data);
                    if (data.type === 'auth_success') {
                        authSuccess = true;
                        clearTimeout(timeout);
                        ws.close();
                        resolve(true);
                    }
                };

                ws.onerror = (err) => {
                    clearTimeout(timeout);
                    reject(new Error("WebSocket error"));
                };
            });
            // remove the loading result and add real one
            setResults(prev => {
                let p = [...prev];
                p.pop();
                return [...p, { name: 'WebSocket Auth', passed: true, message: 'Successfully connected and authenticated via WS' }];
            });
         } catch (err) {
            setResults(prev => {
                let p = [...prev];
                p.pop();
                return [...p, { name: 'WebSocket Auth', passed: false, message: `WS check failed: ${err.message}` }];
            });
         }
      } else {
         addResult('WebSocket Test', false, 'Skipped due to no auth token');
      }

    } catch (err) {
      addResult('Critical Failure', false, 'Cannot proceed with remaining tests due to critical API failure.');
    } finally {
      setIsRunning(false);
    }
  };

  const passes = results.filter(r => r.passed === true).length;
  const fails = results.filter(r => r.passed === false).length;

  return (
    <div className="app-container" style={{ padding: '40px', overflowY: 'auto' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto', width: '100%' }}>
         <div className="glass-panel" style={{ padding: '40px', marginBottom: '30px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
               <ShieldCheck size={48} color="var(--accent-primary)" />
               <div>
                  <h1 style={{ fontSize: '2rem', marginBottom: '4px' }}>Backend Grader</h1>
                  <p style={{ color: 'var(--text-secondary)' }}>Automated test suite to verify Bizcord backend specifications.</p>
               </div>
            </div>

            <form onSubmit={runTests} style={{ display: 'flex', gap: '16px', alignItems: 'flex-end' }}>
               <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '0.9rem' }}>
                    Server URL to test
                  </label>
                  <input 
                    type="text" 
                    className="input" 
                    placeholder="http://localhost:3000" 
                    value={serverUrl}
                    onChange={(e) => setServerUrl(e.target.value)}
                  />
               </div>
               <button type="submit" className="btn btn-primary" disabled={isRunning || !serverUrl}>
                  {isRunning ? <Activity size={20} className="animate-spin" /> : <Globe size={20} />}
                  {isRunning ? "Running Suite..." : "Run Tests"}
               </button>
            </form>
         </div>

         {results.length > 0 && (
            <div className="glass-panel animate-fade-in" style={{ padding: '30px' }}>
               <h2 style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                  Test Results
                  <span style={{ fontSize: '0.9rem', background: 'var(--bg-secondary)', padding: '4px 12px', borderRadius: 'var(--radius-full)', color: 'var(--text-secondary)' }}>
                     {passes} Passed / {fails} Failed
                  </span>
               </h2>

               <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {results.map((res, i) => (
                     <div key={i} style={{ 
                        padding: '16px', 
                        background: 'rgba(0,0,0,0.2)', 
                        border: '1px solid ' + (res.passed === true ? 'rgba(16, 185, 129, 0.2)' : res.passed === false ? 'rgba(239, 68, 68, 0.2)' : 'var(--border-color)'), 
                        borderRadius: 'var(--radius-md)',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '16px'
                     }}>
                        <div style={{ marginTop: '2px' }}>
                           {res.passed === true && <CheckCircle2 size={20} color="var(--success)" />}
                           {res.passed === false && <XCircle size={20} color="var(--error)" />}
                           {res.passed === null && <Activity size={20} color="var(--accent-primary)" className="animate-spin" />}
                        </div>
                        <div>
                           <div style={{ fontWeight: 600, marginBottom: '4px', color: res.passed === false ? 'var(--error)' : 'var(--text-primary)' }}>
                              {res.name}
                           </div>
                           <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                              {res.message}
                           </div>
                        </div>
                     </div>
                  ))}
               </div>
            </div>
         )}
      </div>
    </div>
  );
};
