import React, { useState } from 'react';

/**
 * Robust Client-side JWT Decoder
 * Standard JWT contains three parts: Header, Payload, and Signature, separated by dots (.).
 * The Header and Payload are Base64URL-encoded JSON objects.
 * The Signature is a cryptographic hash of the Header, Payload, and a secret key.
 * 
 * This function handles Base64URL decoding, taking care of URL-safe characters and UTF-8 encoding.
 */
function parseAndDecodeJwt(tokenString) {
  try {
    if (!tokenString) return null;
    
    const parts = tokenString.split('.');
    if (parts.length !== 3) {
      throw new Error('JWT must have exactly 3 parts separated by dots.');
    }

    // 1. Decode Header
    // Replace URL-safe Base64 chars: '-' -> '+' and '_' -> '/'
    const headerB64 = parts[0].replace(/-/g, '+').replace(/_/g, '/');
    const headerDecoded = JSON.parse(window.atob(headerB64));

    // 2. Decode Payload
    // Handle URL-safe chars and decode using UTF-8-safe decodeURIComponent
    const payloadB64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payloadRaw = window.atob(payloadB64);
    const payloadDecoded = JSON.parse(
      decodeURIComponent(
        payloadRaw
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      )
    );

    return {
      header: headerDecoded,
      payload: payloadDecoded,
      parts: {
        header: parts[0],
        payload: parts[1],
        signature: parts[2]
      }
    };
  } catch (err) {
    console.error('JWT Decoding Error:', err);
    return {
      error: err.message,
      header: null,
      payload: null,
      parts: null
    };
  }
}

// --- CLAIMS FORMATTER AND EXPLANATION HELPERS ---
function formatTimestamp(timestamp) {
  try {
    const date = new Date(timestamp * 1000);
    return date.toLocaleString();
  } catch (e) {
    return 'Invalid Date';
  }
}

function renderClaimExplanation(claim, value) {
  const now = Math.floor(Date.now() / 1000);
  switch (claim) {
    case 'sub':
      return {
        label: 'Subject (sub)',
        desc: `Identifies the principal that is the subject of the JWT. Here, it is "${value}".`
      };
    case 'iat':
      return {
        label: 'Issued At (iat)',
        desc: `Identifies the time at which the JWT was issued: ${formatTimestamp(value)}.`
      };
    case 'exp':
      const isExpired = value < now;
      return {
        label: 'Expiration Time (exp)',
        desc: `Identifies the expiration time on or after which the JWT must not be accepted: ${formatTimestamp(value)}.`,
        status: isExpired ? 'expired' : 'valid',
        statusText: isExpired ? 'Expired' : 'Valid'
      };
    case 'iss':
      return {
        label: 'Issuer (iss)',
        desc: `Identifies the principal that issued the JWT: "${value}".`
      };
    case 'aud':
      return {
        label: 'Audience (aud)',
        desc: `Identifies the recipients that the JWT is intended for: "${value}".`
      };
    case 'nbf':
      return {
        label: 'Not Before (nbf)',
        desc: `Identifies the time before which the JWT must not be accepted: ${formatTimestamp(value)}.`
      };
    default:
      return null;
  }
}

function App() {
  // --- APPLICATION STATE ---
  // Navigation active tab
  const [activeTab, setActiveTab] = useState('playground');

  // Playground state
  const [user, setUser] = useState(null);
  const [token, setToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Dedicated custom decoder state
  const [customToken, setCustomToken] = useState('');
  const [customCopied, setCustomCopied] = useState(false);

  // --- TEMPLATE TOKENS FOR COOPERATIVE LEARNING ---
  const templates = {
    valid: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFsaWNlIERldiIsImFkbWluIjp0cnVlLCJpYXQiOjE3MTkzMTIwMDB9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
    expired: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5ODc2NTQzMjEwIiwibmFtZSI6IkJvYiBUZXN0ZXIiLCJhZG1pbiI6ZmFsc2UsImlhdCI6MTUxNjIzOTAyMiwiZXhwIjoxNTE2MjM5MDIyfQ.signature_expired_example',
    invalid: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0'
  };

  // --- PRE-FILL HANDLER ---
  const handlePreFill = () => {
    setUsername('emilys');
    setPassword('emilyspass');
    setErrorMessage('');
  };

  // --- LOGIN SUBMIT HANDLER ---
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setErrorMessage('Please fill in all fields.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const response = await fetch('https://dummyjson.com/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username,
          password: password,
          expiresInMins: 30
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Authentication failed. Please check your credentials.');
      }

      setUser({
        username: data.username,
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        image: data.image,
        gender: data.gender
      });
      setToken(data.accessToken || data.token || '');
    } catch (err) {
      setErrorMessage(err.message || 'A network error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // --- LOGOUT HANDLER ---
  const handleLogout = () => {
    setUser(null);
    setToken('');
    setUsername('');
    setPassword('');
    setErrorMessage('');
  };

  // --- COPY TO CLIPBOARD HANDLERS ---
  const handleCopyToClipboard = () => {
    if (!token) return;
    navigator.clipboard.writeText(token).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleCustomCopyToClipboard = () => {
    if (!customToken) return;
    navigator.clipboard.writeText(customToken).then(() => {
      setCustomCopied(true);
      setTimeout(() => setCustomCopied(false), 2000);
    });
  };

  const handleLoadTemplate = (type) => {
    setCustomToken(templates[type]);
  };

  // --- PARSE AND PREVIEW DECODED TOKENS ---
  const decodedData = token ? parseAndDecodeJwt(token) : null;
  const customDecoded = customToken ? parseAndDecodeJwt(customToken) : null;

  return (
    <div className="container">
      {/* Educational Header */}
      <header>
        <span className="logo-badge">Educational Sandbox</span>
        <h1>JSON Web Token Playground</h1>
        <p className="subtitle">
          Secure, inspect, and analyze JWTs interactively.
        </p>
      </header>

      {/* --- TAB NAVIGATION SYSTEM --- */}
      <div className="tabs-container">
        <button
          className={`tab-btn ${activeTab === 'playground' ? 'active' : ''}`}
          onClick={() => setActiveTab('playground')}
        >
          <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
          Sandbox Playground
        </button>
        <button
          className={`tab-btn ${activeTab === 'decoder' ? 'active' : ''}`}
          onClick={() => setActiveTab('decoder')}
        >
          <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2z" />
          </svg>
          Paste & Decode JWT
        </button>
      </div>

      {/* --- CONDITIONAL VIEW RENDERING --- */}
      {activeTab === 'playground' ? (
        !token ? (
          /* ==================== VIEW A: AUTHENTICATION (LOGGED OUT) ==================== */
          <main className="login-wrapper fade-in">
            <div className="glass-card login-card">
              <h2>Sign In</h2>
              <p className="description">
                Authenticate using the DummyJSON public auth endpoint to generate a live JWT.
              </p>

              {/* Error Message Box */}
              {errorMessage && (
                <div className="alert alert-danger" role="alert">
                  <svg width="20" height="20" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Hint Box with Test Credentials */}
              <div className="credentials-hint">
                <div className="hint-title">💡 Test Credentials (API Defaults)</div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-main)' }}>
                  Click below to pre-fill inputs:
                </p>
                <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span>Username: <code onClick={handlePreFill}>emilys</code></span>
                  <span>Password: <code onClick={handlePreFill}>emilyspass</code></span>
                </div>
              </div>

              {/* Login Form */}
              <form onSubmit={handleLoginSubmit}>
                <div className="form-group">
                  <label htmlFor="username">Username</label>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      id="username"
                      placeholder="Enter username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      disabled={isLoading}
                      required
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '2rem' }}>
                  <label htmlFor="password">Password</label>
                  <div className="input-wrapper">
                    <input
                      type="password"
                      id="password"
                      placeholder="Enter password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={isLoading}
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <span className="spinner"></span>
                      Authenticating...
                    </>
                  ) : (
                    'Login & Generate JWT'
                  )}
                </button>
              </form>
            </div>
          </main>
        ) : (
          /* ==================== VIEW B: TOKEN & PROFILE INSPECTION (LOGGED IN) ==================== */
          <main className="dashboard-grid fade-in">
            
            {/* Left Column: User Profile Details & Educational Guides */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* User Profile Card */}
              <section className="glass-card profile-card">
                <div className="avatar-wrapper">
                  <img
                    src={user?.image || 'https://dummyjson.com/icon/emilys/120'}
                    alt="Profile Avatar"
                    className="avatar"
                  />
                </div>
                <h2 className="user-name">
                  {user?.firstName} {user?.lastName}
                </h2>
                <p className="user-username">@{user?.username}</p>

                <div className="user-meta-list">
                  <div className="meta-item">
                    <span className="meta-label">Email Address</span>
                    <span className="meta-val">{user?.email}</span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-label">Session Status</span>
                    <span className="meta-val" style={{ color: 'var(--success-text)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--success-text)', display: 'inline-block' }}></span>
                      Authenticated via API
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="btn btn-outline"
                  style={{ fontSize: '0.9rem', padding: '0.6rem 1rem' }}
                >
                  Sign Out / Reset Sandbox
                </button>
              </section>

              {/* Educational "Next Steps" callout panel */}
              <section className="glass-card callout-panel">
                <div className="callout-title">
                  <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Educational Task: Verify Signature</span>
                </div>
                <p className="callout-text">
                  Your browser successfully decoded the Header and Payload. However, clients cannot verify if the token was tampered with without the API's private signing key.
                </p>
                <ul className="callout-steps">
                  <li>Copy the raw token using the "Copy" button.</li>
                  <li>Navigate to the official JWT compiler.</li>
                  <li>Paste it to verify and inspect the secret signing signature.</li>
                </ul>
                <a
                  href="https://jwt.io"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-callout"
                  style={{ display: 'inline-flex', width: 'auto', textDecoration: 'none' }}
                >
                  Go to JWT.io
                </a>
              </section>
            </div>

            {/* Right Column: JWT Token Inspector & Live Decoder */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <section className="glass-card jwt-explorer">
                <div className="section-title">
                  <span>Decoded JWT Token Viewer</span>
                  <span className="section-title-badge">Client Decoded</span>
                </div>

                {/* Raw Token Block with Colorized Parts */}
                <div>
                  <div className="raw-token-box">
                    <div className="box-header">
                      <span className="box-label">Raw JWT Token String</span>
                      <button
                        onClick={handleCopyToClipboard}
                        className={`copy-btn ${copied ? 'copied' : ''}`}
                      >
                        {copied ? (
                          <>
                            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                            Copied!
                          </>
                        ) : (
                          <>
                            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                            </svg>
                            Copy Raw Token
                          </>
                        )}
                      </button>
                    </div>
                    
                    {/* Displays colorized token parts */}
                    <div className="token-string-display">
                      {decodedData && decodedData.parts ? (
                        <>
                          <span className="token-header-part" title="Header (Algorithm & Type)">
                            {decodedData.parts.header}
                          </span>
                          <span className="token-dot">.</span>
                          <span className="token-payload-part" title="Payload (User Claims & Data)">
                            {decodedData.parts.payload}
                          </span>
                          <span className="token-dot">.</span>
                          <span className="token-signature-part" title="Signature (Integrity Verification)">
                            {decodedData.parts.signature}
                          </span>
                        </>
                      ) : (
                        token
                      )}
                    </div>
                  </div>
                </div>

                {/* Decode Preview Grid */}
                {decodedData && !decodedData.error ? (
                  <div className="decoded-sections">
                    {/* Decoded Header */}
                    <div className="decoded-block">
                      <div className="decoded-block-title header-block">
                        <span>Header (Algorithm & Type)</span>
                        <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>Part 1</span>
                      </div>
                      <pre className="decoded-code">
                        {JSON.stringify(decodedData.header, null, 2)}
                      </pre>
                    </div>

                    {/* Decoded Payload */}
                    <div className="decoded-block">
                      <div className="decoded-block-title payload-block">
                        <span>Payload (Claims / Data)</span>
                        <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>Part 2</span>
                      </div>
                      <pre className="decoded-code">
                        {JSON.stringify(decodedData.payload, null, 2)}
                      </pre>
                    </div>

                    {/* Signature Info */}
                    <div className="signature-explanation">
                      <div className="signature-title">Signature (Integrity Check) - Part 3</div>
                      <div className="signature-info">
                        <p>
                          The signature ensures the token hasn't been modified. It's calculated by hashing the encoded header, the encoded payload, and a secret key:
                        </p>
                        <pre className="signature-code-pseudo">
                          HMACSHA256(<br />
                          &nbsp;&nbsp;<span>base64UrlEncode(</span>header<span>)</span> + "." +<br />
                          &nbsp;&nbsp;<span>base64UrlEncode(</span>payload<span>)</span>,<br />
                          &nbsp;&nbsp;<span>"dummyjson-secret-key-or-salt"</span><br />
                          )
                        </pre>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="alert alert-danger" style={{ margin: 0 }}>
                    Failed to decode token structure. Error: {decodedData?.error || 'Unknown decoding error.'}
                  </div>
                )}
              </section>
            </div>
          </main>
        )
      ) : (
        /* ==================== NEW TAB: DEDICATED CUSTOM JWT DECODER ==================== */
        <div className="decoder-layout fade-in">
          {/* Left Column: Input Panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <section className="glass-card decoder-card">
              <h2>Paste & Decode</h2>
              <p className="description" style={{ margin: 0 }}>
                Paste a raw JWT base64-encoded string below. It will be validated and decoded instantly in your browser.
              </p>

              <div className="token-textarea-wrapper">
                <label htmlFor="custom-token-input">Raw Token String</label>
                <textarea
                  id="custom-token-input"
                  className="token-textarea"
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                  value={customToken}
                  onChange={(e) => setCustomToken(e.target.value)}
                />
              </div>

              {/* Template Quick Select */}
              <div className="templates-container">
                <span className="templates-label">Load Sandbox Examples:</span>
                <div className="template-buttons">
                  <button className="btn-template" onClick={() => handleLoadTemplate('valid')}>
                    ✅ Valid Token
                  </button>
                  <button className="btn-template" onClick={() => handleLoadTemplate('expired')}>
                    ⚠️ Expired Token
                  </button>
                  <button className="btn-template" onClick={() => handleLoadTemplate('invalid')}>
                    ❌ Malformed Token
                  </button>
                </div>
              </div>

              {customToken && (
                <button
                  onClick={() => setCustomToken('')}
                  className="btn btn-outline"
                  style={{ fontSize: '0.9rem', padding: '0.5rem 1rem' }}
                >
                  Clear Input
                </button>
              )}
            </section>

            {/* Informative Help Guide */}
            <section className="glass-card callout-panel">
              <div className="callout-title" style={{ color: 'var(--accent-primary)' }}>
                <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                <span>Understanding JWTs</span>
              </div>
              <p className="callout-text" style={{ fontSize: '0.825rem' }}>
                JWTs (JSON Web Tokens) are divided into three sections separated by dots: **Header**, **Payload**, and **Signature**. 
                They are base64url encoded. This encoding allows tokens to be safely passed in URLs or headers, but is *not* encryption. Anyone can read your payload!
              </p>
            </section>
          </div>

          {/* Right Column: Decoding Output */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {!customToken ? (
              <div className="glass-card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <svg style={{ width: '48px', height: '48px', margin: '0 auto 1rem', opacity: 0.5, display: 'block' }} fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h3>Waiting for Input</h3>
                <p style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>
                  Paste a token or select one of the templates above to see decoded claims, headers, and structure validation.
                </p>
              </div>
            ) : (
              <section className="glass-card jwt-explorer">
                <div className="section-title">
                  <span>Decoded JWT Token Viewer</span>
                  {customDecoded && !customDecoded.error ? (
                    <span className="section-title-badge">Successfully Decoded</span>
                  ) : (
                    <span className="section-title-badge" style={{ backgroundColor: 'var(--error-bg)', borderColor: 'var(--error-border)', color: 'var(--error-text)' }}>
                      Invalid Token
                    </span>
                  )}
                </div>

                {/* Raw token viewer with colors */}
                <div>
                  <div className="raw-token-box">
                    <div className="box-header">
                      <span className="box-label">Raw JWT Token String</span>
                      <button
                        onClick={handleCustomCopyToClipboard}
                        className={`copy-btn ${customCopied ? 'copied' : ''}`}
                      >
                        {customCopied ? (
                          <>
                            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                            Copied!
                          </>
                        ) : (
                          <>
                            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                            </svg>
                            Copy
                          </>
                        )}
                      </button>
                    </div>

                    <div className="token-string-display">
                      {customDecoded && customDecoded.parts ? (
                        <>
                          <span className="token-header-part" title="Header (Algorithm & Type)">
                            {customDecoded.parts.header}
                          </span>
                          <span className="token-dot">.</span>
                          <span className="token-payload-part" title="Payload (User Claims & Data)">
                            {customDecoded.parts.payload}
                          </span>
                          <span className="token-dot">.</span>
                          <span className="token-signature-part" title="Signature (Integrity Verification)">
                            {customDecoded.parts.signature}
                          </span>
                        </>
                      ) : (
                        customToken
                      )}
                    </div>
                  </div>
                </div>

                {customDecoded && !customDecoded.error ? (
                  <div className="decoded-sections">
                    {/* Decoded Header */}
                    <div className="decoded-block">
                      <div className="decoded-block-title header-block">
                        <span>Header (Algorithm & Type)</span>
                        <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>Part 1</span>
                      </div>
                      <pre className="decoded-code">
                        {JSON.stringify(customDecoded.header, null, 2)}
                      </pre>
                    </div>

                    {/* Decoded Payload */}
                    <div className="decoded-block">
                      <div className="decoded-block-title payload-block">
                        <span>Payload (Claims / Data)</span>
                        <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>Part 2</span>
                      </div>
                      <pre className="decoded-code">
                        {JSON.stringify(customDecoded.payload, null, 2)}
                      </pre>
                    </div>

                    {/* Claims Explanation Box */}
                    <div className="signature-explanation" style={{ borderTopColor: 'var(--accent-secondary)' }}>
                      <div className="signature-title" style={{ color: 'var(--accent-secondary)' }}>
                        Claim Explorers & Validation
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
                        {Object.entries(customDecoded.payload).map(([key, val]) => {
                          const expl = renderClaimExplanation(key, val);
                          if (!expl) return null;
                          return (
                            <div key={key} style={{ background: 'rgba(0, 0, 0, 0.25)', padding: '0.75rem', borderRadius: '6px', borderLeft: '3px solid var(--accent-secondary)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                                <strong style={{ color: 'var(--text-white)', fontSize: '0.85rem' }}>{expl.label}</strong>
                                {expl.status && (
                                  <span style={{
                                    fontSize: '0.7rem',
                                    padding: '0.1rem 0.4rem',
                                    borderRadius: '4px',
                                    backgroundColor: expl.status === 'valid' ? 'var(--success-bg)' : 'var(--error-bg)',
                                    borderColor: expl.status === 'valid' ? 'var(--success-border)' : 'var(--error-border)',
                                    borderWidth: '1px',
                                    borderStyle: 'solid',
                                    color: expl.status === 'valid' ? 'var(--success-text)' : 'var(--error-text)'
                                  }}>
                                    {expl.statusText}
                                  </span>
                                )}
                              </div>
                              <p style={{ fontSize: '0.8rem', color: 'var(--text-main)', margin: 0 }}>{expl.desc}</p>
                            </div>
                          );
                        })}
                        {Object.keys(customDecoded.payload).filter(key => renderClaimExplanation(key, customDecoded.payload[key])).length === 0 && (
                          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', margin: 0 }}>
                            No registered claims (like sub, iat, exp) found in payload.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Signature Explanation */}
                    <div className="signature-explanation">
                      <div className="signature-title">Signature (Integrity Check) - Part 3</div>
                      <div className="signature-info">
                        <p>
                          To verify the integrity of the JWT, an HMAC signature is created using the Header, Payload, and a Secret Key:
                        </p>
                        <pre className="signature-code-pseudo">
                          HMACSHA256(<br />
                          &nbsp;&nbsp;<span>base64UrlEncode(</span>header<span>)</span> + "." +<br />
                          &nbsp;&nbsp;<span>base64UrlEncode(</span>payload<span>)</span>,<br />
                          &nbsp;&nbsp;<span>"YOUR-SECRET-SIGNING-KEY"</span><br />
                          )
                        </pre>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="alert alert-danger" style={{ margin: 0 }}>
                    Failed to decode token structure. Error: {customDecoded?.error || 'Unknown decoding error.'}
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer>
        <p>
          JWT Sandbox Playground. Designed for educational use. Powered by{' '}
          <a href="https://dummyjson.com/" target="_blank" rel="noopener noreferrer">
            DummyJSON API
          </a>.
        </p>
      </footer>
    </div>
  );
}

export default App;
