/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingIncludes: {
    "/schedule/opengraph-image": [
      "./public/images/social/schedule-jester.png",
      "./public/images/mardi-gras-mobile-logo.png"
    ],
    "/play/moonpie-motorway": ["./games/moonpie-motorway/dist/**/*"],
    "/play/moonpie-motorway/**": ["./games/moonpie-motorway/dist/**/*"],
    "/api/countdown-card": [
      "./public/images/parade-share-banner.jpg",
      "./public/images/profile-studio/societies/**/*",
      "./public/images/ball-societies/**/*",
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
      }
    ]
  }
};

export default nextConfig;
