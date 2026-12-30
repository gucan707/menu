import { lazy, Suspense } from 'react'
import {Photo, type PhotoOptions} from './Photo'

const DishIllustration = lazy(() => import('./DishIllustration'))

const INK = '#292929'
const PATCH = '#252525'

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
      <circle cx="20" cy="31" r="4.2" fill="#474747" />
      <circle cx="60" cy="31" r="4.2" fill="#474747" />
      {/* Panda head */}
      <path
        d="M14 48C14 33 25 25 40 25s26 8 26 23c0 14.5-9.5 22-26 22S14 62.5 14 48Z"
        fill="#fff"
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
      <circle cx="29.5" cy="44" r="2.6" fill="#fff" />
      <circle cx="30.2" cy="43.3" r="1" fill="#fff" />
      {wink ? (
        <path
          d="M48 44.5c1.8-2 4.6-2 6.4 0"
          stroke="#fff"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      ) : (
        <>
          <circle cx="50.5" cy="44" r="2.6" fill="#fff" />
          <circle cx="51.2" cy="43.3" r="1" fill="#fff" />
        </>
      )}
      {/* Rosy cheeks */}
      <ellipse cx="22.5" cy="54.5" rx="4.8" ry="3" fill="#ff8da6" />
      <ellipse cx="57.5" cy="54.5" rx="4.8" ry="3" fill="#ff8da6" />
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
        fill="#fff"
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

export function Art({
  preview,
  priority,
  url,
  art = 1,
  name = '',
}: PhotoOptions & { url?: string; art?: number; name?: string }) {
  if (url)
    return <Photo preview={preview} priority={priority} url={url} name={name} />
  return (
    <div className="art">
      <Suspense fallback={null}>
        <DishIllustration art={art || 1} />
      </Suspense>
    </div>
  )
}
