// Thin EIP-1193 adapter over the injected `window.ethereum`. EOAs only: the server verifies
// signatures with ecrecover, so smart-contract (EIP-1271) wallets cannot sign in.
import { addChainParams, chainById, type EvmPayPlan } from "../../shared/wallet-pay.ts";

export type Eip1193Provider = { request(args: { method: string; params?: unknown[] }): Promise<unknown> };

let current: string | null = null;

// EIP-6963: wallets announce themselves, so they are found even when they do not set `window.ethereum`
// (Brave Wallet on mobile with "default wallet" off, or several wallets installed at once).
type Announced = { info?: { name?: string; rdns?: string }; provider?: Eip1193Provider };
const announced: Announced[] = [];
if (typeof window !== "undefined") {
  window.addEventListener("eip6963:announceProvider", (e) => {
    const d = (e as CustomEvent<Announced>).detail;
    if (d?.provider && typeof d.provider.request === "function" && !announced.some((a) => a.provider === d.provider)) announced.push(d);
  });
  window.dispatchEvent(new Event("eip6963:requestProvider"));
}

function findProvider(): Eip1193Provider | undefined {
  const w = window as unknown as { ethereum?: Eip1193Provider & { providers?: Eip1193Provider[] } };
  if (w.ethereum && typeof w.ethereum.request === "function") return w.ethereum;
  window.dispatchEvent(new Event("eip6963:requestProvider"));
  const pick = announced.find((a) => /brave|metamask/i.test(`${a.info?.rdns ?? ""} ${a.info?.name ?? ""}`)) ?? announced[0];
  return pick?.provider;
}

function provider(): Eip1193Provider {
  const p = findProvider();
  if (!p) throw new Error("No EVM wallet found. In Brave, open Settings > Web3 and set the default wallet to Brave Wallet, then reload. Otherwise install a wallet such as MetaMask.");
  return p;
}

function utf8Hex(s: string): string {
  return "0x" + Array.from(new TextEncoder().encode(s), (b) => b.toString(16).padStart(2, "0")).join("");
}

const ADDR = /^0x[0-9a-fA-F]{40}$/;
const pickAddr = (v: unknown): string | undefined => {
  const list = Array.isArray(v) ? v : v && typeof v === "object" && "accounts" in v ? (v as { accounts: unknown }).accounts : [];
  return Array.isArray(list) ? list.find((a): a is string => typeof a === "string" && ADDR.test(a)) : undefined;
};

export async function connectEvm(): Promise<string> {
  const p = provider();
  let first = pickAddr(await p.request({ method: "eth_requestAccounts" }));
  // Some wallets (Brave Wallet, in-app browsers) answer with an empty list until the site has permission.
  if (!first) {
    try {
      await p.request({ method: "wallet_requestPermissions", params: [{ eth_accounts: {} }] });
    } catch (e) {
      if ((e as { code?: unknown })?.code === 4001) throw e;
    }
    first = pickAddr(await p.request({ method: "eth_accounts" }));
  }
  if (!first) throw new Error("Your wallet returned no account. Unlock it, make sure it has an EVM account, and allow this site to see it, then try again.");
  current = first.toLowerCase();
  return current;
}

/** ERC-191 `personal_sign` of a UTF-8 message with the connected account. */
export async function signErc191(message: string): Promise<string> {
  if (!current) throw new Error("Connect an EVM wallet first.");
  const sig = await provider().request({ method: "personal_sign", params: [utf8Hex(message), current] });
  if (typeof sig !== "string" || !/^0x[0-9a-fA-F]+$/.test(sig)) throw new Error("The wallet returned an invalid signature.");
  return sig;
}

export function hasEvmProvider(): boolean {
  return !!findProvider();
}

const addressList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((a): a is string => typeof a === "string" && /^0x[0-9a-fA-F]{40}$/.test(a)) : []);

/** Accounts the wallet already exposes to this site (`eth_accounts`: never opens a popup). */
export async function evmAccounts(): Promise<string[]> {
  if (!hasEvmProvider()) return [];
  try {
    return addressList(await provider().request({ method: "eth_accounts" }));
  } catch {
    return [];
  }
}

/** Ask the wallet to expose accounts (`eth_requestAccounts`). Does not change the signing account. */
export async function requestEvmAccounts(): Promise<string[]> {
  return addressList(await provider().request({ method: "eth_requestAccounts" }));
}

const errorCode = (e: unknown): unknown => {
  const err = e as { code?: unknown; data?: { originalError?: { code?: unknown } } } | null;
  return err?.code ?? err?.data?.originalError?.code;
};

const chainIdOf = async (p: Eip1193Provider): Promise<number> => {
  const v = await p.request({ method: "eth_chainId" });
  return typeof v === "string" ? Number.parseInt(v, 16) : typeof v === "number" ? v : NaN;
};

/** Put the wallet on `chainId`: switch, or add the chain first when the wallet does not know it (4902). */
async function ensureChain(p: Eip1193Provider, chainId: number): Promise<void> {
  if ((await chainIdOf(p)) === chainId) return;
  const hex = `0x${chainId.toString(16)}`;
  try {
    await p.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hex }] });
  } catch (e) {
    if (errorCode(e) !== 4902) throw e;
    await p.request({ method: "wallet_addEthereumChain", params: [addChainParams(chainId)] });
    if ((await chainIdOf(p)) !== chainId) await p.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hex }] });
  }
  if ((await chainIdOf(p)) !== chainId) throw new Error(`Switch your wallet to ${chainById(chainId)?.name ?? `chain ${chainId}`} and try again. Nothing was sent.`);
}

/**
 * Send one payment exactly as planned: ask for an account, move the wallet to the plan's chain, then
 * eth_sendTransaction (native value to the deposit address, or ERC-20 transfer calldata to the token).
 * The wallet shows the transaction and the payer approves or rejects it there. Returns the tx hash.
 */
export async function payEvm(plan: EvmPayPlan): Promise<string> {
  const p = provider();
  const from = addressList(await p.request({ method: "eth_requestAccounts" }))[0];
  if (!from) throw new Error("The wallet did not return an account.");
  await ensureChain(p, plan.chainId);
  const tx: Record<string, string> = { from, to: plan.to, value: plan.value };
  if (plan.data) tx.data = plan.data;
  const hash = await p.request({ method: "eth_sendTransaction", params: [tx] });
  if (typeof hash !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(hash)) throw new Error("The wallet did not return a transaction hash. Check your wallet's activity before paying again.");
  return hash;
}

export function evmConnectedAccount(): string | null {
  return current;
}

export function disconnectEvm(): void {
  current = null;
}
