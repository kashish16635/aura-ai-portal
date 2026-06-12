import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

interface DashboardState {
  apiKey: string;
  totalTokensUsed: number;
  apiCallsCount: number;
  averageLatencyMs: number;
  sentimentDistribution: {
    positive: number;
    neutral: number;
    negative: number;
  };
  systemStatus: 'healthy' | 'degraded' | 'offline';
  isAuthenticated: boolean;
  currentUser: string | null;
  latencyHistory: { time: string; latency: number }[];
}

const initialState: DashboardState = {
  apiKey: localStorage.getItem('AURA_API_KEY') || '',
  totalTokensUsed: parseInt(localStorage.getItem('AURA_TOKENS') || '0', 10),
  apiCallsCount: parseInt(localStorage.getItem('AURA_CALLS') || '0', 10),
  averageLatencyMs: parseInt(localStorage.getItem('AURA_LATENCY') || '0', 10), // start from 0 if no calls
  sentimentDistribution: {
    positive: 0,
    neutral: 0,
    negative: 0,
  }, // start at 0 if no calls, we will populate it as messages are sent
  systemStatus: 'healthy',
  isAuthenticated: !!localStorage.getItem('AURA_USER'),
  currentUser: localStorage.getItem('AURA_USER'),
  latencyHistory: JSON.parse(localStorage.getItem('AURA_LATENCY_HISTORY') || '[]'),
};

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    setApiKey: (state, action: PayloadAction<string>) => {
      state.apiKey = action.payload;
      localStorage.setItem('AURA_API_KEY', action.payload);
    },
    clearApiKey: (state) => {
      state.apiKey = '';
      localStorage.removeItem('AURA_API_KEY');
    },
    recordApiCall: (state, action: PayloadAction<{ tokens: number; latencyMs: number }>) => {
      const newCalls = state.apiCallsCount + 1;
      const newTokens = state.totalTokensUsed + action.payload.tokens;
      
      // Update average latency
      const newLatency = state.apiCallsCount === 0 
        ? action.payload.latencyMs 
        : Math.round((state.averageLatencyMs * state.apiCallsCount + action.payload.latencyMs) / newCalls);

      state.apiCallsCount = newCalls;
      state.totalTokensUsed = newTokens;
      state.averageLatencyMs = newLatency;

      localStorage.setItem('AURA_CALLS', newCalls.toString());
      localStorage.setItem('AURA_TOKENS', newTokens.toString());
      localStorage.setItem('AURA_LATENCY', newLatency.toString());

      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      state.latencyHistory.push({ time: timeStr, latency: action.payload.latencyMs });
      if (state.latencyHistory.length > 20) {
        state.latencyHistory.shift();
      }
      localStorage.setItem('AURA_LATENCY_HISTORY', JSON.stringify(state.latencyHistory));
    },
    updateSentiment: (state, action: PayloadAction<{ positive: number; neutral: number; negative: number }>) => {
      state.sentimentDistribution = action.payload;
    },
    setSystemStatus: (state, action: PayloadAction<'healthy' | 'degraded' | 'offline'>) => {
      state.systemStatus = action.payload;
    },
    login: (state, action: PayloadAction<{ email: string }>) => {
      state.isAuthenticated = true;
      state.currentUser = action.payload.email;
      localStorage.setItem('AURA_USER', action.payload.email);
    },
    logout: (state) => {
      state.isAuthenticated = false;
      state.currentUser = null;
      state.apiKey = '';
      state.totalTokensUsed = 0;
      state.apiCallsCount = 0;
      state.averageLatencyMs = 0;
      state.sentimentDistribution = { positive: 0, neutral: 0, negative: 0 };
      state.latencyHistory = [];
      localStorage.removeItem('AURA_USER');
      localStorage.removeItem('AURA_API_KEY');
      localStorage.removeItem('AURA_CALLS');
      localStorage.removeItem('AURA_TOKENS');
      localStorage.removeItem('AURA_LATENCY');
      localStorage.removeItem('AURA_LATENCY_HISTORY');
    },
  },
});

export const { 
  setApiKey, 
  clearApiKey, 
  recordApiCall, 
  updateSentiment, 
  setSystemStatus,
  login,
  logout
} = dashboardSlice.actions;
export default dashboardSlice.reducer;
