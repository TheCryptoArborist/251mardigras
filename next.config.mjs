/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingIncludes: {
    "/play/moonpie-motorway": ["./games/moonpie-motorway/dist/**/*"],
    "/play/moonpie-motorway/**": ["./games/moonpie-motorway/dist/**/*"],
    "/api/countdown-card": [
      "./public/images/parade-share-banner.jpg",
      "./public/images/mystic-societies/etruscans-logo.svg",
      "./public/images/mystic-societies/etruscans-fantasy-island-2027-logo.webp",
      "./public/images/mystic-societies/mobile-mystics-ball-2027.webp"
    ],
    "/api/events/*/share-card": [
      "./public/images/event-flyers/**/*",
      "./public/images/event-logos/**/*",
      "./public/images/profile-studio/societies/**/*",
      "./public/images/mystic-societies/**/*",
      "./public/images/food-stops/**/*",
      "./public/images/mardi-gras-mobile-logo.png"
    ]
  },
  async redirects() {
    return [
      {
        source: "/mardi-gras-gear/lemontees",
        destination: "/mardi-gras-gear/lemon-ts",
        permanent: true
      },
      {
        source: "/arcade",
        destination: "/play",
        permanent: false
      },
      {
        source: "/resources",
        destination: "/",
        permanent: true
      },
      {
        source: "/schedule/krewe-of-saint-jude-2027",
        destination: "/schedule#2027-02-06",
        permanent: true
      },
      {
        source: "/schedule/krewe-de-secondline-february-5-2027",
        destination: "/schedule#2027-02-07",
        permanent: true
      },
      {
        source: "/schedule/floral-parade-february-8-2027",
        destination: "/schedule/king-felix-iii-lundi-gras-2027",
        permanent: true
      }
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.jotform.com",
        pathname: "/uploads/**"
      },
      {
        protocol: "https",
        hostname: "68venturesbowl.com",
        pathname: "/wp-content/uploads/2026/11/2026-Parade-Map_10.22.26-pdf.jpg"
      },
      {
        protocol: "https",
        hostname: "upload.brickinc.net",
        pathname: "/chainfiles/340/creative/201509/635787543834952931-635713022864539120-greers_logo_black.png"
      },
      {
        protocol: "https",
        hostname: "assets.simpleviewinc.com",
        pathname: "/simpleview/image/upload/**/68-Ventures-Bowl-Primary-Logo_*.png"
      }
    ]
  }
};

export default nextConfig;
