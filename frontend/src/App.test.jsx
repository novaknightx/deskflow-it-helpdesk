import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from './App';

describe('DeskFlow App', () => {
  it('renders helpdesk KPIs and kanban tickets', async () => {
    global.fetch = vi.fn((url) => {
      if (url.includes('/tickets/stats')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              totalTickets: 1,
              openTickets: 1,
              inProgressTickets: 0,
              resolvedOrClosedTickets: 0,
              highOrCriticalTickets: 1,
              slaBreachedTickets: 0,
              categoryCounts: [{ category: 'NETWORK', count: 1 }],
            }),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve([
            {
              id: 1,
              ticketKey: 'DF-1001',
              title: 'VPN disconnects every 10 minutes',
              description: 'Network issue',
              category: 'NETWORK',
              priority: 'HIGH',
              status: 'OPEN',
              requesterName: 'Priya',
              requesterEmail: 'priya@company.com',
              assignee: 'NetOps Engineering',
              slaDueAt: new Date(Date.now() + 3600 * 1000 * 6).toISOString(),
            },
          ]),
      });
    });

    render(<App />);
    expect(screen.getByText(/DeskFlow IT Helpdesk/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('DF-1001')).toBeInTheDocument();
      expect(screen.getByText(/VPN disconnects/i)).toBeInTheDocument();
    });
  });
});
