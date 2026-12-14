const paths = {
  user: 'M17 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 21a9 8 0 0 1 18 0Z',
  pencil: 'M4 15 16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1ZM14 5l5 5M4 15l5 5',
  heart: 'M12 21 3 12C-3 4 7 0 12 6c5-6 15-2 9 6Z',
  fork: 'M4 3v6q3 5 6 0V3M7 3v18M19 21V3q-6 3-5 10h5',
  bag: 'M4 7h16l1 14H3ZM9 10V5a3 3 0 0 1 6 0v5',
  pin: 'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  panel: 'M3 4h18v16H3zM9 4v16m7-11-3 3 3 3',
  home: 'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  calendar: 'M6 5h12q2 0 2 2v12q0 2-2 2H6q-2 0-2-2V7q0-2 2-2M4 10h16M8 3v4m8-4v4M8 14v2m-1-1h2',
  timeline: 'M2 18l7-8 6 5 7-9M2 18h1M9 10h1M15 15h1M21 6h1',
  chart: 'M4 3v18h17M9 16v-5m5 5V5m5 11V9',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18Z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  cards: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  compact: 'M4 6h16M4 12h16M4 18h16',
  star: 'm12 2 3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1Z',
  arrow: 'M3 12h17m-6-6 6 6-6 6',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
}

export function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}
