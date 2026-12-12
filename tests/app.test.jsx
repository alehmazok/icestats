import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within, act } from '@testing-library/react';
import App, { mergeTraded } from '../src/App.jsx';

const player = (id, name, country, extra = {}) => ({
  id, name, number: id, position: 'C', country, city: 'City', region: null,
  birthDate: '2000-01-01', headshot: '', current: true, gamesPlayed: 10, ...extra,
});

const stint = (team, from, to, gp, extra = {}) => ({ team, from, to, gp, g: 10, a: 20, pts: 30, pm: 5, pim: 8, ...extra });

const DATA = {
  careers: {
    1: [stint('Vancouver Canucks', 20182019, 20262027, 600)],
    // Two cities, then back to the first one.
    4: [stint('Toronto Maple Leafs', 20162017, 20212022, 400), stint('Atlanta Thrashers', 20222023, 20222023, 50, { pm: -3 }), stint('Toronto Maple Leafs', 20232024, 20262027, 300)],
    2: [stint('Vancouver Canucks', 20202021, 20262027, 300, { w: 150, so: 12, ga: 700, sa: 7000, min: 17500 })],
    3: [],
  },
  updatedAt: '2026-12-12T06:00:00Z',
  season: '20262027',
  teams: [
    {
      abbrev: 'VAN', name: 'Vancouver Canucks', logo: 'https://assets.test/VAN_light.svg', division: 'Pacific',
      players: [
        player(1, 'Elias Pettersson', 'SWE'),
        player(2, 'Thatcher Demko', 'USA', { position: 'G', headshot: 'https://assets.test/demko.png' }),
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

  it('opens a player career from a player card and goes back', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Toronto Maple Leafs/ }));
    fireEvent.click(within(ranking()).getByText(/США/));
    fireEvent.click(screen.getByText('Auston Matthews'));

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Auston Matthews');
    // no headshot in the fixture, so the header shows initials
    expect(document.querySelector('.career-head .avatar.large')).toHaveTextContent('AM');
    expect(header()).toHaveTextContent('750 матчей за 2 команды');
    const stops = document.querySelectorAll('.stop');
    expect(stops).toHaveLength(2);
    // circles grow with games: Toronto (700 games) is bigger than Atlanta (50)
    const r = (label) => Number(screen.getByRole('button', { name: new RegExp(label) }).querySelector('circle').getAttribute('r'));
    expect(r('Toronto Maple Leafs: 700')).toBeGreaterThan(r('Atlanta Thrashers: 50'));
    // Toronto -> Atlanta -> Toronto
    expect(document.querySelectorAll('path.route')).toHaveLength(2);
    // the latest team's callout is open; hovering another city switches it
    const callout = () => document.querySelector('.callout');
    expect(callout()).toHaveTextContent('1. Toronto Maple Leafs');
    expect(callout()).toHaveTextContent('2016–22, 2023–27');
    fireEvent.mouseEnter(screen.getByRole('button', { name: /Atlanta Thrashers/ }));
    expect(callout()).toHaveTextContent('2. Atlanta Thrashers');
    expect(callout()).toHaveTextContent('-3');
    expect(document.querySelectorAll('.career-table tbody tr')).toHaveLength(3);
    // the table scrolls sideways inside its card on narrow screens
    expect(document.querySelector('.table-scroll > .career-table')).toBeInTheDocument();
    // each city shows the logo of the team of that time; a logo that fails to load falls back to the number
    const logo = (label) => screen.getByRole('button', { name: new RegExp(label) }).querySelector('image');
    expect(logo('Atlanta Thrashers').getAttribute('href')).toBe('https://assets.nhle.com/logos/nhl/svg/ATL_19992000-20102011_light.svg');
    fireEvent.error(logo('Atlanta Thrashers'));
    expect(logo('Atlanta Thrashers')).toBeNull();
    expect(screen.getByRole('button', { name: /Atlanta Thrashers/ }).querySelector('.stop-num')).toHaveTextContent('2');
    expect(callout().querySelector('img')).toBeNull();

    fireEvent.click(screen.getByText('← назад'));
    expect(panelTitle()).toHaveTextContent('США');
  });

  it('finds a player by name, ignoring accents, and shows goalie stats', async () => {
    render(<App />);
    await screen.findByText('Вся лига', { selector: 'h2' });
    fireEvent.change(screen.getByLabelText('Найти игрока…'), { target: { value: 'demkó' } });
    fireEvent.click(screen.getByRole('button', { name: 'Thatcher Demko' }));
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Thatcher Demko');
    expect(document.querySelector('.career-head img.avatar.large')).toHaveAttribute('src', 'https://assets.test/demko.png');
    const callout = document.querySelector('.callout');
    expect(callout).toHaveTextContent('КН2.40');
    expect(callout).toHaveTextContent('%ОБ.900');
  });

  it('explains when a player has no NHL games or no career data', async () => {
    const { unmount } = render(<App />);
    await screen.findByText('Вся лига', { selector: 'h2' });
    fireEvent.change(screen.getByLabelText('Найти игрока…'), { target: { value: 'Tolop' } });
    fireEvent.keyDown(screen.getByLabelText('Найти игрока…'), { key: 'Enter' });
    expect(screen.getByText(/Пока не сыграл ни одного матча/)).toBeInTheDocument();
    unmount();
    window.history.replaceState(null, '', '/'); // the URL would reopen the same player

    const { careers, ...old } = DATA;
    fetch.mockResolvedValueOnce({ ok: true, json: async () => structuredClone(old) });
    render(<App />);
    await screen.findByText('Вся лига', { selector: 'h2' });
    fireEvent.change(screen.getByLabelText('Найти игрока…'), { target: { value: 'Marner' } });
    fireEvent.click(screen.getByRole('button', { name: 'Mitch Marner' }));
    expect(screen.getByText('Данных о карьере пока нет.')).toBeInTheDocument();
  });

  it('keeps the view in the URL, so a link opens it again and back works', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Toronto Maple Leafs/ }));
    expect(window.location.hash).toBe('#team=TOR');
    fireEvent.click(within(ranking()).getByText(/США/));
    expect(window.location.hash).toBe('#team=TOR&country=USA');
    fireEvent.click(screen.getByText('Auston Matthews'));
    expect(window.location.hash).toBe('#team=TOR&country=USA&player=4');
    expect(document.title).toBe('Auston Matthews · IceStats');

    // browser back
    act(() => {
      window.history.replaceState(null, '', '#team=TOR&country=USA');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(panelTitle()).toHaveTextContent('США');
    expect(document.title).toBe('IceStats: откуда игроки НХЛ');
  });

  it('opens a shared player link on load', async () => {
    window.history.replaceState(null, '', '/#player=1');
    render(<App />);
    expect(await screen.findByRole('heading', { level: 2, name: 'Elias Pettersson' })).toBeInTheDocument();
    fireEvent.click(screen.getByText('← назад'));
    expect(window.location.hash).toBe('');
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Вся лига');
  });

  it('falls back to the whole league for an unknown team or player in the link', async () => {
    window.history.replaceState(null, '', '/#team=XXX&player=999');
    render(<App />);
    expect(await screen.findByText('Вся лига', { selector: 'h2' })).toBeInTheDocument();
  });

  it('shows a traded player once across the league and does not leave stale cards when switching countries', async () => {
    const data = structuredClone(DATA);
    // Marner played for both teams this season
    data.teams[0].players.push(player(6, 'Mitch Marner', 'CAN', { current: false, gamesPlayed: 5 }));
    fetch.mockResolvedValueOnce({ ok: true, json: async () => data });
    render(<App />);
    await screen.findByText('Вся лига', { selector: 'h2' });
    expect(header()).toHaveTextContent('6 игроков из 4 стран');

    const country = (a3) => document.querySelector(`path.country[data-country="${a3}"]`);
    fireEvent.click(country('CAN'));
    expect(panelTitle()).toHaveTextContent('Канада · 1 игрок');
    expect(screen.getAllByText('Mitch Marner')).toHaveLength(1);
    expect(screen.getByText(/15 матчей в сезоне/)).toBeInTheDocument();
    expect(screen.getByText(/· VAN, TOR/)).toBeInTheDocument();

    // switching straight to another country on the map must replace the whole list
    fireEvent.click(country('SWE'));
    expect(panelTitle()).toHaveTextContent('Швеция · 2 игрока');
    expect(screen.queryByText('Mitch Marner')).not.toBeInTheDocument();
    expect(document.querySelectorAll('.players .player')).toHaveLength(2);
  });

  it('shows team logos in the career table and pulls apart nearby cities', async () => {
    const data = structuredClone(DATA);
    data.careers[5] = [
      stint('Anaheim Ducks', 20052006, 20182019, 988),
      stint('Los Angeles Kings', 20252026, 20252026, 50),
      stint('Tampa Bay Lightning', 20252026, 20252026, 22),
      stint('Los Angeles Kings', 20262027, 20262027, 24),
    ];
    fetch.mockResolvedValueOnce({ ok: true, json: async () => data });
    window.history.replaceState(null, '', '/#player=5');
    render(<App />);
    await screen.findByRole('heading', { level: 2, name: 'William Nylander' });

    const logos = [...document.querySelectorAll('.career-table .team-cell img')].map((img) => img.getAttribute('src'));
    expect(logos).toEqual(['ANA', 'LAK', 'TBL', 'LAK'].map((c) => `https://assets.nhle.com/logos/nhl/svg/${c}_light.svg`));
    // a broken logo leaves an empty slot so names stay aligned
    fireEvent.error(document.querySelector('.career-table .team-cell img'));
    expect(document.querySelectorAll('.career-table .team-cell img')).toHaveLength(3);

    // Anaheim and Los Angeles are a few pixels apart: the circles must not overlap
    const circle = (label) => screen.getByRole('button', { name: new RegExp(label) }).querySelector('circle:not(.city-dot)');
    const [a, b] = [circle('Anaheim'), circle('Los Angeles')].map((c) => ['cx', 'cy', 'r'].map((k) => Number(c.getAttribute(k))));
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThanOrEqual(a[2] + b[2]);
    // a moved circle keeps a dot at the real city
    expect(document.querySelectorAll('.city-dot').length).toBeGreaterThan(0);
  });

  it('opens the team menu as a drawer on a phone and closes it after a pick, by backdrop or Escape', async () => {
    render(<App />);
    const menuButton = await screen.findByRole('button', { name: 'Открыть меню команд' });
    const drawer = document.getElementById('team-menu');
    const isOpen = () => drawer.classList.contains('open');
    expect(menuButton).toHaveAttribute('aria-controls', 'team-menu');
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(isOpen()).toBe(false);
    expect(document.querySelector('.backdrop')).toBeNull();
    expect(document.querySelector('.mobile-bar')).toHaveTextContent('Вся лига');

    // picking a team closes the drawer and the top bar names the team
    fireEvent.click(menuButton);
    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    expect(isOpen()).toBe(true);
    expect(document.body).toHaveClass('menu-open');
    fireEvent.click(within(drawer).getByRole('button', { name: /Toronto Maple Leafs/ }));
    expect(isOpen()).toBe(false);
    expect(document.body).not.toHaveClass('menu-open');
    expect(document.querySelector('.mobile-bar')).toHaveTextContent('Toronto Maple Leafs');

    // backdrop tap
    fireEvent.click(menuButton);
    fireEvent.click(document.querySelector('.backdrop'));
    expect(isOpen()).toBe(false);

    // Escape and the close button
    fireEvent.click(menuButton);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(isOpen()).toBe(false);
    fireEvent.click(menuButton);
    fireEvent.click(within(drawer).getByRole('button', { name: 'Закрыть меню' }));
    expect(isOpen()).toBe(false);

    // picking a player from search closes it too
    fireEvent.click(menuButton);
    fireEvent.change(within(drawer).getByRole('searchbox'), { target: { value: 'matth' } });
    fireEvent.click(within(drawer).getByRole('button', { name: 'Auston Matthews' }));
    expect(isOpen()).toBe(false);
    expect(document.querySelector('.mobile-bar')).toHaveTextContent('Auston Matthews');
  });
});


describe('mergeTraded', () => {
  it('merges a player listed by several teams', () => {
    const merged = mergeTraded([
      { id: 1, team: 'VAN', gamesPlayed: 10, current: false },
      { id: 2, team: 'VAN', gamesPlayed: 3, current: true },
      { id: 1, team: 'TOR', gamesPlayed: 5, current: true },
    ]);
    expect(merged).toEqual([
      { id: 1, team: 'VAN, TOR', gamesPlayed: 15, current: true },
      { id: 2, team: 'VAN', gamesPlayed: 3, current: true },
    ]);
    expect(mergeTraded([{ id: 3, team: 'A', current: false }, { id: 3, team: 'B', current: false }])[0].current).toBe(false);
  });
});
