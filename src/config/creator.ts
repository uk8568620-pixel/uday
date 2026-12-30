/**
 * Central platform and creator configuration for ACHIEVERS.
 * Edit this file to update platform identity or creator attribution globally.
 */
export const PLATFORM_CONFIG = {
  productName: 'ACHIEVERS',
  version: '3.0',
  category: 'AI-powered educational productivity platform',
  founderName: 'Udaykumar',
  founderRole: 'Founder and Creator of ACHIEVERS',
  tagline: 'Learn Smarter. Focus Deeper. Achieve More.',
  mission:
    'Make learning more intelligent, accessible, organised and effective through AI-powered education technology.',
  vision:
    'Make personalised, high-clarity learning accessible to every student—turning study effort into lasting mastery and confident performance.',
  copyrightYear: 2026,
  get founderAttribution() {
    return `Founded & Created by ${this.founderName}`;
  },
  get footerCredit() {
    return `${this.productName} © ${this.copyrightYear} | Founded & Created by ${this.founderName}`;
  },
} as const;
