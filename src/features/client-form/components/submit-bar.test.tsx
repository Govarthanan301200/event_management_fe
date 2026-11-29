import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SubmitBar } from './submit-bar';

describe('S1 submit bar', () => {
  it('keeps the primary button label light on the ink fill (bug 2026-11-29: ink on ink)', () => {
    render(
      <form>
        <SubmitBar
          companyName="Gova Events"
          selectedCount={2}
          pending={false}
          message={undefined}
        />
      </form>,
    );
    const button = screen.getByRole('button', { name: 'Send to planner · 2 selected' });
    expect(button).toHaveClass('bg-primary', 'text-primary-foreground', 'text-body-touch');
    expect(
      screen.getByText('Your answers go only to Gova Events, to plan your wedding.'),
    ).toBeVisible();
  });
});
