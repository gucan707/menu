// Panda Grand Hotel bespoke vector illustrations (Panda Chef + 12 dish illustrations)

const INK = '#3A261A'
const PATCH = '#2E231D'

export function Panda({ wink = false }: { wink?: boolean }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Panda ears */}
      <circle cx="20" cy="31" r="10.5" fill={PATCH} stroke={INK} strokeWidth="2.8" />
      <circle cx="60" cy="31" r="10.5" fill={PATCH} stroke={INK} strokeWidth="2.8" />
      <circle cx="20" cy="31" r="4.2" fill="#5A4539" />
      <circle cx="60" cy="31" r="4.2" fill="#5A4539" />
      {/* Panda head */}
      <path
        d="M14 48C14 33 25 25 40 25s26 8 26 23c0 14.5-9.5 22-26 22S14 62.5 14 48Z"
        fill="#FFFDF9"
        stroke={INK}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Eye patches */}
      <ellipse
        cx="28.5"
        cy="45"
        rx="7.6"
        ry="9"
        transform="rotate(-14 28.5 45)"
        fill={PATCH}
      />
      <ellipse
        cx="51.5"
        cy="45"
        rx="7.6"
        ry="9"
        transform="rotate(14 51.5 45)"
        fill={PATCH}
      />
      {/* Eyes */}
      <circle cx="29.5" cy="44" r="2.6" fill="#FFFDF9" />
      <circle cx="30.2" cy="43.3" r="1" fill="#FFFDF9" />
      {wink ? (
        <path
          d="M48 44.5c1.8-2 4.6-2 6.4 0"
          stroke="#FFFDF9"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      ) : (
        <>
          <circle cx="50.5" cy="44" r="2.6" fill="#FFFDF9" />
          <circle cx="51.2" cy="43.3" r="1" fill="#FFFDF9" />
        </>
      )}
      {/* Rosy cheeks */}
      <ellipse cx="22.5" cy="54.5" rx="4.4" ry="2.5" fill="#F28A68" opacity=".78" />
      <ellipse cx="57.5" cy="54.5" rx="4.4" ry="2.5" fill="#F28A68" opacity=".78" />
      {/* Nose & smile */}
      <ellipse cx="40" cy="52" rx="4.2" ry="2.8" fill={PATCH} />
      <path
        d="M35.2 57.2c1.4 2 3.2 2.2 4.8.5 1.6 1.7 3.4 1.5 4.8-.5"
        stroke={INK}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Chef hat */}
      <path
        d="M26 27.5v-6.5c-6.2-1.2-4.8-11 2.8-9.2 3.8-5.4 18.6-5.4 22.4 0 7.6-1.8 9 8 2.8 9.2v6.5Z"
        fill="#FFFDF9"
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M27.5 23.2h25M34 22.5l-1-5.5M46 22.5l1-5.5"
        stroke={INK}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  )
}

export const Bear = Panda

const DISH_BG: Record<number, string> = {
  1: '#F8ECE2',
  2: '#FBF2DC',
  3: '#F6EAE0',
  4: '#F8EAE5',
  5: '#EAF3EB',
  6: '#F6F0E3',
  7: '#EDF4EA',
  8: '#FBF3DF',
  9: '#F7EAE3',
  10: '#E9F3EB',
  11: '#EEF3EF',
  12: '#FDF2DC',
}

function DishSvg({ art }: { art: number }) {
  const idx = ((art - 1) % 12 + 12) % 12 + 1
  const bg = DISH_BG[idx] || '#F7EFE5'
  switch (idx) {
    case 1:
      return (
        <svg viewBox="0 0 160 120" fill="none" aria-hidden="true">
          <rect width="160" height="120" fill={bg} />
          <ellipse cx="80" cy="68" rx="48" ry="30" fill="#000" fillOpacity=".06" />
          <ellipse cx="80" cy="64" rx="46" ry="28" fill="#FFFDF9" stroke="#D9CFC4" strokeWidth="1.5" />
          <ellipse cx="80" cy="64" rx="35" ry="20" fill="#F9F4EC" />
          <rect x="52" y="51" width="22" height="14" rx="6" transform="rotate(-10 52 51)" fill="#9E3B24" />
          <rect x="70" y="47" width="24" height="15" rx="6" transform="rotate(6 70 47)" fill="#B5472A" />
          <rect x="86" y="56" width="22" height="14" rx="6" transform="rotate(-14 86 56)" fill="#8C311C" />
          <rect x="58" y="61" width="23" height="14" rx="6" transform="rotate(8 58 61)" fill="#AD4025" />
          <rect x="75" y="62" width="22" height="13" rx="6" transform="rotate(-5 75 62)" fill="#C25132" />
          <path d="M58 55c4-2 8-2 11 0M77 52c4-1.5 8-1 11 1M65 66c4-1.5 8-1 10 .5" stroke="#E5936F" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="64" cy="57" r="1.2" fill="#FFF6DE" />
          <circle cx="80" cy="54" r="1.2" fill="#FFF6DE" />
          <circle cx="91" cy="61" r="1.2" fill="#FFF6DE" />
          <circle cx="72" cy="67" r="1.2" fill="#FFF6DE" />
          <circle cx="84" cy="68" r="1.2" fill="#FFF6DE" />
          <path d="M74 58l4-3M84 59l4 2M67 63l-3 2" stroke="#538A4B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    case 2:
      return (
        <svg viewBox="0 0 160 120" fill="none" aria-hidden="true">
          <rect width="160" height="120" fill={bg} />
          <ellipse cx="80" cy="68" rx="48" ry="30" fill="#000" fillOpacity=".06" />
          <ellipse cx="80" cy="64" rx="46" ry="28" fill="#FFFDF9" stroke="#DFD5C5" strokeWidth="1.5" />
          <ellipse cx="80" cy="64" rx="36" ry="21" fill="#FDE6B8" fillOpacity=".55" />
          <path d="M52 60c2-9 14-12 22-8 6-6 20-5 24 3 10 1 13 11 5 16-6 6-20 8-30 5-12 2-24-5-21-16Z" fill="#F5C043" />
          <path d="M60 56c5-4 13-3 17 1M78 65c6 2 13 0 17-3" stroke="#FCE08B" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M54 63c3-6 11-7 15-2-3 6-11 7-15 2Z" fill="#D94A38" />
          <path d="M76 52c5-5 13-3 15 3-5 4-12 3-15-3Z" fill="#E05340" />
          <path d="M88 64c4-5 12-5 15 1-4 5-12 5-15-1Z" fill="#CC3F2E" />
          <path d="M66 69c5-4 13-3 15 3-5 4-12 3-15-3Z" fill="#DF503C" />
          <circle cx="72" cy="59" r="2.2" fill="#4D8A47" />
          <circle cx="84" cy="61" r="2" fill="#4D8A47" />
          <circle cx="63" cy="64" r="1.8" fill="#5CA055" />
        </svg>
      )
    case 3:
      return (
        <svg viewBox="0 0 160 120" fill="none" aria-hidden="true">
          <rect width="160" height="120" fill={bg} />
          <ellipse cx="80" cy="69" rx="49" ry="29" fill="#000" fillOpacity=".06" />
          <ellipse cx="80" cy="65" rx="47" ry="27" fill="#FFFDF9" stroke="#DBD0C5" strokeWidth="1.5" />
          <ellipse cx="80" cy="65" rx="37" ry="20" fill="#F6EFE6" />
          <path d="M47 64c6-12 20-13 28-4 2 4-2 10-10 11-8 1-16-2-18-7Z" fill="#8D3B1D" />
          <path d="M65 55c8-10 22-9 29 0 2 5-4 11-13 11-9 0-16-5-16-11Z" fill="#A44722" />
          <path d="M84 62c6-10 20-9 26 0 1 6-6 11-15 10-8-1-13-5-11-10Z" fill="#7D3217" />
          <path d="M66 69c8-8 22-8 28 0 0 6-8 10-16 9-8-1-13-4-12-9Z" fill="#984120" />
          <path d="M55 61c4-3 9-3 12-1M73 53c5-2 10-1 13 1M91 60c4-2 9-1 12 1" stroke="#DF8E5A" strokeWidth="2" strokeLinecap="round" />
          <circle cx="60" cy="63" r="1.1" fill="#FFF2D6" />
          <circle cx="78" cy="56" r="1.1" fill="#FFF2D6" />
          <circle cx="82" cy="59" r="1.1" fill="#FFF2D6" />
          <circle cx="96" cy="63" r="1.1" fill="#FFF2D6" />
          <circle cx="79" cy="70" r="1.1" fill="#FFF2D6" />
        </svg>
      )
    case 4:
      return (
        <svg viewBox="0 0 160 120" fill="none" aria-hidden="true">
          <rect width="160" height="120" fill={bg} />
          <ellipse cx="80" cy="76" rx="38" ry="18" fill="#000" fillOpacity=".07" />
          <path d="M40 58c0 22 17 34 40 34s40-12 40-34H40Z" fill="#32383D" />
          <ellipse cx="80" cy="58" rx="40" ry="20" fill="#FFFDF9" stroke="#2D3338" strokeWidth="2" />
          <ellipse cx="80" cy="58" rx="35" ry="16" fill="#C44324" />
          <rect x="56" y="49" width="12" height="10" rx="2" fill="#FFF8EE" />
          <rect x="72" y="46" width="13" height="10" rx="2" fill="#FFF4E4" />
          <rect x="89" y="50" width="12" height="10" rx="2" fill="#FFF8EE" />
          <rect x="63" y="59" width="13" height="10" rx="2" fill="#FFF3E0" />
          <rect x="80" y="58" width="13" height="10" rx="2" fill="#FFF8EE" />
          <circle cx="69" cy="56" r="2" fill="#7D2612" />
          <circle cx="87" cy="57" r="2" fill="#7D2612" />
          <circle cx="77" cy="65" r="2" fill="#7D2612" />
          <circle cx="95" cy="61" r="1.8" fill="#7D2612" />
          <path d="M62 53l3 1M78 51l3-1M85 62l4 1M70 63l3-2" stroke="#4D9146" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    case 5:
      return (
        <svg viewBox="0 0 160 120" fill="none" aria-hidden="true">
          <rect width="160" height="120" fill={bg} />
          <ellipse cx="80" cy="68" rx="47" ry="29" fill="#000" fillOpacity=".06" />
          <ellipse cx="80" cy="64" rx="45" ry="27" fill="#FFFDF9" stroke="#CEDAD0" strokeWidth="1.5" />
          <ellipse cx="80" cy="64" rx="35" ry="19" fill="#F2F7F2" />
          <rect x="52" y="54" width="18" height="11" rx="4" transform="rotate(-16 52 54)" fill="#4D9454" />
          <rect x="70" y="49" width="20" height="11" rx="4" transform="rotate(10 70 49)" fill="#63AD68" />
          <rect x="87" y="57" width="19" height="11" rx="4" transform="rotate(-8 87 57)" fill="#44894B" />
          <rect x="59" y="63" width="20" height="11" rx="4" transform="rotate(6 59 63)" fill="#77BE7A" />
          <rect x="77" y="64" width="18" height="11" rx="4" transform="rotate(-12 77 64)" fill="#58A15E" />
          <circle cx="62" cy="57" r="2" fill="#BCE3B8" />
          <circle cx="80" cy="55" r="2" fill="#BCE3B8" />
          <circle cx="71" cy="68" r="2" fill="#BCE3B8" />
          <circle cx="75" cy="61" r="2.2" fill="#FFF6DD" />
          <circle cx="88" cy="62" r="2" fill="#FFF6DD" />
          <path d="M67 59l5 3M84 55l4 3" stroke="#D14933" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )
    case 6:
      return (
        <svg viewBox="0 0 160 120" fill="none" aria-hidden="true">
          <rect width="160" height="120" fill={bg} />
          <ellipse cx="80" cy="79" rx="38" ry="16" fill="#000" fillOpacity=".07" />
          <path d="M40 57c0 24 16 36 40 36s40-12 40-36H40Z" fill="#7C563E" />
          <path d="M36 58c-5 0-6 8 0 10M124 58c5 0 6 8 0 10" stroke="#684530" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="80" cy="57" rx="40" ry="19" fill="#92684D" />
          <ellipse cx="80" cy="57" rx="35" ry="15" fill="#E8B85C" />
          <ellipse cx="66" cy="56" rx="10" ry="6.5" fill="#6E4632" />
          <path d="M62 56h8M66 53v6" stroke="#E8CEAA" strokeWidth="1.4" strokeLinecap="round" />
          <ellipse cx="92" cy="54" rx="9.5" ry="6" fill="#633D2A" />
          <path d="M89 54h6M92 51.5v5" stroke="#E8CEAA" strokeWidth="1.4" strokeLinecap="round" />
          <ellipse cx="81" cy="64" rx="11" ry="6" fill="#F2D7A8" />
          <circle cx="77" cy="54" r="2.3" fill="#D2432A" />
          <circle cx="99" cy="62" r="2.2" fill="#D2432A" />
          <path d="M68 35c0-5 3-7 3-11M80 33c0-5 3-7 3-11M92 35c0-5 3-7 3-11" stroke="#BFA992" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 7:
      return (
        <svg viewBox="0 0 160 120" fill="none" aria-hidden="true">
          <rect width="160" height="120" fill={bg} />
          <ellipse cx="80" cy="68" rx="48" ry="29" fill="#000" fillOpacity=".06" />
          <ellipse cx="80" cy="64" rx="46" ry="27" fill="#FFFDF9" stroke="#D1DBCE" strokeWidth="1.5" />
          <ellipse cx="80" cy="64" rx="36" ry="20" fill="#F7F8F3" />
          <path d="M53 59c8-5 18-6 26-2M58 67c10-4 20-3 29 1M73 53c9-2 19 0 27 5M67 73c10-2 20-3 28-6" stroke="#3F8E47" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M56 64c9-3 18-6 27-4M66 57c9 2 18 5 27 3M71 69c8-3 17-3 25 1" stroke="#B66B43" strokeWidth="4" strokeLinecap="round" />
          <path d="M62 61c7-2 14-3 20-1M76 66c6 1 13 0 18-2" stroke="#62B264" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )
    case 8:
      return (
        <svg viewBox="0 0 160 120" fill="none" aria-hidden="true">
          <rect width="160" height="120" fill={bg} />
          <ellipse cx="80" cy="76" rx="39" ry="17" fill="#000" fillOpacity=".07" />
          <path d="M41 61c0 20 17 31 39 31s39-11 39-31H41Z" fill="#FFFDF9" stroke="#D7CEBF" strokeWidth="1.5" />
          <path d="M45 61c4-19 19-28 35-28s31 9 35 28H45Z" fill="#F2C85B" />
          <ellipse cx="80" cy="61" rx="35" ry="11" fill="#F6D575" />
          <circle cx="64" cy="49" r="3" fill="#FFF3C4" />
          <circle cx="77" cy="44" r="3" fill="#FFF3C4" />
          <circle cx="91" cy="49" r="3" fill="#FFF3C4" />
          <circle cx="70" cy="56" r="2.5" fill="#E8AE38" />
          <circle cx="86" cy="56" r="2.5" fill="#E8AE38" />
          <circle cx="96" cy="57" r="2.5" fill="#FFF3C4" />
          <circle cx="60" cy="57" r="2.2" fill="#4D9146" />
          <circle cx="79" cy="51" r="2.2" fill="#4D9146" />
          <circle cx="89" cy="53" r="2" fill="#4D9146" />
          <circle cx="74" cy="60" r="2" fill="#D96B43" />
        </svg>
      )
    case 9:
      return (
        <svg viewBox="0 0 160 120" fill="none" aria-hidden="true">
          <rect width="160" height="120" fill={bg} />
          <ellipse cx="80" cy="68" rx="48" ry="29" fill="#000" fillOpacity=".06" />
          <ellipse cx="80" cy="64" rx="46" ry="27" fill="#2A2624" />
          <ellipse cx="80" cy="64" rx="38" ry="21" fill="#36302D" />
          <path d="M51 60c6-6 14-5 20-1M76 50c7-4 15-1 19 5M92 65c-5 6-14 7-20 4M57 70c7 4 16 3 21-2" stroke="#C93322" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="63" cy="59" r="6.5" fill="#C97936" />
          <circle cx="79" cy="57" r="7" fill="#B56527" />
          <circle cx="93" cy="59" r="6.5" fill="#D1843E" />
          <circle cx="70" cy="68" r="6.5" fill="#C47330" />
          <circle cx="86" cy="68" r="6.5" fill="#B86829" />
          <circle cx="65" cy="57" r="1.2" fill="#FFF3D6" />
          <circle cx="80" cy="55" r="1.2" fill="#FFF3D6" />
          <circle cx="92" cy="58" r="1.2" fill="#FFF3D6" />
          <circle cx="72" cy="67" r="1.2" fill="#FFF3D6" />
          <circle cx="84" cy="67" r="1.2" fill="#FFF3D6" />
        </svg>
      )
    case 10:
      return (
        <svg viewBox="0 0 160 120" fill="none" aria-hidden="true">
          <rect width="160" height="120" fill={bg} />
          <ellipse cx="80" cy="68" rx="48" ry="29" fill="#000" fillOpacity=".06" />
          <ellipse cx="80" cy="64" rx="46" ry="27" fill="#FFFDF9" stroke="#CEDBCE" strokeWidth="1.5" />
          <ellipse cx="80" cy="64" rx="36" ry="20" fill="#F4F8F4" />
          <path d="M52 67c0-11 11-18 22-14-3 10-12 16-22 14Z" fill="#46914C" />
          <path d="M67 59c5-10 18-13 26-5-7 9-18 11-26 5Z" fill="#59A85D" />
          <path d="M84 65c6-10 18-10 24-2-7 8-17 9-24 2Z" fill="#3B8242" />
          <path d="M60 72c6-9 19-10 26-2-7 8-18 9-26 2Z" fill="#6BB86D" />
          <path d="M54 66c6-4 12-7 17-9M70 59c6-3 13-4 19-4M63 71c7-3 14-4 20-3" stroke="#E3F2DC" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="77" cy="61" r="2.2" fill="#FFF4D1" />
          <circle cx="84" cy="64" r="2" fill="#FFF4D1" />
          <circle cx="72" cy="66" r="1.8" fill="#FFF4D1" />
        </svg>
      )
    case 11:
      return (
        <svg viewBox="0 0 160 120" fill="none" aria-hidden="true">
          <rect width="160" height="120" fill={bg} />
          <ellipse cx="80" cy="77" rx="38" ry="16" fill="#000" fillOpacity=".06" />
          <path d="M41 58c0 22 16 33 39 33s39-11 39-33H41Z" fill="#E6ECE8" stroke="#C5D1CA" strokeWidth="1.5" />
          <ellipse cx="80" cy="58" rx="39" ry="18" fill="#FFFDF9" stroke="#C5D1CA" strokeWidth="1.5" />
          <ellipse cx="80" cy="58" rx="34" ry="14" fill="#EDE7D4" />
          <rect x="54" y="51" width="18" height="11" rx="3" transform="rotate(-8 54 51)" fill="#D4E5D2" stroke="#9BB99A" strokeWidth="1" />
          <rect x="82" y="53" width="18" height="11" rx="3" transform="rotate(9 82 53)" fill="#D4E5D2" stroke="#9BB99A" strokeWidth="1" />
          <ellipse cx="75" cy="62" rx="10" ry="6" fill="#B5896B" />
          <circle cx="72" cy="62" r="2.2" fill="#F6EFE5" />
          <circle cx="88" cy="53" r="1.8" fill="#52914C" />
          <circle cx="67" cy="55" r="1.8" fill="#52914C" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 160 120" fill="none" aria-hidden="true">
          <rect width="160" height="120" fill={bg} />
          <ellipse cx="80" cy="77" rx="36" ry="15" fill="#000" fillOpacity=".06" />
          <path d="M44 58c0 21 15 32 36 32s36-11 36-32H44Z" fill="#FFFDF9" stroke="#E4D7C0" strokeWidth="1.5" />
          <ellipse cx="80" cy="58" rx="36" ry="17" fill="#FFFDF9" stroke="#E4D7C0" strokeWidth="1.5" />
          <ellipse cx="80" cy="58" rx="31" ry="13.5" fill="#F9B83C" />
          <ellipse cx="77" cy="59" rx="16" ry="7" fill="#FFF7E4" fillOpacity=".85" />
          <rect x="61" y="51" width="9" height="8" rx="2" fill="#F29B18" />
          <rect x="74" y="49" width="9" height="8" rx="2" fill="#F7A922" />
          <rect x="87" y="52" width="9" height="8" rx="2" fill="#EE9112" />
          <rect x="72" y="59" width="9" height="7" rx="2" fill="#F5A11D" />
          <circle cx="66" cy="62" r="1.7" fill="#E65F46" />
          <circle cx="84" cy="63" r="1.7" fill="#E65F46" />
          <circle cx="92" cy="60" r="1.7" fill="#E65F46" />
          <path d="M84 48c3-4 8-5 11-2-3 4-7 5-11 2Z" fill="#4E9650" />
        </svg>
      )
  }
}

// Use the CDN only for production guest builds and immutable published dish photos.
const base = import.meta.env.BASE_URL
const photoKey = /^https:\/\/tos\.xiong35\.cn\/apps\/menu\/dishes\/([0-9a-f]{32}\.webp)$/

export function Art({
  preview,
  url,
  art = 1,
  name = '',
}: {
  preview?: 240 | 480
  url?: string
  art?: number
  name?: string
}) {
  if (url) {
    const key = preview && base.startsWith('https://') && photoKey.exec(url)?.[1]
    const src = key ? base + 'images/' + preview + '/' + key : url
    return (
      <div className="art photo">
        <img key={src} src={src} alt={name} loading="lazy" onError={event => {
          const image = event.currentTarget
          if (key && image.src !== url) image.src = url
        }} />
      </div>
    )
  }
  return (
    <div className="art" style={{backgroundColor:DISH_BG[(((art||1)-1)%12+12)%12+1]}}>
      <DishSvg art={art || 1} />
    </div>
  )
}
