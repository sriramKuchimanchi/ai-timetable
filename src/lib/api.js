import axios from 'axios';
import { supabase } from './supabaseClient';

/**
 * Axios instance pointing at the Supabase Edge Function that performs admin
 * user management (creating teacher/student/parent accounts). Every request
 * carries the current session JWT so the edge function can authorize via the
 * service role key while still identifying the caller.
 */
const api = axios.create({
  baseURL: `${import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co'}/functions/v1`,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  const { data } = await supabase.auth.getSession();
  if (data?.session?.access_token) {
    config.headers.Authorization = `Bearer ${data.session.access_token}`;
  }
  config.headers['x-client-info'] = 'mca-hub';
  return config;
});

export default api;
