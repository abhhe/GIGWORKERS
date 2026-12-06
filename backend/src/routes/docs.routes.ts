import { Router, Request, Response } from 'express';

const router = Router();

const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'KAAM-SETU API',
    version: '1.0.0',
    description:
      'Digital worker identity, project portfolio, and employment platform API for India’s skilled workforce.',
  },
  servers: [{ url: '/api/v1', description: 'Version 1 API' }],
  paths: {
    '/health': {
      get: { summary: 'API v1 health & database connectivity check', tags: ['System'] },
    },
    '/auth/register/worker': {
      post: { summary: 'Register a WORKER account and generate unique Worker ID', tags: ['Auth'] },
    },
    '/auth/register/customer': {
      post: { summary: 'Register a CUSTOMER account', tags: ['Auth'] },
    },
    '/auth/login': {
      post: { summary: 'Login with email or phone and password', tags: ['Auth'] },
    },
    '/auth/logout': {
      post: { summary: 'Invalidate current JWT session and clear auth cookie', tags: ['Auth'] },
    },
    '/auth/me': {
      get: { summary: 'Get current authenticated user and role profile', tags: ['Auth'] },
    },
    '/workers/me': {
      get: { summary: 'Get authenticated worker profile (WORKER only)', tags: ['Workers'] },
      put: { summary: 'Update authenticated worker profile (WORKER only)', tags: ['Workers'] },
    },
    '/workers/search': {
      get: { summary: 'Search and filter public worker profiles', tags: ['Discovery'] },
    },
    '/workers/{workerCode}/public': {
      get: { summary: 'Get public worker profile by Worker ID', tags: ['Discovery'] },
    },
    '/jobs': {
      get: { summary: 'Discover open jobs with filters, sorting, and pagination', tags: ['Jobs'] },
      post: { summary: 'Create a new job posting (CUSTOMER only)', tags: ['Jobs'] },
    },
    '/jobs/{jobId}': {
      get: { summary: 'Get job details and worker application eligibility', tags: ['Jobs'] },
      put: { summary: 'Update a job posting (CUSTOMER owner only)', tags: ['Jobs'] },
      delete: { summary: 'Delete a DRAFT job posting (CUSTOMER owner only)', tags: ['Jobs'] },
    },
    '/jobs/{jobId}/applications': {
      get: { summary: 'List applications for a job (CUSTOMER owner only)', tags: ['Applications'] },
      post: { summary: 'Apply for an open job (WORKER only)', tags: ['Applications'] },
    },
    '/workers/me/applications': {
      get: { summary: 'List current worker applications', tags: ['Applications'] },
    },
    '/applications/{applicationId}/withdraw': {
      patch: { summary: 'Withdraw a pending/shortlisted application (WORKER owner)', tags: ['Applications'] },
    },
    '/applications/{applicationId}/status': {
      patch: { summary: 'Update application status (CUSTOMER owner)', tags: ['Applications'] },
    },
    '/applications/{applicationId}/accept': {
      post: { summary: 'Accept applicant and create atomic JobAssignment (CUSTOMER owner)', tags: ['Hiring'] },
    },
    '/ai/status': {
      get: { summary: 'Get safe AI provider configuration status', tags: ['AI'] },
    },
    '/ai/parse-search': {
      post: { summary: 'Parse natural-language search into structured filters', tags: ['AI'] },
    },
    '/customers/me': {
      get: { summary: 'Get authenticated customer profile (CUSTOMER only)', tags: ['Customers'] },
      put: { summary: 'Update authenticated customer profile (CUSTOMER only)', tags: ['Customers'] },
    },
    '/admin/stats': {
      get: { summary: 'Get platform statistics (ADMIN only)', tags: ['Admin'] },
    },
    '/admin/audit-logs': {
      get: { summary: 'Get paginated admin audit logs (ADMIN only)', tags: ['Admin'] },
    },
  },
};

router.get('/docs.json', (_req: Request, res: Response) => {
  res.status(200).json(openApiSpec);
});

router.get('/docs', (_req: Request, res: Response) => {
  const rows = Object.entries(openApiSpec.paths)
    .flatMap(([path, methods]) =>
      Object.entries(methods).map(
        ([method, info]) =>
          `<tr><td><code>${method.toUpperCase()}</code></td><td><code>/api/v1${path}</code></td><td>${info.tags.join(', ')}</td><td>${info.summary}</td></tr>`
      )
    )
    .join('');

  res.status(200).type('html').send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>KAAM-SETU API v1 Docs</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 900px; margin: 2rem auto; padding: 0 1rem; color: #111827; }
    h1 { margin-bottom: 0.25rem; }
    p { color: #4b5563; }
    table { width: 100%; border-collapse: collapse; margin-top: 1.5rem; }
    th, td { text-align: left; padding: 0.65rem 0.75rem; border-bottom: 1px solid #e5e7eb; }
    th { background: #f9fafb; font-size: 0.85rem; text-transform: uppercase; color: #374151; }
    code { background: #f3f4f6; padding: 0.15rem 0.35rem; border-radius: 4px; font-size: 0.9rem; }
  </style>
</head>
<body>
  <h1>KAAM-SETU API v1 Documentation</h1>
  <p>OpenAPI JSON available at <a href="/api/v1/docs.json">/api/v1/docs.json</a></p>
  <table>
    <thead><tr><th>Method</th><th>Endpoint</th><th>Tag</th><th>Summary</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`);
});

export default router;
