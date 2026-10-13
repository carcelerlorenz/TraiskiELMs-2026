import axios from 'axios';

// Where the backend API lives. Set VITE_API_URL when building for a server
// (e.g. VITE_API_URL=https://api.your-school.edu.ph/api). Without it, the dev
// server talks to the local backend and a production build uses /api on the
// same site as the frontend.
const baseURL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:4000/api' : '/api');

// The sign-in lives in an httpOnly cookie set by the server, which scripts
// on the page cannot read. The browser sends it with every request
// (withCredentials); the X-Requested-With header tells the server a change
// really comes from this app, not from another website.
const API = axios.create({
  baseURL,
  withCredentials: true,
  headers: { 'X-Requested-With': 'TraiSki' },
  // A request that gets no answer for this long fails with a clear message
  // instead of spinning forever (uploads get longer; see studentApi.js).
  timeout: 30_000,
});

// The server ended this sign-in (expired, or the account was deactivated):
// tell the app so it can return to the login page.
export const sessionEndedEvent = 'traiski:session-ended';

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.data?.code === 'SESSION_ENDED' && localStorage.getItem('user')) {
      window.dispatchEvent(new Event(sessionEndedEvent));
    }
    return Promise.reject(error);
  }
);

export default API;
