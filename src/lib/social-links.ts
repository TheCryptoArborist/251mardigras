export const FACEBOOK_PAGE = "https://www.facebook.com/mardigrasmobileal/";
export const MG251_YOUTUBE_HANDLE = "@MobileMardiGras";

export const MG251_SOCIAL_LINKS = [
  {
    label: "Facebook",
    href: FACEBOOK_PAGE,
    action: "Follow",
    featured: true
  },
  {
    label: "YouTube",
    href: `https://www.youtube.com/${MG251_YOUTUBE_HANDLE}?sub_confirmation=1`,
    action: "Subscribe",
    featured: true
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/mardi_gras_mobile_alabama",
    action: "Follow",
    featured: false
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@mobilemardigras",
    action: "Follow",
    featured: false
  },
  {
    label: "X",
    href: "https://x.com/MobMardiGras",
    action: "Follow",
    featured: false
  }
] as const;

export type SocialPlatform = (typeof MG251_SOCIAL_LINKS)[number]["label"];
