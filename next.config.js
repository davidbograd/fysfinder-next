// Next config. Content redirects live here, then clinic-duplicate-redirects.js
// is spread in after them. The Physitrack test exercise redirects to squat.

import clinicDuplicateRedirects from "./clinic-duplicate-redirects.js";

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['next-mdx-remote'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'dbqnutjbrxydltkeftnv.supabase.co',
        pathname: '/**',
      },
      {
        protocol: "https",
        hostname: "img.logo.dev",
        pathname: "/**",
      },
    ],
    qualities: [75, 100],
    // Uploaded filenames are timestamped, so a changed image always gets a new URL.
    // Long TTL keeps the optimizer from re-downloading originals from Supabase Storage.
    minimumCacheTTL: 31536000,
  },
  redirects: async () => {
    return [
      // The Physitrack test page was a hidden preview. The real squat page replaced it.
      {
        source: '/styrkeoevelser/squat-physitrack-test',
        destination: '/styrkeoevelser/squat',
        permanent: true,
      },
      // STarT Back screening tool was deprecated and removed.
      {
        source: '/start-back-screening-tool',
        destination: '/vaerktoejer',
        permanent: true,
      },
      {
        source: '/start-back-screening-tool/lav',
        destination: '/vaerktoejer',
        permanent: true,
      },
      {
        source: '/start-back-screening-tool/medium',
        destination: '/vaerktoejer',
        permanent: true,
      },
      {
        source: '/start-back-screening-tool/hoej',
        destination: '/vaerktoejer',
        permanent: true,
      },
      {
        source: '/ordbog/artrose-slidgigt-',
        destination: '/ordbog/artrose-slidgigt',
        permanent: true,
      },
      {
        source: '/fysioterapeut-artikler/diabetes',
        destination: '/ordbog/diabetes',
        permanent: true,
      },
      {
        source: '/fysioterapeut-artikler/fibromyalgi',
        destination: '/ordbog/fibromyalgi',
        permanent: true,
      },
      {
        source: '/fysioterapeut-artikler/haelspore',
        destination: '/ordbog/haelspore',
        permanent: true,
      },
      {
        source: '/fysioterapeut-artikler/hovedpine',
        destination: '/ordbog/hovedpine',
        permanent: true,
      },
      {
        source: '/fysioterapeut-artikler/kroniske-smerter',
        destination: '/ordbog/kroniske-smerter',
        permanent: true,
      },
      {
        source: '/fysioterapeut-artikler/laendesmerter',
        destination: '/ordbog/laendesmerter',
        permanent: true,
      },
      {
        source: '/fysioterapeut-artikler/migraene',
        destination: '/ordbog/migraene',
        permanent: true,
      },
      {
        source: '/fysioterapeut-artikler/slidgigt-knae',
        destination: '/ordbog/slidgigt-knae',
        permanent: true,
      },
      {
        source: '/fysioterapeut-artikler/whiplash',
        destination: '/ordbog/whiplash',
        permanent: true,
      },
      {
        source: '/fysioterapeut-artikler/frossenskulder',
        destination: '/ordbog/frossen-skulder',
        permanent: true,
      },
      {
        source: '/fysioterapeut-artikler/soevn-effekt',
        destination: '/blog/soevn-effekt',
        permanent: true,
      },
      {
        source: '/fysioterapeut-artikler',
        destination: '/blog',
        permanent: true,
      },
      // Old /oevelser universe → /styrkeoevelser
      {
        source: '/oevelser',
        destination: '/styrkeoevelser',
        permanent: true,
      },
      {
        source: '/oevelser/arme',
        destination: '/styrkeoevelser/arm',
        permanent: true,
      },
      {
        source: '/oevelser/oevre-ryg',
        destination: '/styrkeoevelser/ryg',
        permanent: true,
      },
      {
        source: '/oevelser/:slug',
        destination: '/styrkeoevelser/:slug',
        permanent: true,
      },
      // Scan translators moved under the /vaerktoejer tool namespace.
      {
        source: '/mr-scanning',
        destination: '/vaerktoejer/mr-scanning',
        permanent: true,
      },
      {
        source: '/dexa-scanning',
        destination: '/vaerktoejer/dexa-scanning',
        permanent: true,
      },
      // Online moved from a location to a filter. Next.js merges any incoming
      // filter params (e.g. ?ydernummer=true) into the destination query.
      {
        source: '/find/fysioterapeut/online',
        destination: '/find/fysioterapeut/danmark?online=true',
        permanent: true,
      },
      {
        source: '/find/fysioterapeut/online/:specialty',
        destination: '/find/fysioterapeut/danmark/:specialty?online=true',
        permanent: true,
      },
      // Clinic owner landing page became the root of the clinic-facing section.
      {
        source: '/tilmeld',
        destination: '/for-klinikker',
        permanent: true,
      },
      // Clinic renames (slug regenerates from klinikNavn).
      {
        source: '/klinik/online-knaegenoptraening-med-fysioterapeut-andreas-bjerregaard',
        destination: '/klinik/fysioterapeut-andreas-bjerregaard',
        permanent: true,
      },
      ...clinicDuplicateRedirects,
    ];
  },
}

export default nextConfig
