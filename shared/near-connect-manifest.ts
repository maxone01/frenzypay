// The wallet list handed to @hot-labs/near-connect. Passing it inline stops the library from fetching its
// default manifest from a moving branch on GitHub, and every executor URL below is pinned to a commit, so the
// wallet code that runs in the sandbox only changes when this file changes. server/csp.ts allows exactly
// these executor URLs, so adding a wallet here also needs its origins added there (tests/server/csp.test.ts
// checks the executors).
//
// Only HOT and Meteor are listed: both sign NEP-413 messages and send transactions on mainnet without a page
// redirect, which is what sign-in and intents.near key registration need.
//
// To update a wallet: read the new executor at its new commit, then replace the commit hash and `version`.

const HOT_ICON = "data:image/png;base64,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";
const METEOR_ICON_SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 400.04 400.04"><defs>` +
  `<linearGradient id="a" x1="215.39" y1="239.47" x2="382.38" y2="239.47" gradientTransform="translate(-122.96 -148.16)" gradientUnits="userSpaceOnUse"><stop offset=".07" stop-color="#0f0f36"/><stop offset=".76" stop-color="#232371"/></linearGradient>` +
  `<linearGradient id="b" x1="285.49" y1="335.04" x2="469.44" y2="335.04" gradientTransform="translate(-78.4 -231.71)" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0f0f36"/><stop offset=".8" stop-color="#232371"/></linearGradient>` +
  `<linearGradient id="c" x1="298.99" y1="428.49" x2="366.74" y2="428.49" gradientTransform="translate(.74 -227.54)" xlink:href="#a"/>` +
  `<linearGradient id="d" x1="36.6" y1="332.92" x2="431.62" y2="332.92" gradientTransform="rotate(-45 58.56 313.83)" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#479ff5"/><stop offset=".22" stop-color="#405ee5"/><stop offset=".35" stop-color="#523bda"/><stop offset=".43" stop-color="#5a55ce"/><stop offset=".56" stop-color="#5a55ce"/><stop offset=".76" stop-color="#3b3cbb"/><stop offset=".87" stop-color="#171e9b"/><stop offset="1" stop-color="#171e9b"/></linearGradient></defs>` +
  `<path d="M105 65.29h128.39a26 26 0 0 1 26 26 26 26 0 0 1-26 26H105a12.54 12.54 0 0 1-12.57-12.49v-27A12.54 12.54 0 0 1 105 65.29Z" transform="rotate(-45 175.92 91.31)" fill="url(#a)"/>` +
  `<path d="M220.2 76.74h144.24A26.59 26.59 0 0 1 391 103.33a26.59 26.59 0 0 1-26.59 26.59H220.2a13.11 13.11 0 0 1-13.11-13.11v-27a13.11 13.11 0 0 1 13.11-13.07Z" transform="rotate(-45 299.06 103.33)" fill="url(#b)"/>` +
  `<rect x="299.73" y="176.9" width="67.75" height="48.08" rx="24.04" transform="rotate(-45 333.6 200.95)" fill="url(#c)"/>` +
  `<path d="m339.09 99.35-64.8 64.8a25.5 25.5 0 0 1-36.05 0 25.49 25.49 0 0 1 0-36L252 114.37c8.68-8.69 9.33-22.93.81-31.77a22.3 22.3 0 0 0-31.81-.29l-60.82 60.83a25.49 25.49 0 0 1-36 0 25.5 25.5 0 0 1 0-36.06l20.26-20.27a22.31 22.31 0 0 0-.3-31.83c-8.84-8.52-23.08-7.86-31.76.82l-55 55c-.26.25-.48.53-.72.79A163.53 163.53 0 0 0 287.8 342.86l-.2-.2c.26-.24.53-.46.79-.72l97.09-97.09c8.68-8.68 9.34-22.92.81-31.76a22.31 22.31 0 0 0-31.83-.3s18.18-18.15-9.8 9.86a23.25 23.25 0 0 1-32.9 0 23.25 23.25 0 0 1 0-32.9l59.39-59.39a22.31 22.31 0 0 0-.3-31.83c-8.85-8.53-23.08-7.86-31.76.82Z" fill="url(#d)"/>` +
  `<rect x="62.59" y="94.34" width="50.97" height="25.49" rx="12.74" transform="rotate(-45 88.07 107.1)" fill="#a4a1ef"/><circle cx="124.11" cy="71.04" r="12.74" fill="#c2bffc"/>` +
  `<rect x="208.62" y="89.84" width="38.23" height="25.49" rx="12.74" transform="rotate(-45 227.74 102.58)" fill="#786bee"/></svg>`;

/** The subset of near-connect's WalletManifest this app fills in; kept structural so server code needs no import. */
export type PinnedWalletManifest = {
  id: string;
  name: string;
  icon: string;
  description: string;
  website: string;
  version: string;
  executor: string;
  type: "sandbox";
  platform: Record<string, string>;
  features: Record<string, boolean>;
  permissions: { storage?: boolean; allowsOpen?: string[]; external?: string[] };
};

export const NEAR_CONNECT_WALLETS: PinnedWalletManifest[] = [
  {
    id: "hot-wallet",
    name: "HOT Wallet",
    // HOT's executor already loads this exact image from storage.herewallet.app, so the icon adds no origin.
    icon: HOT_ICON,
    description: "Secure Multichain wallet. Manage assets, refuel gas, and mine $HOT on any device with HOT Wallet",
    website: "https://hot-labs.org/wallet",
    version: "1.0.4",
    executor: "https://raw.githubusercontent.com/hot-dao/near-selector/b8207d0b303914f264c50be5ac849d5fe028f069/repository/hotwallet.js",
    type: "sandbox",
    platform: {
      android: "https://play.google.com/store/apps/details?id=app.herewallet.hot&hl=en",
      ios: "https://apps.apple.com/us/app/hot-wallet/id6740916148",
      chrome: "https://chromewebstore.google.com/detail/hot-wallet/mpeengabcnhhjjgleiodimegnkpcenbk",
      firefox: "https://addons.mozilla.org/en-US/firefox/addon/hot-wallet",
      tga: "https://t.me/hot_wallet/app",
    },
    features: {
      signMessage: true,
      signInWithoutAddKey: true,
      signAndSendTransaction: true,
      signAndSendTransactions: true,
      signInAndSignMessage: true,
      mainnet: true,
    },
    permissions: {
      storage: true,
      allowsOpen: [
        "https://download.hot-labs.org",
        "https://hot-labs.org/wallet",
        "https://t.me/hot_wallet/app",
        "https://app.hot-labs.org/link",
        "https://play.google.com",
        "https://apps.apple.com",
        "hotwallet://",
        "intent://",
      ],
      external: ["Telegram.WebApp", "TelegramWebviewProxy"],
    },
  },
  {
    id: "meteor-wallet",
    name: "Meteor Wallet",
    icon: `data:image/svg+xml,${encodeURIComponent(METEOR_ICON_SVG)}`,
    description: "The most simple and secure wallet to manage your crypto, access DeFi, and explore Web3",
    website: "https://meteorwallet.app/",
    version: "1.1.1",
    executor:
      "https://raw.githubusercontent.com/Meteor-Wallet/meteor_wallet_sdk/6369ad789d2f3aaf8e6ccb065021723111027174/storage/meteor-near-connect-latest.js",
    type: "sandbox",
    platform: {
      web: "https://wallet.meteorwallet.app",
      chrome: "https://chromewebstore.google.com/detail/meteor-wallet/pcndjhkinnkaohffealmlmhaepkpmgkb",
      android: "https://play.google.com/store/apps/details?id=app.meteorwallet.v2",
      ios: "https://apps.apple.com/us/app/meteor-wallet/id6739558223",
    },
    features: {
      signMessage: true,
      signInWithoutAddKey: true,
      signInAndSignMessage: true,
      signAndSendTransaction: true,
      signAndSendTransactions: true,
      mainnet: true,
    },
    permissions: {
      storage: true,
      allowsOpen: ["https://chromewebstore.google.com", "https://wallet.meteorwallet.app", "https://meteorwallet.app", "meteorwallet://"],
      external: ["meteorCom", "meteorComV2"],
    },
  },
];

/** NEAR RPC the sandboxed wallets are told to use (near-connect `providers.mainnet`). Must be in the CSP. */
export const NEAR_CONNECT_RPC = "https://free.rpc.fastnear.com";
