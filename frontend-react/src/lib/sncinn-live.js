// Is SNCInn (the hotel app and its website under /sncinn) part of this build?
//
// SNCInn is not launched yet, so the deployed site leaves it out: no /sncinn
// pages, no SNCInn link in the navbar, no SNCInn product page, and its
// pictures and video are removed from the build (see vite.config.js).
// It stays on while developing (npm run dev), so the team can keep working on it.
//
// To launch it, set VITE_SNCINN_LIVE=true for the build (in the GitHub
// repository: Settings, Secrets and variables, Actions, Variables).
export const SNCINN_LIVE = import.meta.env.DEV || import.meta.env.VITE_SNCINN_LIVE === 'true'
