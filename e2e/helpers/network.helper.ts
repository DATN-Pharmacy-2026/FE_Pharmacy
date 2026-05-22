import { expect, Page } from '@playwright/test';

const INTERNAL_BASES = [
  'http://localhost:3001',
  'http://localhost:3002',
  'http://localhost:3003',
  'http://localhost:3004',
  'http://localhost:3005',
];

export function attachNetworkGuards(page: Page) {
  const violations: string[] = [];

  page.on('request', (req) => {
    const url = req.url();
    if (url.includes('/api/api/')) {
      violations.push(`Double API prefix detected: ${url}`);
    }

    if (INTERNAL_BASES.some((base) => url.startsWith(base))) {
      violations.push(`Direct internal service call detected: ${url}`);
    }
  });

  return {
    expectNoViolations: () => {
      expect(violations, violations.join('\n')).toEqual([]);
    },
  };
}
