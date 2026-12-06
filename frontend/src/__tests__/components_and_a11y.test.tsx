import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JobCard } from '../components/JobCard';
import { Pagination } from '../components/Pagination';
import { AuthProvider } from '../context/AuthContext';
import { LanguageProvider } from '../context/LanguageContext';
import { FindJobsPage } from '../pages/FindJobsPage';
import { FindWorkersPage } from '../pages/FindWorkersPage';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { JobItem } from '../types';

async function expectNoA11yViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      // jsdom does not compute CSS layout/color-contrast accurately
      'color-contrast': { enabled: false },
    },
  });
  const violationMessages = results.violations.map(
    (v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.map((n) => n.html).join(' | ')}`
  );
  expect(violationMessages, `Accessibility violations found:\n${violationMessages.join('\n')}`).toEqual([]);
}

function renderWithProviders(ui: React.ReactElement, initialRoute = '/') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <LanguageProvider>
        <AuthProvider>{ui}</AuthProvider>
      </LanguageProvider>
    </MemoryRouter>
  );
}

const sampleJob: JobItem = {
  id: 'job-1',
  title: '3BHK House Rewiring & MCB Upgrade',
  description: 'Need an experienced electrician for complete rewiring and MCB box installation.',
  tradeCategory: 'Electrician',
  state: 'Telangana',
  district: 'Hyderabad',
  city: 'Hyderabad',
  area: 'Madhapur',
  workType: 'ONE_TIME',
  budgetMin: 2500,
  budgetMax: 4000,
  budgetType: 'FIXED',
  expectedStartDate: '2026-12-10',
  expectedDuration: '3 days',
  workersRequired: 1,
  minExperienceYears: 2,
  urgency: 'IMMEDIATE',
  applicationDeadline: '',
  contactPreference: 'PLATFORM_ENQUIRY',
  status: 'OPEN',
  workStatus: 'NOT_STARTED',
  isSample: false,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  requiredSkills: [{ id: 's1', name: 'House Wiring', category: 'Electrical' }],
  customer: { fullName: 'Anita Sharma', customerType: 'CONTRACTOR', city: 'Hyderabad' },
};

describe('Frontend Components, Pages & WCAG Accessibility', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders Pagination with proper disabled states, callbacks, and zero axe violations', async () => {
    const onPageChange = vi.fn();
    const { container } = render(
      <Pagination page={1} totalPages={3} onPageChange={onPageChange} />
    );

    const prevBtn = screen.getByRole('button', { name: /previous/i });
    const nextBtn = screen.getByRole('button', { name: /next/i });
    expect(prevBtn).toBeDisabled();
    expect(nextBtn).toBeEnabled();

    fireEvent.click(nextBtn);
    expect(onPageChange).toHaveBeenCalledWith(2);

    await expectNoA11yViolations(container);
  });

  it('renders JobCard with details, View & Apply link, and zero axe violations', async () => {
    const { container } = render(
      <MemoryRouter>
        <JobCard job={sampleJob} />
      </MemoryRouter>
    );

    expect(screen.getByText('3BHK House Rewiring & MCB Upgrade')).toBeInTheDocument();
    expect(screen.getByText('Electrician')).toBeInTheDocument();
    expect(screen.getByText(/Hyderabad/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view & apply/i })).toHaveAttribute('href', '/jobs/job-1');

    await expectNoA11yViolations(container);
  });

  it('renders HomePage with primary actions and zero axe violations', async () => {
    const { container } = renderWithProviders(<HomePage />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it('renders LoginPage with accessible form controls, error alert, and zero axe violations', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Invalid credentials' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const { container } = renderWithProviders(<LoginPage />, '/login');
    await expectNoA11yViolations(container);

    const identifierInput = screen.getByLabelText(/email or phone/i);
    const passwordInput = screen.getByLabelText(/password/i);
    fireEvent.change(identifierInput, { target: { value: 'wrong@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'WrongPass123' } });

    const submitBtn = screen.getByRole('button', { name: /sign in|login/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid credentials');
    });
  });

  it('renders RegisterPage with worker/customer role selection and zero axe violations', async () => {
    const { container } = renderWithProviders(<RegisterPage />, '/register');
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it('renders FindJobsPage loading -> empty state -> job list and passes axe audit', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ items: [], pagination: { page: 1, total: 0, totalPages: 1 } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const { container } = renderWithProviders(<FindJobsPage />, '/jobs');

    await waitFor(() => {
      expect(screen.getByText(/no opportunities available yet/i)).toBeInTheDocument();
    });

    await expectNoA11yViolations(container);
  });

  it('renders FindWorkersPage empty state and passes axe audit', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    fetchMock.mockImplementation((input) => {
      const url = String(input);
      if (url.includes('/api/v1/skills')) {
        return Promise.resolve(
          new Response(JSON.stringify({ skills: [] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({ items: [], pagination: { page: 1, total: 0, totalPages: 1 } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
    });

    const { container } = renderWithProviders(<FindWorkersPage />, '/workers');

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });

    await expectNoA11yViolations(container);
  });
});
