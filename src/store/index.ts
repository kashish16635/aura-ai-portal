import { configureStore } from '@reduxjs/toolkit';
import chatReducer from './chatSlice';
import dashboardReducer from './dashboardSlice';

export const store = configureStore({
  reducer: {
    chat: chatReducer,
    dashboard: dashboardReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
