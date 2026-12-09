import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SUPPORTED_LANGUAGES } from '../utils/languages';

vi.mock('../services/firebase', () => ({
  app: null,
  auth: null,
  db: null,
  storage: null,
  appCheck: null,
  isFirebaseConfigured: false,
  isDevDemoAuthAllowed: true,
}));

import App from '../App';

describe("Hunter's Shield Onboarding & Core Navigation", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('lists all 10 supported languages in the exact approved order', () => {
    expect(SUPPORTED_LANGUAGES.map((l) => l.englishName)).toEqual([
      'English',
      'Hindi',
      'Tamil',
      'Telugu',
      'Kannada',
      'Malayalam',
      'Bengali',
      'Marathi',
      'Gujarati',
      'Punjabi',
    ]);
  });

  it('redirects unauthenticated users from protected /dashboard to /auth', async () => {
    window.history.pushState({}, '', '/dashboard');
    render(<App />);
    expect(await screen.findByText(/Welcome back/i)).toBeInTheDocument();
  });

  it('navigates Splash -> Language -> Auth -> Dashboard and core modules', async () => {
    window.history.pushState({}, '', '/');
    render(<App />);

    // Screen 1: Splash
    expect(screen.getByText(/Pause/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Get started/i }));

    // Screen 2: Language Selection
    expect(
      screen.getByRole('heading', { level: 1, name: /Choose your language/i }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /हिन्दी/i }));
    expect(screen.getByText(/Your language:/i)).toHaveTextContent('Hindi');
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    // Screen 3: Login & Signup (including Google Sign-In button)
    expect(screen.getByText(/Welcome back/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue with Google/i })).toBeInTheDocument();

    // Enter Local Prototype Mode in test environment
    fireEvent.click(screen.getByRole('button', { name: /Continue in Local Prototype Mode/i }));

    // Screen 4: Home Dashboard
    expect(await screen.findByText(/Scan & Pay/i)).toBeInTheDocument();
    expect(screen.getByText(/Pay to Number/i)).toBeInTheDocument();
    expect(screen.getByText(/Recharge & bill payments/i)).toBeInTheDocument();

    // Clicking Notifications opens the notification panel instead of navigating away
    const notifButtons = screen.getAllByRole('button', { name: /Notifications/i });
    fireEvent.click(notifButtons[0]);
    expect(await screen.findByRole('dialog', { name: /Recent Notifications/i })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });

    // Navigate to Scam Exposure Detection
    fireEvent.click(screen.getByRole('link', { name: /Scam Exposure/i }));
    expect(
      await screen.findByText(/Check a Suspicious Call, Message, or QR/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Speak context using microphone/i }),
    ).toBeInTheDocument();

    // Navigate to Transaction Fraud Check
    fireEvent.click(screen.getByRole('link', { name: /Fraud Check/i }));
    expect(
      await screen.findByText(/Assess Transaction Fraud Risk Before Paying/i),
    ).toBeInTheDocument();

    // Navigate to Safety Assistant
    fireEvent.click(screen.getByRole('link', { name: /Safety Assistant/i }));
    expect(
      await screen.findByRole('heading', { level: 1, name: /Safety Assistant/i }),
    ).toBeInTheDocument();

    // Navigate to Settings and verify profile fields + compact language select
    fireEvent.click(screen.getByRole('link', { name: /Settings/i }));
    expect(await screen.findByRole('heading', { level: 1, name: /Settings/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Phone Number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Preferred Language/i)).toBeInTheDocument();
  });
});
