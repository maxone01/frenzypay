import { escapeHTML as esc } from "../../shared/text.ts";
import { signIn, type Kind, type Session } from "../wallet/index.ts";

// Simplified "N" mark used as a decorative stand-in, not the official NEAR logo asset.
const NEAR_MARK = `<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="currentColor" d="M16.9 3.4 13 9.2c-.3.4.2.9.6.6l3.8-3.3c.1-.1.3 0 .3.2v11.1c0 .2-.3.3-.4.1L6.6 3.9A1.7 1.7 0 0 0 5.2 3h-.4C3.800 3 3 3.800 3 4.800v14.400c0 1 .8 1.800 1.800 1.800.6 0 1.200-.3 1.500-.8L10.200 15c.3-.4-.2-.9-.6-.6l-3.800 3.300c-.1.1-.3 0-.3-.2V6.400c0-.2.3-.3.4-.1l10.400 12.500c.3.400.8.600 1.400.6h.4c1 0 1.800-.8 1.800-1.800V4.800c0-1-.8-1.800-1.800-1.800-.6 0-1.200.3-1.500.4z"/></svg>`;

export function mountLogin(el: HTMLElement, onSignedIn: (s: Session) => void, notice = ""): () => void {
  let alive = true;
  // Chips sit at fixed angles on two rings around the NEAR Intents core.
  const chain = (cls: string, label: string, deg: number, icon: string) => {
    const r = (deg * Math.PI) / 180;
    return `<span class="pos" style="left:${(50 + 50 * Math.sin(r)).toFixed(1)}%;top:${(50 - 50 * Math.cos(r)).toFixed(1)}%"><span class="orbit-chip ${cls}"><img src="/img/tokens/${icon}" alt="" width="18" height="18" />${label}</span></span>`;
  };
  el.innerHTML = `<section class="login">
  <div class="login-hero">
    <div class="login-copy">
      <p class="eyebrow">Invoices that settle onchain</p>
      <h1>Get paid from <em>any chain</em><br />into your own NEAR account</h1>
      <p class="muted">Send an invoice in USDC or USDT. Your client pays with whatever token they have, and it lands in your own Intents account. We never touch your keys or your money, and signing in doesn't send a transaction.</p>
    </div>
    <div class="inv-mock" aria-hidden="true">
      <div class="inv-head"><span>Invoice 0042</span><span class="inv-status">Paid</span></div>
      <div class="inv-from">Studio Kopi, Bandung</div>
      <dl class="inv-lines">
        <div><dt>Brand identity, 2 rounds</dt><dd>900.00</dd></div>
        <div><dt>Packaging files</dt><dd>300.00</dd></div>
      </dl>
      <div class="inv-total"><span>Total</span><strong>1,200.00 USDC</strong></div>
      <div class="inv-paid"><img src="/img/tokens/eth.svg" alt="" width="18" height="18" />Client paid with 0.34 ETH</div>
      <div class="inv-paid to">Settled to <b>studiokopi.near</b></div>
    </div>
  </div>
  <div class="login-options">
    <div class="panel login-card">
      <h2><span class="near-badge sm">${NEAR_MARK}</span>NEAR account</h2>
      <p class="fine">HOT, Meteor or Intear wallet. Your Intents account is your NEAR account id.</p>
      <button class="primary full" data-connect="near" aria-haspopup="dialog">Connect NEAR wallet</button>
    </div>
    <div class="panel login-card">
      <h2>EVM account</h2>
      <p class="fine">Browser wallet such as MetaMask (regular accounts only, not smart-contract wallets). Your Intents account is your 0x address.</p>
      <button class="primary full" data-connect="evm">Connect EVM wallet</button>
    </div>
  </div>
  <p class="error" id="login-status" role="status">${esc(notice)}</p>
  <p class="fine powered">Powered by <img class="ni-logo dark" src="/img/near-intents.png" alt="NEAR Intents" /></p>
</section>`;
  const hero = el.querySelector<HTMLElement>(".login-hero")!;
  let raf = 0;
  let tx = 0, ty = 0, cx = 0, cy = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tick = () => {
    cx += (tx - cx) * 0.07;
    cy += (ty - cy) * 0.07;
    hero.style.setProperty("--mx", cx.toFixed(3));
    hero.style.setProperty("--my", cy.toFixed(3));
    raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(tick) : 0;
  };
  const aim = (x: number, y: number) => {
    const r = hero.getBoundingClientRect();
    tx = Math.max(-1, Math.min(1, ((x - r.left) / r.width - 0.5) * 2));
    ty = Math.max(-1, Math.min(1, ((y - r.top) / r.height - 0.5) * 2));
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const onMove = (e: PointerEvent) => aim(e.clientX, e.clientY);
  const onLeave = () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(tick); };
  if (!reduce) {
    window.addEventListener("pointermove", onMove);
    hero.addEventListener("pointerleave", onLeave);
  }
  const status = el.querySelector<HTMLElement>("#login-status")!;
  const buttons = () => el.querySelectorAll<HTMLButtonElement>("button");

  async function run(kind: Kind) {
    buttons().forEach((b) => (b.disabled = true));
    status.className = "fine";
    status.textContent = "Waiting for your wallet…";
    try {
      const s = await signIn(kind);
      if (alive) onSignedIn(s);
    } catch (e) {
      if (!alive) return;
      status.className = "error";
      const msg = e instanceof Error ? e.message : typeof e === "string" ? e : "";
      status.textContent = !msg
        ? "Sign-in was cancelled or failed."
        : /failed to fetch|networkerror|load failed/i.test(msg)
          ? "Network error while contacting the wallet or server. Try again."
          : msg;
    } finally {
      if (alive) buttons().forEach((b) => (b.disabled = false));
    }
  }

  el.querySelector<HTMLButtonElement>('[data-connect="near"]')!.onclick = () => run("near");
  el.querySelector<HTMLButtonElement>('[data-connect="evm"]')!.onclick = () => run("evm");
  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", onMove);
  };
}
