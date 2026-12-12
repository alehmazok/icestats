import { useState } from 'react';

// Player headshot, or initials if there is none or it fails to load.
export default function Avatar({ player, className = '' }) {
  const [failed, setFailed] = useState(!player.headshot);
  const initials = player.name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  if (failed) return <span className={`avatar fallback ${className}`.trim()} aria-hidden="true">{initials}</span>;
  return <img className={`avatar ${className}`.trim()} src={player.headshot} alt="" loading="lazy" onError={() => setFailed(true)} />;
}
