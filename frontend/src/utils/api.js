import axios from 'axios';
import { messages } from "./messages.js";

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
// For plain links and images that cannot go through axios (profile photos).
export const API_BASE_URL = baseURL;

const API = axios.create({
  baseURL,
  withCredentials: true,
  headers: { 'X-Requested-With': 'TraiSki' },
  // A request that gets no answer for this long fails with a clear message
  // instead of spinning forever (uploads get longer; see studentApi.js).
  timeout: 30_000,
});

// The server ended this sign-in (expired, or the account was archived):
// tell the app so it can return to the login page.
export const sessionEndedEvent = 'traiski:session-ended';
// The server asks for agreement to the Privacy Notice and Terms of Use first.
export const privacyRequiredEvent = 'traiski:privacy-required';
// The password was right but the login is not finished (a temporary password
// to change, the Privacy Notice to agree to, an authenticator app to link).
// The server refuses everything but those steps, so the app goes back to the
// open one instead of showing a portal it cannot load.
export const pendingLoginEvent = 'traiski:pending-login';

// Why this tab was logged out, shown once on the login page.
const signOutNoticeKey = 'traiski-signout-notice';

export function setSignOutNotice(message) {
  try {
    sessionStorage.setItem(signOutNoticeKey, message);
  } catch {
    // The sign-out still happens; only the explanation is lost.
  }
}

export function readSignOutNotice() {
  try {
    return sessionStorage.getItem(signOutNoticeKey) || '';
  } catch {
    return '';
  }
}

export function clearSignOutNotice() {
  try {
    sessionStorage.removeItem(signOutNoticeKey);
  } catch {
    // Nothing saved to clear.
  }
}

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.data?.code === 'SESSION_ENDED' && localStorage.getItem('user')) {
      // Another device, or "Session ended by administrator." (Login Activity).
      setSignOutNotice(
        ['OTHER_DEVICE', 'ADMINISTRATOR'].includes(error.response.data.reason)
          ? error.response.data.message
          : messages.sessionExpired,
      );
      window.dispatchEvent(new Event(sessionEndedEvent));
    }
    if (error.response?.data?.code === 'PRIVACY_REQUIRED' && localStorage.getItem('user')) {
      window.dispatchEvent(new Event(privacyRequiredEvent));
    }
    if (error.response?.data?.code === 'PENDING_LOGIN' && localStorage.getItem('user')) {
      window.dispatchEvent(new Event(pendingLoginEvent));
    }
    return Promise.reject(error);
  }
);

export default API;
