// Site-wide settings. Edit freely.
export const site = {
  url: 'https://timking.org',
  /** Where download files are served from (the R2 bucket's custom domain). */
  downloadsHost: 'https://dl.timking.org',
  /** The Cloudflare R2 bucket that `npm run app:release` uploads to. */
  r2Bucket: 'timking-downloads',
  owner: 'Tim King',
  /** Shown on /about and in the footer. Leave a field empty to hide it. */
  contact: {
    github: 'https://github.com/M2-King',
    email: '',
  },
};
