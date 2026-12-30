import type { DemoScenario } from '../types/brief';

export const MAX_INPUT_CHARS = 25000;

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'vague-website',
    title: 'Vague Website',
    badge: 'Benchmark',
    channel: 'WhatsApp DM',
    description: 'The classic 5-word benchmark request: 1 confirmed fact, 2 subjective traps, 5 missing decisions.',
    rawText: 'Build a modern website quickly.',
  },
  {
    id: 'partial-mobile-app',
    title: 'Partial Mobile App',
    badge: 'Mixed Scope',
    channel: 'Slack / Chat',
    description: 'Partially specified fitness studio mobile app with concrete features alongside vague adjectives and missing ownership.',
    rawText:
      'Hey! We need a clean, intuitive mobile app for iOS and Android for our local yoga studio. Members should be able to sign up with login, browse the weekly schedule, and book classes with Stripe payments. Keep the UI simple and modern, and try to keep it affordable. Hoping to launch within 6 weeks — let us know when we can get it working properly!',
  },
  {
    id: 'detailed-landing-page',
    title: 'Detailed Landing Page',
    badge: 'High Clarity',
    channel: 'Client Email',
    description: 'Well-scoped B2B SaaS launch page with explicit pages, copy ownership, hosting, deadline, and budget.',
    rawText:
      'Hi team,\n\nWe need a responsive marketing landing page built in React and Tailwind CSS for our Q2 product launch. Structure: 4 sections (Hero, Features, Pricing table, and Contact form with email capture) plus a separate Privacy Policy page.\n\nOur designer will provide the finalized Figma file, brand colors (#1E40AF navy), logos, and all website copy by Monday. Please deploy to our Vercel account, configure custom domain DNS, and ensure mobile QA and basic SEO meta tags before sign-off.\n\nTarget launch deadline is May 18, 2026 and our approved budget is $2,500. Make the animations feel sleek and polished.\n\nBest,\nPriya',
  },
];
