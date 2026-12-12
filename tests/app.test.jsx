import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import App from '../src/App.jsx';

const player = (id, name, country, extra = {}) => ({
  id, name, number: id, position: 'C', country, city: 'City', region: null,
  birthDate: '2000-01-01', headshot: '', current: true, gamesPlayed: 10, ...extra,
});

const DATA = {
  updatedAt: '2026-12-12T06:00:00Z',
  season: '20262027',
  teams: [
    {
      abbrev: 'VAN', name: 'Vancouver Canucks', logo: 'https://assets.test/VAN_light.svg', division: 'Pacific',
      players: [
        player(1, 'Elias Pettersson', 'SWE'),
        player(2, 'Thatcher Demko', 'USA', { position: 'G' }),
        player(3, 'Nikita Tolopilo', 'BLR', { position: 'G', current: false, gamesPlayed: 2 }),
      ],
    },
    {
      abbrev: 'TOR', name: 'Toronto Maple Leafs', logo: 'https://assets.test/TOR_light.svg', division: 'Atlantic',
      players: [player(4, 'Auston Matthews', 'USA'), player(5, 'William Nylander', 'SWE'), player(6, 'Mitch Marner', 'CAN')],
    },
  ],
};

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => structuredClone(DATA) })));
  delete document.documentElement.dataset.theme;
  localStorage.setItem('lang', 'ru');
});

const header = () => screen.getByRole('heading', { level: 2 }).parentElement;
const ranking = () => document.querySelector('.ranking');
const panelTitle = () => document.querySelector('.details h3');

describe('App', () => {
  it('shows the whole league by default', async () => {
    render(<App />);
    expect(await screen.findByText('Вся лига', { selector: 'h2' })).toBeInTheDocument();
    expect(header()).toHaveTextContent('6 игроков из 4 стран · сезон 2026–27');
    // USA and Sweden have 2 players each, then Belarus and Canada
    const rows = within(ranking()).getAllByRole('button').map((b) => b.textContent);
    expect(rows[0]).toMatch(/2$/);
    expect(rows).toHaveLength(4);
    expect(fetch.mock.calls[0][0]).toMatch(/data\/nhl\.json$/);
  });

  it('filters the map and ranking by the selected team', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Vancouver Canucks/ }));
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Vancouver Canucks');
    expect(header()).toHaveTextContent('3 игрока из 3 стран');
    expect(within(ranking()).getByText(/Беларусь/)).toBeInTheDocument();
    expect(within(ranking()).queryByText(/Канада/)).not.toBeInTheDocument();
    // a country with players is filled with a ramp color, others stay empty
    const filled = [...document.querySelectorAll('path.country.has-players')];
    expect(filled).toHaveLength(3);
  });

  it('opens a country panel with its players and marks players not on the current roster', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Vancouver Canucks/ }));
    fireEvent.click(within(ranking()).getByText(/Беларусь/));
    expect(panelTitle()).toHaveTextContent('Беларусь · 1 игрок');
    expect(screen.getByText('Nikita Tolopilo')).toBeInTheDocument();
    expect(screen.getByText('не в текущем составе')).toBeInTheDocument();
    expect(screen.getByText(/2 матча в сезоне/)).toBeInTheDocument();
    // a missing headshot falls back to initials
    expect(screen.getByText('NT')).toBeInTheDocument();

    fireEvent.click(screen.getByText('← все страны'));
    expect(ranking()).toBeInTheDocument();
  });

  it('selects a country by clicking it on the map', async () => {
    render(<App />);
    await screen.findByText('Вся лига', { selector: 'h2' });
    const sweden = [...document.querySelectorAll('path.country.has-players')].find((p) =>
      p.getAttribute('style')?.includes('var(--seq'),
    );
    expect(sweden).toBeTruthy();
    fireEvent.click(sweden);
    expect(panelTitle()).toHaveTextContent(/· \d игрок/);
    expect(document.querySelector('.selected-outline')).toBeInTheDocument();
  });

  it('"current roster only" hides players who left the roster', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Vancouver Canucks/ }));
    fireEvent.click(screen.getByLabelText('Только текущий состав'));
    expect(header()).toHaveTextContent('2 игрока из 2 стран');
    expect(within(ranking()).queryByText(/Беларусь/)).not.toBeInTheDocument();
  });

  it('switches theme, remembers it and uses dark team logos', async () => {
    render(<App />);
    await screen.findByText('Вся лига', { selector: 'h2' });
    expect(document.documentElement.dataset.theme).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: 'Тёмная' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    const logo = screen.getByRole('button', { name: /Vancouver Canucks/ }).querySelector('img');
    expect(logo.getAttribute('src')).toBe('https://assets.test/VAN_dark.svg');

    fireEvent.click(screen.getByRole('button', { name: 'Авто' }));
    expect(localStorage.getItem('theme')).toBeNull();
  });

  it('shows an error when the data cannot be loaded', async () => {
    fetch.mockResolvedValueOnce({ ok: false, status: 404 });
    render(<App />);
    expect(await screen.findByText(/Не удалось загрузить данные: HTTP 404/)).toBeInTheDocument();
  });

  it('switches to English and remembers the choice', async () => {
    render(<App />);
    await screen.findByText('Вся лига', { selector: 'h2' });
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(localStorage.getItem('lang')).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Whole league');
    expect(header()).toHaveTextContent('6 players from 4 countries · 2026–27 season');
    expect(screen.getByRole('button', { name: 'Europe' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dark' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Vancouver Canucks/ }));
    fireEvent.click(within(ranking()).getByText(/Belarus/));
    expect(panelTitle()).toHaveTextContent('Belarus · 1 player');
    expect(screen.getByText('not on current roster')).toBeInTheDocument();
    expect(screen.getByText(/2 games this season/)).toBeInTheDocument();
    expect(screen.getByText(/· G$/)).toBeInTheDocument();
  });

  it('starts in English for a non-Russian browser with no saved choice', async () => {
    localStorage.removeItem('lang');
    render(<App />);
    expect(await screen.findByText('Whole league', { selector: 'h2' })).toBeInTheDocument();
    expect(screen.getByLabelText('Current roster only')).toBeInTheDocument();
  });
});
