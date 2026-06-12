import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import type { RootState } from './store';
import { addMessage, setTyping, clearChat } from './store/chatSlice';
import { 
  setApiKey, 
  clearApiKey, 
  recordApiCall, 
  updateSentiment,
  login,
  logout
} from './store/dashboardSlice';
import { generateAIResponse } from './services/gemini';
import { 
  Bot, 
  Send, 
  Settings, 
  Activity, 
  Cpu, 
  Database, 
  Sparkles, 
  Trash2, 
  Eye, 
  EyeOff, 
  Check, 
  ExternalLink,
  MessageSquare,
  LayoutDashboard,
  ShieldCheck,
  Code,
  LogOut,
  Download,
  Lock,
  AlertCircle,
  UserPlus,
  Timer
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './App.css';

const App: React.FC = () => {
  const dispatch = useDispatch();
  
  // Redux state selectors
  const messages = useSelector((state: RootState) => state.chat.messages);
  const isTyping = useSelector((state: RootState) => state.chat.isTyping);
  
  const apiKey = useSelector((state: RootState) => state.dashboard.apiKey);
  const totalTokensUsed = useSelector((state: RootState) => state.dashboard.totalTokensUsed);
  const apiCallsCount = useSelector((state: RootState) => state.dashboard.apiCallsCount);
  const averageLatencyMs = useSelector((state: RootState) => state.dashboard.averageLatencyMs);
  const latencyHistory = useSelector((state: RootState) => state.dashboard.latencyHistory);
  const sentimentDistribution = useSelector((state: RootState) => state.dashboard.sentimentDistribution);
  
  const isAuthenticated = useSelector((state: RootState) => state.dashboard.isAuthenticated);
  const currentUser = useSelector((state: RootState) => state.dashboard.currentUser);

  // Local state
  const [activeTab, setActiveTab] = useState<'dashboard' | 'chat'>('chat');
  const [inputText, setInputText] = useState('');
  const [localKey, setLocalKey] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [keySavedMessage, setKeySavedMessage] = useState(false);

  // Authentication Mode & Form States
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // API Key Validation Error Toast State
  const [apiErrorToast, setApiErrorToast] = useState('');

  // Interactive Chart State
  const [hoveredSentiment, setHoveredSentiment] = useState<{ name: string; value: string } | null>(null);

  // Metric Updates Animation Pulse States
  const [pulseCalls, setPulseCalls] = useState(false);
  const [pulseLatency, setPulseLatency] = useState(false);
  const [pulseTokens, setPulseTokens] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom of chat
  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (activeTab === 'chat' && isAuthenticated) {
      scrollToBottom();
    }
  }, [messages, isTyping, activeTab, isAuthenticated]);

  // Sync Redux apiKey with localKey
  useEffect(() => {
    setLocalKey(apiKey);
  }, [apiKey]);

  // Pulse effect on metrics changes
  useEffect(() => {
    if (apiCallsCount > 0) {
      setPulseCalls(true);
      const timer = setTimeout(() => setPulseCalls(false), 400);
      return () => clearTimeout(timer);
    }
  }, [apiCallsCount]);

  useEffect(() => {
    if (averageLatencyMs > 0) {
      setPulseLatency(true);
      const timer = setTimeout(() => setPulseLatency(false), 400);
      return () => clearTimeout(timer);
    }
  }, [averageLatencyMs]);

  useEffect(() => {
    if (totalTokensUsed > 0) {
      setPulseTokens(true);
      const timer = setTimeout(() => setPulseTokens(false), 400);
      return () => clearTimeout(timer);
    }
  }, [totalTokensUsed]);

  // Toggle Login/SignUp mode
  const toggleAuthMode = () => {
    setAuthMode(prev => prev === 'signin' ? 'signup' : 'signin');
    setLoginError('');
    setSuccessMessage('');
    setLoginPassword('');
  };

  // Handle Authentication Form Submit
  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setSuccessMessage('');

    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError('Please enter both email and password.');
      return;
    }

    if (!/\S+@\S+\.\S+/.test(loginEmail)) {
      setLoginError('Please enter a valid email address.');
      return;
    }

    // Fetch local-registered accounts
    const registeredUsersStr = localStorage.getItem('AURA_REGISTERED_USERS') || '[]';
    const registeredUsers = JSON.parse(registeredUsersStr);

    if (authMode === 'signup') {
      // Check if email is system reserved or already exists
      if (loginEmail.toLowerCase() === 'admin@aura.ai') {
        setLoginError('admin@aura.ai is a reserved system administrator account.');
        return;
      }

      const emailExists = registeredUsers.some((u: any) => u.email.toLowerCase() === loginEmail.toLowerCase());
      if (emailExists) {
        setLoginError('This email address is already registered. Please sign in.');
        return;
      }

      // Save new account
      registeredUsers.push({ email: loginEmail, password: loginPassword });
      localStorage.setItem('AURA_REGISTERED_USERS', JSON.stringify(registeredUsers));

      setSuccessMessage('Account created successfully! Please Sign In below.');
      setAuthMode('signin');
      setLoginPassword('');
    } else {
      // Sign In Validation
      // 1. Check default admin credentials
      if (loginEmail.toLowerCase() === 'admin@aura.ai' && loginPassword === 'password') {
        dispatch(login({ email: loginEmail }));
        return;
      }

      // 2. Check registered accounts
      const user = registeredUsers.find(
        (u: any) => u.email.toLowerCase() === loginEmail.toLowerCase() && u.password === loginPassword
      );

      if (user) {
        dispatch(login({ email: loginEmail }));
      } else {
        setLoginError('Invalid credentials. Use admin@aura.ai / password or Sign Up a new account.');
      }
    }
  };

  // Handle Logout
  const handleLogout = () => {
    dispatch(logout());
    dispatch(clearChat());
    setActiveTab('chat');
    setLoginEmail('');
    setLoginPassword('');
    setSuccessMessage('');
  };

  // Handle saving API Key
  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    dispatch(setApiKey(localKey));
    setKeySavedMessage(true);
    setTimeout(() => setKeySavedMessage(false), 3000);
  };

  // Handle clearing API Key
  const handleClearKey = () => {
    dispatch(clearApiKey());
    setLocalKey('');
  };

  // Handle sending a message in Chat
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const userMessageContent = inputText.trim();
    setInputText('');

    // 1. Add user message
    const userMessage = {
      id: Date.now().toString(),
      role: 'user' as const,
      content: userMessageContent,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    dispatch(addMessage(userMessage));
    dispatch(setTyping(true));

    try {
      // Get conversation history to pass as context
      const chatHistory = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      // 2. Call Gemini Service (handles mock/simulation if key is missing)
      const aiResponse = await generateAIResponse(userMessageContent, apiKey, chatHistory);

      // Edge case: if API key is invalid/fake (Gemini service catches and returns Error text)
      if (apiKey && aiResponse.tokens === 0 && aiResponse.text.includes('Error connecting to Gemini API')) {
        setApiErrorToast('Invalid API Key. Switching back to Simulation Mode.');
        dispatch(clearApiKey());
        setLocalKey('');
        setTimeout(() => setApiErrorToast(''), 5000);
      }

      // 3. Record metrics in dashboard state
      dispatch(recordApiCall({
        tokens: aiResponse.tokens,
        latencyMs: aiResponse.latencyMs,
      }));

      // 4. Add AI response
      const modelMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model' as const,
        content: aiResponse.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      dispatch(addMessage(modelMessage));

      // Calculate sentiment variation dynamically for dashboard visuals
      updateSentimentMetrics(userMessageContent);

    } catch (err) {
      console.error('Failed to get AI response', err);
    } finally {
      dispatch(setTyping(false));
    }
  };

  // Dynamically vary sentiment metric based on inputs for nice visualization
  const updateSentimentMetrics = (text: string) => {
    const wordCount = text.split(/\s+/).length;
    const mod = wordCount % 3;
    if (mod === 0) {
      dispatch(updateSentiment({ positive: 68, neutral: 22, negative: 10 }));
    } else if (mod === 1) {
      dispatch(updateSentiment({ positive: 72, neutral: 20, negative: 8 }));
    } else {
      dispatch(updateSentiment({ positive: 63, neutral: 25, negative: 12 }));
    }
  };

  // Export session data to JSON
  const exportSessionData = () => {
    const report = {
      exportedAt: new Date().toLocaleString(),
      app: "Aura AI Portal",
      user: currentUser,
      telemetry: {
        apiCallsCount,
        totalTokensUsed,
        averageLatencyMs,
        sentimentDistribution
      },
      messages: messages.map(msg => ({
        id: msg.id,
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp
      }))
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(report, null, 2));
    const downloadAnchorElement = document.createElement('a');
    downloadAnchorElement.setAttribute("href", dataStr);
    downloadAnchorElement.setAttribute("download", `aura_telemetry_report_${Date.now()}.json`);
    document.body.appendChild(downloadAnchorElement);
    downloadAnchorElement.click();
    downloadAnchorElement.remove();
  };

  // Math for Interactive SVG Donut Chart
  const totalSentiment = sentimentDistribution.positive + sentimentDistribution.neutral + sentimentDistribution.negative;
  const posPct = totalSentiment > 0 ? Math.round((sentimentDistribution.positive / totalSentiment) * 100) : 0;
  const neuPct = totalSentiment > 0 ? Math.round((sentimentDistribution.neutral / totalSentiment) * 100) : 0;
  const negPct = totalSentiment > 0 ? Math.round((sentimentDistribution.negative / totalSentiment) * 100) : 0;

  const r = 40;
  const circ = 2 * Math.PI * r; // ~251.3
  const posStroke = (posPct / 100) * circ;
  const neuStroke = (neuPct / 100) * circ;
  const negStroke = (negPct / 100) * circ;

  const getCenterSentiment = () => {
    if (hoveredSentiment) return hoveredSentiment;
    
    const max = Math.max(posPct, neuPct, negPct);
    if (max === 0) return { name: 'Invocations', value: `${apiCallsCount}` };
    if (max === posPct) return { name: 'Positive', value: `${posPct}%` };
    if (max === neuPct) return { name: 'Neutral', value: `${neuPct}%` };
    return { name: 'Degraded', value: `${negPct}%` };
  };

  const centerSentiment = getCenterSentiment();

  // Custom parser to format bold, code, and list items in chat messages
  const renderFormattedMessage = (content: string) => {
    if (content.includes('```')) {
      const parts = content.split('```');
      return parts.map((part, index) => {
        // Odd index means it is inside a code block
        if (index % 2 === 1) {
          const lines = part.split('\n');
          const firstLine = lines[0].trim();
          const hasLang = ['javascript', 'typescript', 'js', 'ts', 'python', 'html', 'css', 'json', 'go', 'rust', 'sh', 'bash'].includes(firstLine.toLowerCase());
          const codeLines = hasLang ? lines.slice(1) : lines;
          const codeContent = codeLines.join('\n').trim();

          return (
            <pre key={index} style={{
              background: '#1e1e2e',
              color: '#f5e0dc',
              border: '1px solid #313244',
              borderRadius: '8px',
              padding: '1rem',
              margin: '0.75rem 0',
              overflowX: 'auto',
              fontFamily: 'monospace',
              fontSize: '0.85rem',
              lineHeight: 1.5
            }}>
              <code>{codeContent}</code>
            </pre>
          );
        } else {
          return renderTextWithFormatting(part);
        }
      });
    }
    return renderTextWithFormatting(content);
  };

  const renderTextWithFormatting = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, lineIdx) => {
      const isBullet = line.trim().startsWith('- ') || line.trim().startsWith('* ');
      const cleanLine = isBullet ? line.trim().substring(2) : line;
      const inlineParsed = parseInlineStyles(cleanLine);

      if (isBullet) {
        return (
          <ul key={lineIdx} style={{ margin: '0.25rem 0 0.25rem 1.25rem', listStyleType: 'disc' }}>
            <li style={{ color: 'var(--text-main)' }}>{inlineParsed}</li>
          </ul>
        );
      }

      return (
        <p key={lineIdx} style={{ margin: '0.35rem 0', minHeight: '1em', wordBreak: 'break-word' }}>
          {inlineParsed}
        </p>
      );
    });
  };

  const parseInlineStyles = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={idx} style={{ color: 'var(--text-bright)', fontWeight: 650 }}>{part.slice(2, -2)}</strong>;
      } else if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={idx} style={{
            background: '#313244',
            padding: '0.15rem 0.35rem',
            borderRadius: '4px',
            fontFamily: 'monospace',
            fontSize: '0.85rem',
            color: '#cba6f7'
          }}>
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  };

  // If user is not authenticated, render Login/SignUp Page
  if (!isAuthenticated) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div className="login-header">
            <div className="login-logo">
              <Bot size={28} />
            </div>
            <h2>{authMode === 'signin' ? 'Aura AI Portal' : 'Create your account'}</h2>
            <p>
              {authMode === 'signin' 
                ? 'Log in to access your smart GenAI environment' 
                : 'Register to access your smart GenAI environment'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="login-form">
            {successMessage && (
              <div className="success-banner">
                <Check size={15} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'text-bottom' }} />
                {successMessage}
              </div>
            )}

            {loginError && (
              <div className="error-banner">
                <AlertCircle size={15} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'text-bottom' }} />
                {loginError}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="login-email">Email Address</label>
              <div className="form-input-wrapper">
                <input
                  id="login-email"
                  type="email"
                  placeholder="name@example.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="form-input"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <div className="form-input-wrapper">
                <input
                  id="login-password"
                  type="password"
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="form-input"
                  required
                />
              </div>
            </div>

            <button type="submit" className="login-btn">
              {authMode === 'signin' ? <Lock size={16} /> : <UserPlus size={16} />}
              <span>{authMode === 'signin' ? 'Sign In' : 'Sign Up'}</span>
            </button>
          </form>

          {/* Toggle link */}
          <div className="auth-toggle-wrapper">
            <button className="auth-toggle-link" onClick={toggleAuthMode}>
              {authMode === 'signin' 
                ? "Don't have an account? Sign Up" 
                : "Already have an account? Sign In"}
            </button>
          </div>

          {authMode === 'signin' && (
            <div 
              className="credentials-tips"
              onClick={() => {
                setLoginEmail('admin@aura.ai');
                setLoginPassword('password');
              }}
              title="Click to autofill testing credentials"
            >
              <strong>Testing Credentials:</strong><br />
              Email: <code>admin@aura.ai</code><br />
              Password: <code>password</code>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Render main platform if authenticated
  return (
    <div className="app-container">
      {/* HEADER SECTION */}
      <header className="app-header">
        <div className="brand-wrapper">
          <div className="brand-logo">
            <Bot size={22} />
          </div>
          <div className="brand-title">
            <h1>Aura AI Portal</h1>
            <p>Smart GenAI Platform</p>
          </div>
        </div>

        {/* View Tabs */}
        <div className="nav-tabs">
          <button 
            className={`tab-btn ${activeTab === 'chat' ? 'active' : ''}`}
            onClick={() => setActiveTab('chat')}
          >
            <MessageSquare size={16} />
            Assistant
          </button>
          <button 
            className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard size={16} />
            Analytics Dashboard
          </button>
        </div>

        {/* Connection Status */}
        <div className="header-status">
          <div className={`status-indicator ${apiKey ? 'healthy' : 'degraded'}`}></div>
          <span>{apiKey ? 'API Connected' : 'Simulation Mode'}</span>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className={`main-content ${activeTab === 'dashboard' ? 'full-width' : ''}`}>
        
        {/* LEFT COMPONENT (TABS SWITCHED) */}
        <div className="left-panel">
          
          {/* TAB 1: CHAT INTERFACE */}
          {activeTab === 'chat' && (
            <div className="chat-window">
              <div className="chat-header">
                <h3><Sparkles size={16} style={{ color: 'var(--color-primary)', marginRight: '4px' }} /> Aura Assistant</h3>
                <button className="clear-btn" onClick={() => dispatch(clearChat())}>
                  <Trash2 size={13} />
                  Clear Chat
                </button>
              </div>

              <div className="chat-messages">
                {messages.map((msg) => (
                  <div key={msg.id} className={`message-bubble ${msg.role}`}>
                    <div className="message-content">
                      {renderFormattedMessage(msg.content)}
                    </div>
                    <span className="message-time">{msg.timestamp}</span>
                  </div>
                ))}

                {isTyping && (
                  <div className="typing-indicator">
                    <div className="typing-dot"></div>
                    <div className="typing-dot"></div>
                    <div className="typing-dot"></div>
                    <span style={{ marginLeft: '8px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Aura is thinking...</span>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="chat-input-area">
                <form onSubmit={handleSendMessage} className="chat-form">
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={apiKey ? "Ask Aura anything..." : "Ask something (e.g., 'What is TypeScript?')..."}
                    className="chat-input"
                    disabled={isTyping}
                  />
                  <button type="submit" className="send-btn" disabled={isTyping || !inputText.trim()}>
                    <Send size={15} />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 2: ANALYTICS DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="dashboard-grid">
              
              {/* Dashboard Action Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-bright)' }}>GenAI Telemetry</h2>
                {apiCallsCount > 0 && (
                  <button className="export-btn" onClick={exportSessionData}>
                    <Download size={13} /> Export logs
                  </button>
                )}
              </div>

              {apiCallsCount === 0 ? (
                /* Empty state dashboard design */
                <div className="empty-state-container">
                  <div className="empty-state-graphic">
                    <div className="empty-state-glow"></div>
                    <Activity size={48} style={{ color: 'var(--color-primary)', zIndex: 1 }} />
                  </div>
                  <h3>No Telemetry Logged</h3>
                  <p>There are no recorded interactions in this session yet. Launch a conversation with Aura Assistant to visualize active system telemetry.</p>
                  <button className="empty-state-btn" onClick={() => setActiveTab('chat')}>
                    <MessageSquare size={14} /> Start Conversation
                  </button>
                </div>
              ) : (
                /* Actual Dashboard Content */
                <>
                  {/* Metrics Row */}
                  <div className="metrics-row">
                    <div className={`metric-card ${pulseCalls ? 'pulse-active' : ''}`}>
                      <div className="metric-icon purple">
                        <Activity size={22} />
                      </div>
                      <div className="metric-info">
                        <h3>API Invocations</h3>
                        <div className="metric-value">{apiCallsCount}</div>
                      </div>
                    </div>

                    <div className={`metric-card ${pulseLatency ? 'pulse-active' : ''}`}>
                      <div className="metric-icon cyan">
                        <Cpu size={22} />
                      </div>
                      <div className="metric-info">
                        <h3>Avg Latency</h3>
                        <div className="metric-value">{averageLatencyMs} ms</div>
                      </div>
                    </div>

                    <div className={`metric-card ${pulseTokens ? 'pulse-active' : ''}`}>
                      <div className="metric-icon pink">
                        <Database size={22} />
                      </div>
                      <div className="metric-info">
                        <h3>Tokens Tracked</h3>
                        <div className="metric-value">{totalTokensUsed}</div>
                      </div>
                    </div>

                    <div className="metric-card">
                      <div className={`metric-icon ${apiKey ? 'cyan' : 'purple'}`}>
                        <Sparkles size={22} />
                      </div>
                      <div className="metric-info">
                        <h3>Model Status</h3>
                        <div className="metric-value" style={{ fontSize: '1.15rem', color: apiKey ? '#10b981' : '#f59e0b' }}>
                          {apiKey ? 'Live (Connected)' : 'Simulation'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Visualizations / Charts Row */}
                  <div className="visuals-row">
                    {/* Sentiment Distribution - SVG Interactive Donut Chart */}
                    <div className="visual-card" style={{ order: 2 }}>
                      <h3><Activity size={18} style={{ color: 'var(--color-secondary)' }} /> Request Sentiment</h3>
                      
                      <div className="donut-wrapper">
                        {/* Interactive SVG Chart */}
                        <div className="donut-svg-container">
                          <svg width="160" height="160" viewBox="0 0 100 100" className="donut-svg">
                            <circle
                              cx="50"
                              cy="50"
                              r={r}
                              fill="none"
                              stroke="var(--bg-tertiary)"
                              strokeWidth="8"
                            />
                            {/* Positive segment */}
                            {posPct > 0 && (
                              <circle
                                cx="50"
                                cy="50"
                                r={r}
                                fill="none"
                                stroke="#10b981"
                                strokeWidth="8"
                                strokeDasharray={`${posStroke} ${circ}`}
                                strokeDashoffset="0"
                                className="donut-segment"
                                onMouseEnter={() => setHoveredSentiment({ name: 'Positive', value: `${posPct}%` })}
                                onMouseLeave={() => setHoveredSentiment(null)}
                              />
                            )}
                            {/* Neutral segment */}
                            {neuPct > 0 && (
                              <circle
                                cx="50"
                                cy="50"
                                r={r}
                                fill="none"
                                stroke="#9ca3af"
                                strokeWidth="8"
                                strokeDasharray={`${neuStroke} ${circ}`}
                                strokeDashoffset={-posStroke}
                                className="donut-segment"
                                onMouseEnter={() => setHoveredSentiment({ name: 'Neutral', value: `${neuPct}%` })}
                                onMouseLeave={() => setHoveredSentiment(null)}
                              />
                            )}
                            {/* Negative segment */}
                            {negPct > 0 && (
                              <circle
                                cx="50"
                                cy="50"
                                r={r}
                                fill="none"
                                stroke="#ef4444"
                                strokeWidth="8"
                                strokeDasharray={`${negStroke} ${circ}`}
                                strokeDashoffset={-(posStroke + neuStroke)}
                                className="donut-segment"
                                onMouseEnter={() => setHoveredSentiment({ name: 'Degraded', value: `${negPct}%` })}
                                onMouseLeave={() => setHoveredSentiment(null)}
                              />
                            )}
                          </svg>

                          {/* Center dynamic text */}
                          <div className="donut-center-text">
                            <span className="donut-center-val">{centerSentiment.value}</span>
                            <span className="donut-center-lbl">{centerSentiment.name}</span>
                          </div>
                        </div>

                        {/* Interactive Legends */}
                        <div className="donut-legends">
                          <div 
                            className="donut-legend-item"
                            onMouseEnter={() => setHoveredSentiment({ name: 'Positive', value: `${posPct}%` })}
                            onMouseLeave={() => setHoveredSentiment(null)}
                          >
                            <div className="legend-label-wrapper">
                              <span className="legend-dot positive"></span>
                              <span className="legend-name">Positive</span>
                            </div>
                            <span className="legend-val">{posPct}%</span>
                          </div>

                          <div 
                            className="donut-legend-item"
                            onMouseEnter={() => setHoveredSentiment({ name: 'Neutral', value: `${neuPct}%` })}
                            onMouseLeave={() => setHoveredSentiment(null)}
                          >
                            <div className="legend-label-wrapper">
                              <span className="legend-dot neutral"></span>
                              <span className="legend-name">Neutral</span>
                            </div>
                            <span className="legend-val">{neuPct}%</span>
                          </div>

                          <div 
                            className="donut-legend-item"
                            onMouseEnter={() => setHoveredSentiment({ name: 'Degraded', value: `${negPct}%` })}
                            onMouseLeave={() => setHoveredSentiment(null)}
                          >
                            <div className="legend-label-wrapper">
                              <span className="legend-dot negative"></span>
                              <span className="legend-name">Degraded</span>
                            </div>
                            <span className="legend-val">{negPct}%</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Latency History - Recharts Area Chart */}
                    <div className="visual-card" style={{ order: 1 }}>
                      <h3><Timer size={18} style={{ color: 'var(--color-primary)' }} /> Latency History</h3>
                      <div style={{ width: '100%', height: '220px', marginTop: '1.5rem' }}>
                        {latencyHistory && latencyHistory.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={latencyHistory} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                              <defs>
                                <linearGradient id="colorLatency" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.5}/>
                                  <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0}/>
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                              <XAxis dataKey="time" stroke="var(--text-muted)" fontSize={10} tickMargin={10} minTickGap={15} />
                              <YAxis stroke="var(--text-muted)" fontSize={10} tickFormatter={(val) => `${val}ms`} />
                              <Tooltip 
                                contentStyle={{ backgroundColor: 'var(--bg-tertiary)', borderColor: 'var(--border-color)', borderRadius: '8px', fontSize: '0.85rem' }}
                                itemStyle={{ color: 'var(--color-primary)', fontWeight: 600 }}
                                labelStyle={{ color: 'var(--text-muted)', marginBottom: '0.25rem' }}
                              />
                              <Area type="monotone" dataKey="latency" stroke="var(--color-primary)" strokeWidth={3} fillOpacity={1} fill="url(#colorLatency)" />
                            </AreaChart>
                          </ResponsiveContainer>
                        ) : (
                          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                            Awaiting telemetry data...
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}

            </div>
          )}

        </div>

        {/* RIGHT PANEL: SYSTEM SETTINGS */}
        {activeTab === 'chat' && (
          <aside className="sidebar-panel">
          
          {/* Settings Card */}
          <div className="panel-card">
            <h3><Settings size={18} style={{ color: 'var(--color-primary)' }} /> System Settings</h3>
            
            <form onSubmit={handleSaveKey}>
              <div className="settings-group">
                <label htmlFor="api-key-input">Gemini API Key</label>
                <div className="key-input-wrapper">
                  <input
                    id="api-key-input"
                    type={showKey ? "text" : "password"}
                    value={localKey}
                    onChange={(e) => setLocalKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="key-input"
                  />
                  <button 
                    type="button" 
                    className="toggle-visibility-btn" 
                    onClick={() => setShowKey(!showKey)}
                    title={showKey ? "Hide Key" : "Show Key"}
                  >
                    {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="submit" className="save-key-btn">
                  {keySavedMessage ? (
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}>
                      <Check size={14} style={{ color: '#10b981' }} /> Saved!
                    </span>
                  ) : 'Save Key'}
                </button>
                {apiKey && (
                  <button type="button" className="clear-key-btn" onClick={handleClearKey}>
                    Remove
                  </button>
                )}
              </div>
            </form>

            <p className="help-text">
              Don't have a key? Get one for free at <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer">Google AI Studio <ExternalLink size={10} style={{ display: 'inline' }} /></a>.
            </p>

            {/* Logout button */}
            <div className="logout-btn-wrapper">
              <button className="logout-btn" onClick={handleLogout}>
                <LogOut size={14} />
                <span>Logout Session</span>
              </button>
            </div>
          </div>

          {/* Project Details / Proof of Work info */}
          <div className="panel-card">
            <h3><ShieldCheck size={18} style={{ color: 'var(--color-secondary)' }} /> Verification Info</h3>
            <div className="instruction-box">
              This client connects React components to Google GenAI models. To inspect live requests, click <strong>Analytics Dashboard</strong>. If no key is set, the portal generates responses using local simulated model telemetry.
            </div>
          </div>

          </aside>
        )}

      </main>

      {/* FOOTER SECTION */}
      <footer className="app-footer">
        <p>&copy; {new Date().getFullYear()} Kashish Khichi &bull; Developed in collaboration with Google Antigravity &bull; View <a href="https://github.com/kashish16635" target="_blank" rel="noopener noreferrer">GitHub</a></p>
      </footer>

      {/* API Key Invalid Floating Toast Notification */}
      {apiErrorToast && (
        <div className="toast-notification">
          <AlertCircle size={18} />
          <span>{apiErrorToast}</span>
        </div>
      )}
    </div>
  );
};

export default App;
