export function FantasyIslandScenery({ className }: { className?: string }) {
  return (
    <svg focusable="false" className={className} viewBox="0 0 1440 760" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="fi-sea" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#4b9b8c"/><stop offset=".45" stopColor="#216c6e"/><stop offset="1" stopColor="#092d40"/></linearGradient>
        <linearGradient id="fi-island" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#629379"/><stop offset="1" stopColor="#154952"/></linearGradient>
        <linearGradient id="fi-sun" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffdc96"/><stop offset="1" stopColor="#eeb980"/></linearGradient>
        <g id="fi-palm"><path fill="currentColor" d="M-8 268c12-59 20-129 3-199l10-4c26 77 16 142 10 203zM0 70c-33-37-83-44-132-8 34-11 68-8 92 1-36-4-56 9-65 25 27-13 54-18 82-13zm1-4c-42-29-45-60-33-92 3 31 13 52 25 69-3-34 6-52 26-67C6 3 8 34 8 57zM0 66c34-37 84-43 130-8-32-13-65-9-92-1 39-2 54 8 68 25-34-14-65-16-96-13zm2 5c25-13 72-1 90 43-23-23-42-28-61-29 24 13 35 31 37 55-18-26-41-48-64-58zm-3 0c-27-15-73 10-84 51 21-22 40-28 58-32-19 13-25 29-28 49 17-24 35-44 57-56z"/></g>
      </defs>
      <circle cx="1047" cy="322" r="218" fill="#fdd58a" opacity=".075"/>
      <circle cx="1047" cy="322" r="184" fill="#fdd58a" opacity=".08"/>
      <circle cx="1047" cy="322" r="146" fill="url(#fi-sun)" opacity=".71"/>
      <path d="M0 496c135-52 185-64 264-59 103 9 177-42 260-39 77 2 115 21 176 12 101-15 179-70 255-66 132 6 211 99 287 99 70 0 135-25 198-51v226H0z" fill="#78a48b" opacity=".43"/>
      <path d="M705 503c83-24 131-104 175-96 24 5 38 23 56 19 46-11 91-98 146-98 54 1 80 64 115 62 35-2 49-42 77-32 44 15 66 92 166 84v150H700z" fill="url(#fi-island)"/>
      <path d="M751 522c70-29 130-73 179-61 67 16 108-18 157-27 80-15 114 19 169 21 60 1 124-16 184-45v200H740z" fill="#154b50"/>
      <path d="M0 535C167 500 350 564 562 530c214-35 394 32 566-7 117-26 192-16 312-31v268H0z" fill="url(#fi-sea)"/>
      <g fill="none" stroke="#c4e3c2" strokeWidth="1.5" opacity=".4"><path d="M-30 587c217-47 345 32 563 0 215-31 373 25 584-18 117-24 234 1 349-19"/><path d="M-9 615c199-39 375 43 571-2 178-41 350 33 543-13 140-34 257-6 359-24"/><path d="M-30 654c217-47 345 32 563 0 215-31 373 25 584-18 117-24 234 1 349-19"/><path d="M531 706c196-45 400 20 618-19 117-21 216-6 314-10"/></g>
      <g color="#0c3b40" opacity=".76"><use href="#fi-palm" transform="translate(1356 179) rotate(13) scale(1.15)"/><use href="#fi-palm" transform="translate(1416 251) rotate(-12) scale(.89)"/><use href="#fi-palm" transform="translate(41 545) rotate(-35) scale(.8)"/></g>
      <g fill="#ffe1aa" opacity=".48" transform="translate(1188 117) rotate(-13)"><path d="M-33 1h22L-1-8h15L9-1l25-1c7 0 9 3 4 5L7 9-2 19h-8l3-9-20-1z"/><path d="M-6 19h33l-7 3H-10z"/></g>
    </svg>
  );
}
