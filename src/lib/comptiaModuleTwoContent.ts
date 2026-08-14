export type ComptiaModuleTwoLeak = "SCALE_OVER_PURPOSE" | "WIRELESS_IS_INTERNET" | "ROUTER_EQUALS_WAN" | "STORAGE_BY_DISTANCE";

export const comptiaModuleTwoPublic = {
  code: "A+ 220-1201 M02",
  title: "Classify the network before you name it",
  objective: "Use scale, purpose, ownership, and technology to classify a network scenario and reject its closest distractor.",
  filters: ["Scale", "Purpose", "Ownership", "Technology"],
  reflectionLabels: ["Known", "Inferred", "Guessed"] as const,
  scenarios: [
    { id: "branches", prompt: "A company connects offices in Johannesburg, Cape Town, and Durban through service-provider links. Which network type is the best fit?", choices: [{ id: "lan", label: "LAN" }, { id: "man", label: "MAN" }, { id: "wan", label: "WAN" }, { id: "san", label: "SAN" }] },
    { id: "storage", prompt: "Servers use a dedicated shared storage array for block-level storage traffic. Which network type is the best fit?", choices: [{ id: "lan", label: "LAN" }, { id: "wan", label: "WAN" }, { id: "wlan", label: "WLAN" }, { id: "san", label: "SAN" }] },
  ],
  environments: [
    { id: "soho", label: "SOHO", clue: "One integrated device combines routing, Wi-Fi, DHCP, firewall, and internet access." },
    { id: "enterprise", label: "Enterprise", clue: "Dedicated network devices, central management, redundancy, and multiple layers." },
    { id: "datacenter", label: "Datacentre", clue: "Dense servers and storage with specialised power, cooling, access control, and availability." },
  ],
} as const;
