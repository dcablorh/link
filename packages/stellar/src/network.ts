export type NetworkName = "testnet" | "public" | "futurenet" | "local";

export interface NetworkConfig {
  name: NetworkName;
  passphrase: string;
  horizonUrl: string;
  rpcUrl: string;
  label: string;
}

export const NETWORKS: Record<NetworkName, NetworkConfig> = {
  testnet: {
    name: "testnet",
    passphrase: "Test SDF Network ; September 2015",
    horizonUrl: "https://horizon-testnet.stellar.org",
    rpcUrl: "https://soroban-testnet.stellar.org",
    label: "Stellar Testnet",
  },
  public: {
    name: "public",
    passphrase: "Public Global Stellar Network ; September 2015",
    horizonUrl: "https://horizon.stellar.org",
    rpcUrl: "https://soroban.stellar.org",
    label: "Stellar Public Network",
  },
  futurenet: {
    name: "futurenet",
    passphrase: "Test SDF Future Network ; October 2022",
    horizonUrl: "https://horizon-futurenet.stellar.org",
    rpcUrl: "https://rpc-futurenet.stellar.org",
    label: "Stellar Futurenet",
  },
  local: {
    name: "local",
    passphrase: "Standalone Network ; February 2017",
    horizonUrl: "http://localhost:8000",
    rpcUrl: "http://localhost:8000/soroban/rpc",
    label: "Local Standalone",
  },
};

export function parseNetworkName(value: string | undefined): NetworkName {
  if (value && value in NETWORKS) return value as NetworkName;
  return "testnet";
}

export interface RuntimeNetworkEnv {
  network?: string;
  networkPassphrase?: string;
  horizonUrl?: string;
  rpcUrl?: string;
}

export function resolveNetwork(env: RuntimeNetworkEnv = {}): NetworkConfig {
  const base = NETWORKS[parseNetworkName(env.network ?? process.env.NEXT_PUBLIC_STELLAR_NETWORK)];
  return {
    ...base,
    passphrase: env.networkPassphrase ?? process.env.NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE ?? base.passphrase,
    horizonUrl: env.horizonUrl ?? process.env.NEXT_PUBLIC_HORIZON_URL ?? base.horizonUrl,
    rpcUrl: env.rpcUrl ?? process.env.NEXT_PUBLIC_SOROBAN_RPC_URL ?? base.rpcUrl,
  };
}

/** Protocol 30 baseline verified against testnet RPC in docs/COMPATIBILITY.md. */
export const EXPECTED_PROTOCOL_VERSION = 30;
