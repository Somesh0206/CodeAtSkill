import type { ScopingDimensionMeta, VagueClass } from '../types/brief';

export const SCOPING_DIMENSIONS: ScopingDimensionMeta[] = [
  {
    id: 'primary_deliverable',
    label: 'Primary Deliverable',
    shortLabel: 'Deliverable',
    defaultMissingSummary: 'To be confirmed — deliverable type (website, mobile app, web app, API) not stated.',
    defaultMissingQuestion: 'What exact product or deliverable are we building (e.g., marketing website, web app, or mobile app)?',
    defaultPriority: 'High',
    briefPrompt: 'Core product or artifact being built',
  },
  {
    id: 'pages_structure',
    label: 'Pages & Structure',
    shortLabel: 'Pages / Screens',
    defaultMissingSummary: 'To be confirmed — number of pages/screens and navigation hierarchy unspecified.',
    defaultMissingQuestion: 'Which exact pages or screens do you need (e.g., Home, About, Services, Contact)?',
    defaultPriority: 'High',
    briefPrompt: 'Exact pages, screens, sections, or navigation hierarchy',
  },
  {
    id: 'core_features',
    label: 'Core Features',
    shortLabel: 'Features',
    defaultMissingSummary: 'To be confirmed — forms, login, e-commerce, CMS, or interactive workflows not stated.',
    defaultMissingQuestion: 'What specific interactive features are required (e.g., contact form, user login, payments, CMS, admin panel)?',
    defaultPriority: 'High',
    briefPrompt: 'Confirmed functional capabilities and integrations',
  },
  {
    id: 'timeline_deadline',
    label: 'Timeline / Deadline',
    shortLabel: 'Timeline',
    defaultMissingSummary: 'To be confirmed — no target launch date, milestone schedule, or acceptable week range stated.',
    defaultMissingQuestion: 'Do you have a target launch date or milestone timeline we should plan around?',
    defaultPriority: 'High',
    briefPrompt: 'Target delivery dates, milestones, or time constraints',
  },
  {
    id: 'aesthetic_direction',
    label: 'Aesthetic Direction',
    shortLabel: 'Design / Style',
    defaultMissingSummary: 'To be confirmed — visual references, brand guidelines, color palette, or wireframes not provided.',
    defaultMissingQuestion: 'Do you have brand guidelines, a Figma mockup, or 2–3 reference sites whose visual style you like?',
    defaultPriority: 'Medium',
    briefPrompt: 'Visual design system, references, and brand styling',
  },
  {
    id: 'content_ownership',
    label: 'Content Ownership',
    shortLabel: 'Content & Assets',
    defaultMissingSummary: 'To be confirmed — who provides copy, logos, photography, and domain/asset access.',
    defaultMissingQuestion: 'Will you supply the written copy, logos, and images, or should content creation be scoped separately?',
    defaultPriority: 'Medium',
    briefPrompt: 'Responsibility for copywriting, brand assets, media, and accounts',
  },
  {
    id: 'definition_of_done',
    label: 'Definition of Done',
    shortLabel: 'Done Criteria',
    defaultMissingSummary: 'To be confirmed — hosting setup, mobile QA, SEO basics, and final approval criteria.',
    defaultMissingQuestion: 'What does "done" include—code handoff only, or also hosting deployment, domain DNS, mobile QA, and SEO setup?',
    defaultPriority: 'Medium',
    briefPrompt: 'Deployment target, QA expectations, SEO, and sign-off criteria',
  },
  {
    id: 'budget_constraints',
    label: 'Budget / Constraints',
    shortLabel: 'Budget & Stack',
    defaultMissingSummary: 'To be confirmed — no budget range, tech stack, platform, or browser constraints mentioned.',
    defaultMissingQuestion: 'Do you have an approved budget range or any technical/platform constraints (e.g., React, WordPress, Shopify, iOS/Android)?',
    defaultPriority: 'Low',
    briefPrompt: 'Budget ceiling, technical stack, platform, and compliance constraints',
  },
];

export interface VagueLexiconEntry {
  pattern: RegExp;
  vagueClass: VagueClass;
  dimensionId: ScopingDimensionMeta['id'];
  reason: string;
  questionTemplate: (quotedTerm: string) => string;
}

export const VAGUE_LEXICON: VagueLexiconEntry[] = [
  // Design adjectives
  {
    pattern: /\b(modern|clean|sleek|pretty|trendy|minimal|minimalist|polished|aesthetic|stunning|attractive|fresh|cool|nice-looking|professional-looking|professional look)\b/gi,
    vagueClass: 'Design',
    dimensionId: 'aesthetic_direction',
    reason: 'Subjective design descriptor — requires reference links, brand colors, or layout examples to avoid redesign cycles.',
    questionTemplate: (q) => `You mentioned "${q}" — could you share 2–3 reference sites, brand colors, or layout styles that match what you have in mind?`,
  },
  // Speed / urgency words
  {
    pattern: /\b(as soon as possible|right away|quickly|fast|asap|urgent|urgently|soon|immediately|rush|tight turnaround|super fast)\b/gi,
    vagueClass: 'Speed',
    dimensionId: 'timeline_deadline',
    reason: 'Unquantified urgency — could mean 48 hours or 3 weeks. Requires an explicit target date or week range.',
    questionTemplate: (q) => `You mentioned "${q}" — do you have a specific launch date or acceptable week range in mind?`,
  },
  // Complexity modifiers
  {
    pattern: /\b(simple|basic features|basic|easy|intuitive|user-friendly|user friendly|robust|scalable|standard|full-featured|seamless|smooth)\b/gi,
    vagueClass: 'Complexity',
    dimensionId: 'core_features',
    reason: 'Unbounded complexity modifier — hides unspoken feature expectations and architecture requirements.',
    questionTemplate: (q) => `You described the scope as "${q}" — which specific user actions or features must work on day one versus later?`,
  },
  // Budget adjectives
  {
    pattern: /\b(affordable|cheap|budget-friendly|budget friendly|reasonable price|reasonable|low-cost|low cost|cost-effective|fair price|inexpensive)\b/gi,
    vagueClass: 'Budget',
    dimensionId: 'budget_constraints',
    reason: 'Subjective cost expectation — "affordable" varies widely; requires a concrete budget range before proposing scope.',
    questionTemplate: (q) => `You mentioned keeping it "${q}" — what budget range are you targeting so we can right-size the deliverables?`,
  },
  // Done-state vagueness
  {
    pattern: /\b(working properly|ready to go|ready for launch|good to go|fully functional|just work|work smoothly)\b/gi,
    vagueClass: 'DoneState',
    dimensionId: 'definition_of_done',
    reason: 'Undefined acceptance criteria — unclear whether handoff includes live hosting, DNS, SEO, or browser QA.',
    questionTemplate: (q) => `You mentioned getting it "${q}" — does final handoff include live deployment, domain setup, mobile QA, and SEO checks?`,
  },
];

// Pass 1 & 2 Concrete Pattern Banks
export const DELIVERABLE_PATTERNS: RegExp[] = [
  /\b(?:build|create|design|develop|make|need|want)\s+(?:a|an|our|my|the)?\s*(?:[\w-]+\s+){0,3}?(?:marketing\s+landing\s+page|landing\s+page|e-?commerce\s+(?:store|site|website|platform)|web\s+app(?:lication)?|mobile\s+app(?:lication)?|saas\s+(?:dashboard|app|platform)|admin\s+dashboard|portfolio\s+(?:site|website)|brochure\s+(?:site|website)|chrome\s+extension|browser\s+extension|website|web\s+site|webapp|storefront|dashboard|portal|blog|platform|mvp|api)\b/gi,
  /\b(?:marketing\s+landing\s+page|landing\s+page|e-?commerce\s+(?:store|site|website)|web\s+app(?:lication)?|mobile\s+app(?:lication)?|ios\s+and\s+android\s+app|saas\s+platform|admin\s+dashboard|portfolio\s+website|chrome\s+extension|website|storefront|webapp)\b/gi,
];

export const EXPLICIT_DATE_PATTERNS: RegExp[] = [
  // Month Day(, Year) e.g. May 18, 2026 or June 5th
  /\b(?:by\s+|on\s+|before\s+|deadline(?:\s+is)?\s+|launch(?:\s+date)?(?:\s+is)?\s+)?(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?\b/gi,
  // Day Month (Year) e.g. 15 May 2026
  /\b(?:by\s+|before\s+|on\s+)?\d{1,2}(?:st|nd|rd|th)?\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\s+\d{4})?\b/gi,
  // ISO or numeric date e.g. 2026-05-18 or 05/18/2026
  /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/g,
  // Relative concrete duration e.g. within 6 weeks, in 10 days, 2–3 weeks
  /\b(?:within|in|over|around|for)\s+\d+(?:\s*[-–to]+\s*\d+)?\s+(?:business\s+)?(?:days?|weeks?|months?|hours?)\b/gi,
  // Specific weekday deadline e.g. by Friday, before next Tuesday
  /\b(?:by|before|on)\s+(?:this\s+|next\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi,
  // Quarter target e.g. Q2 launch
  /\bQ[1-4](?:\s+\d{4})?\s+(?:launch|release|deadline|delivery|product\s+launch)\b/gi,
];

export const PAGES_STRUCTURE_PATTERNS: RegExp[] = [
  // Explicit count of pages/screens/sections e.g. "4 sections (Hero, Features...)" or "5 pages"
  /\b\d+\s+(?:pages?|screens?|sections?|views?|tabs?)(?:\s*\([^)]{2,120}\))?/gi,
  // Explicit "separate X page" or "X, Y, and Z pages"
  /\b(?:separate\s+)?(?:home|about(?:\s+us)?|services?|pricing(?:\s+table)?|contact(?:\s+us)?|faq|blog|privacy\s+policy|terms(?:\s+of\s+service)?|portfolio|testimonials?|careers?|checkout|cart|profile|settings?)\s+(?:page|screen|section|tab)\b/gi,
  // Single-page / multi-page explicit architecture
  /\b(?:single[- ]page|one[- ]page|multi[- ]page)\s+(?:site|website|app|layout)\b/gi,
  // Sitemap / navigation hierarchy list
  /\b(?:pages?|screens?|sections?|structure)\s*:\s*[^.\n]{4,140}/gi,
];

export const FEATURE_PATTERNS: RegExp[] = [
  /\b(?:user\s+)?(?:login|sign[- ]?up|sign[- ]?in|authentication|auth|oauth|role[- ]based\s+access)\b/gi,
  /\b(?:contact\s+form(?:\s+with\s+email\s+capture)?|lead\s+capture\s+form|newsletter\s+signup|email\s+capture|form\s+submission)\b/gi,
  /\b(?:stripe\s+payments?|razorpay|paypal|payment\s+(?:gateway|processing|integration)|checkout|shopping\s+cart|subscriptions?)\b/gi,
  /\b(?:book\s+classes|class\s+booking|booking\s+system|appointment\s+scheduling|calendar\s+sync|browse\s+the\s+weekly\s+schedule|weekly\s+schedule)\b/gi,
  /\b(?:admin\s+(?:dashboard|panel)|cms|content\s+management|blog\s+engine|search\s+and\s+filter|search\s+bar|analytics\s+dashboard|push\s+notifications?|in-app\s+chat|live\s+chat|dark\s+mode|multi[- ]language|api\s+integration|pricing\s+table)\b/gi,
];

export const CONTENT_OWNERSHIP_PATTERNS: RegExp[] = [
  /\b(?:our\s+designer|we|i|client|our\s+team|marketing\s+team)\s+(?:will\s+)?(?:provide|supply|send|share|deliver|have|already\s+have)[^.\n]{0,120}?(?:copy|text|content|logos?|brand\s+(?:assets?|kit|guidelines?|colors?)|photos?|photography|images?|figma(?:\s+file)?|wireframes?|mockups?|domain)\b/gi,
  /\b(?:need|include|handle)\s+(?:copywriting|content\s+writing|logo\s+design|stock\s+photos?|brand\s+design)\b/gi,
  /\b(?:copy|content|logos?|images?|figma\s+file|brand\s+assets?)\s+(?:is|are|will\s+be)\s+(?:ready|provided|supplied|included)\b/gi,
];

export const AESTHETIC_CONCRETE_PATTERNS: RegExp[] = [
  /\b(?:finalized\s+)?figma\s+(?:file|designs?|mockups?|prototype)\b/gi,
  /\bbrand\s+(?:colors?|palette|guidelines?|kit)(?:\s*\([^)]{2,40}\))?/gi,
  /#[0-9a-fA-F]{6}\b(?:\s+\w+)?/g,
  /\b(?:dark\s+mode|light\s+theme|material\s+design|brutalist|corporate\s+layout|wireframes?)\b/gi,
];

export const DEFINITION_OF_DONE_PATTERNS: RegExp[] = [
  /\b(?:deploy(?:ment)?\s+to\s+(?:our\s+)?(?:vercel|netlify|aws|gcp|azure|cloudflare|cpanel|github\s+pages|heroku|render)(?:\s+account)?)\b/gi,
  /\b(?:configure\s+)?(?:custom\s+)?domain\s+dns\b/gi,
  /\b(?:mobile\s+(?:qa|responsiveness|testing)|responsive(?:\s+design)?|cross[- ]browser\s+(?:qa|testing)|seo\s+(?:meta\s+tags|basics|setup|optimization)|wcag\s+accessibility|lighthouse|unit\s+tests?|sign[- ]off|source\s+code\s+handoff)\b/gi,
];

export const BUDGET_CONSTRAINT_PATTERNS: RegExp[] = [
  // Explicit currency amounts ($2,500 / ₹50,000 / €1.5k / USD 3000)
  /(?:budget(?:\s+(?:is|of|around|ceiling|range))?\s*(?:is|of|:)?\s*)?(?:[$₹€£]\s?\d[\d,]*(?:\.\d+)?(?:\s*[kKmM])?(?:\s*[-–to]+\s*[$₹€£]?\s?\d[\d,]*(?:\.\d+)?(?:\s*[kKmM])?)?|\b(?:USD|INR|EUR|GBP)\s?\d[\d,]*(?:\.\d+)?(?:\s*[kKmM])?\b)/gi,
  // Explicit platform or tech stack constraints
  /\b(?:built\s+(?:in|with|using)\s+)?(?:react(?:\s+and\s+tailwind\s+css)?|next\.?js|vue(?:\.?js)?|angular|svelte|tailwind\s+css|wordpress|webflow|shopify|flutter|react\s+native|ios\s+and\s+android|ios|android|node\.?js|typescript|python|django|supabase|firebase)\b/gi,
];
