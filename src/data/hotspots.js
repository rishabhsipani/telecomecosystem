import iconSatellite from "../assets/icons/INSAT _ GSAT Satellite.webp";
import iconNavic from "../assets/icons/NAVIC _ GPS Satellite.webp";
import iconSpace from "../assets/icons/space.jpg";
import iconAircraft from "../assets/icons/aircraft.jpg";
import iconRadar from "../assets/icons/radar.jpg";
import iconTower from "../assets/icons/tower.jpg";
import iconDatacenter from "../assets/icons/datacenter.jpg";
import iconExchange from "../assets/icons/exchange.jpg";
import iconFiber from "../assets/icons/fiber.jpg";
import iconShip from "../assets/icons/ship.jpg";
import iconSubmarine from "../assets/icons/submarine.jpg";
import iconCables from "../assets/icons/cables.jpg";

export const hotspots = [
  {
    id: "insat-gsat",
    name: "INSAT / GSAT Satellite",
    category: "SPACE",
    x: 20.99,
    y: 5.42,
    icon: iconSatellite,
    description:
      "Geostationary communication satellite providing wide-area coverage for telecommunications, broadcasting, and meteorological services across the Indian subcontinent.",
    connections: [
      "Satellite Dish / Earth Station",
      "National Core Network",
      "Mobile Network Tower",
    ],
    details: {
      purpose: "Provides continuous, wide-area geostationary telecommunications coverage across mainland India, remote islands, and maritime zones.",
      functionality: "Operates C, Ku, and Ka-band transponders at 35,786 km altitude to relay broadcast television, VSAT enterprise data, and emergency backhaul.",
      applications: ["DTH & TV Broadcasting", "Remote VSAT Connectivity", "Disaster Recovery Links", "Meteorological Telemetry"],
      specs: [
        { label: "Orbit", value: "Geostationary (35,786 km)" },
        { label: "Frequency", value: "C / Ku / Ka-Band" },
        { label: "Latency", value: "~250 ms one-way" },
        { label: "Coverage", value: "Pan-India & Ocean" },
      ],
    },
  },
  {
    id: "navic-gps",
    name: "NAVIC / GPS Satellite",
    category: "SPACE",
    x: 52.09,
    y: 5.31,
    icon: iconNavic,
    description:
      "Regional navigation satellite system providing accurate real-time positioning and timing services for both civilian and strategic military applications.",
    connections: [
      "National Core Network",
      "Aircraft",
      "Naval & Coast Guard",
    ],
    details: {
      purpose: "Delivers independent, high-precision positioning, navigation, and timing (PNT) synchronization across telecom and transport networks.",
      functionality: "Broadcasts dual-frequency L5 and S-band atomic clock signals to synchronize 4G/5G base stations and guide aviation and maritime vessels.",
      applications: ["5G Network Timing Sync", "Aviation & Maritime Navigation", "Fleet & Asset Tracking", "Precision Surveying"],
      specs: [
        { label: "Constellation", value: "7+ Satellites (GEO/IGSO)" },
        { label: "Frequency", value: "L5 (1176.45 MHz) / S-Band" },
        { label: "Accuracy", value: "< 10 m (Standard)" },
        { label: "Timing", value: "Nanosecond Sync" },
      ],
    },
  },
  {
    id: "aircraft",
    name: "Aircraft",
    category: "AIR",
    x: 73.98,
    y: 10.31,
    icon: iconAircraft,
    description:
      "Airborne communication platform supporting in-flight connectivity, surveillance, and aeronautical mobile services via satellite and ground links.",
    connections: [
      "Air Traffic Control",
      "NAVIC / GPS Satellite",
      "VHF / HF / ADS-B",
    ],
    details: {
      purpose: "Maintains real-time airborne voice, data, and flight telemetry links for commercial, cargo, and defence aviation.",
      functionality: "Combines Ku/Ka-band satellite antennas with line-of-sight VHF/ADS-B transponders for seamless handoffs across airspace sectors.",
      applications: ["In-Flight Wi-Fi", "Cockpit Voice & ACARS", "ADS-B Position Broadcast", "Real-Time Flight Diagnostics"],
      specs: [
        { label: "Air-Ground", value: "VHF / L-Band / Ku-Ka" },
        { label: "Surveillance", value: "ADS-B Out (1090 MHz)" },
        { label: "Navigation", value: "GNSS / NAVIC" },
        { label: "Handoff", value: "Multi-Sector Seamless" },
      ],
    },
  },
  {
    id: "air-traffic-control",
    name: "Air Traffic Control",
    category: "AIR",
    x: 81.82,
    y: 19.23,
    icon: iconRadar,
    description:
      "Ground-based facility managing airspace operations with radar surveillance, communication, and navigation aids for safe air traffic management.",
    connections: ["Aircraft", "Radar Station", "National Core Network"],
    details: {
      purpose: "Coordinates safe aircraft separation, routing, and terminal operations through redundant ground-to-air communication.",
      functionality: "Aggregates radar tracks, ADS-B feeds, and VHF voice channels over low-latency fiber rings connected to regional flight information centres.",
      applications: ["En-Route Traffic Control", "Approach & Tower Ops", "Weather & Conflict Alerts", "Search & Rescue Coordination"],
      specs: [
        { label: "Voice Link", value: "VHF AM (118–137 MHz)" },
        { label: "Backhaul", value: "Redundant Fiber / VSAT" },
        { label: "Availability", value: "99.999% Mission-Critical" },
        { label: "Latency", value: "< 20 ms Core Link" },
      ],
    },
  },
  {
    id: "radar-station",
    name: "Radar Station",
    category: "AIR",
    x: 92.88,
    y: 24.34,
    icon: iconRadar,
    description:
      "Advanced radar installation providing long-range surveillance, weather monitoring, and air defense capabilities through electromagnetic detection systems.",
    connections: [
      "Air Traffic Control",
      "National Core Network",
      "VHF / HF / ADS-B",
    ],
    details: {
      purpose: "Provides primary and secondary electromagnetic surveillance for airspace security and meteorological monitoring.",
      functionality: "Transmits high-power pulsed RF beams and decodes reflected echoes and transponder replies to track altitude, heading, and weather cells.",
      applications: ["Primary Airspace Surveillance", "Secondary SSR Mode-S", "Doppler Weather Tracking", "Coastal Air Defence"],
      specs: [
        { label: "Bands", value: "S-Band / L-Band / X-Band" },
        { label: "Range", value: "Up to 450 km" },
        { label: "Update Rate", value: "4–12 Seconds" },
        { label: "Backhaul", value: "Encrypted Fiber / Microwave" },
      ],
    },
  },
  {
    id: "vhf-hf-adsb",
    name: "VHF / HF / ADS-B",
    category: "AIR",
    x: 14.95,
    y: 37.19,
    icon: iconTower,
    description:
      "Multi-band radio communication and surveillance systems enabling voice, data, and automatic dependent surveillance for aviation safety.",
    connections: [
      "Aircraft",
      "Air Traffic Control",
      "Microwave Communication Tower",
    ],
    details: {
      purpose: "Enables long-range aeronautical radio communication and automated aircraft position broadcasting.",
      functionality: "Uses VHF for line-of-sight sector control, HF ionospheric skywave for oceanic corridors, and 1090 MHz ADS-B receivers for real-time tracking.",
      applications: ["Oceanic HF Voice", "Terminal VHF Control", "ADS-B Ground Network", "Emergency ELT Monitoring"],
      specs: [
        { label: "VHF Range", value: "118–137 MHz (~350 km)" },
        { label: "HF Range", value: "2.8–22 MHz (Transoceanic)" },
        { label: "ADS-B", value: "1090 ES / UAT" },
        { label: "Redundancy", value: "Dual-Site Diversity" },
      ],
    },
  },
  {
    id: "earth-station",
    name: "Satellite Dish / Earth Station",
    category: "SPACE",
    x: 11.9,
    y: 12.0,
    icon: iconSpace,
    description:
      "Terrestrial satellite gateway with large parabolic antennas for uplink/downlink communications, providing connectivity between space and ground network segments.",
    connections: [
      "INSAT / GSAT Satellite",
      "National Core Network",
      "Rural Exchange",
    ],
    details: {
      purpose: "Serves as the terrestrial gateway bridging orbital satellite links with the national fiber-optic backbone.",
      functionality: "Tracks geostationary and MEO satellites with high-gain parabolic dishes, performing RF up/down-conversion and baseband IP routing.",
      applications: ["Satellite Teleports", "TT&C Mission Control", "Rural Backhaul Gateways", "Broadcast Uplink"],
      specs: [
        { label: "Antennas", value: "7.2 m – 13 m Parabolic" },
        { label: "Bands", value: "C / Extended-C / Ku / Ka" },
        { label: "Uplink Power", value: "High-Power SSPA / TWTA" },
        { label: "Core Link", value: "100G Fiber Ring" },
      ],
    },
  },
  {
    id: "core-network",
    name: "National Core Network / Data Center",
    category: "LAND",
    x: 29.5,
    y: 49.7,
    icon: iconDatacenter,
    description:
      "Central telecommunications hub housing core switching, routing, and data processing infrastructure that interconnects all network segments nationwide.",
    connections: [
      "Mobile Network Tower",
      "Telecom Exchange",
      "Fiber Optic Backbone",
      "Satellite Dish / Earth Station",
    ],
    details: {
      purpose: "Acts as the central nervous system of national telecommunications, aggregating and routing multi-terabit traffic across all domains.",
      functionality: "Houses IP/MPLS core routers, optical cross-connects, cloud-native 5G core functions, and redundant peering exchanges.",
      applications: ["National IP/MPLS Routing", "5G Standalone Core", "Cloud & CDN Interconnect", "Disaster-Resilient Peering"],
      specs: [
        { label: "Capacity", value: "Multi-Terabit / sec" },
        { label: "Architecture", value: "IP/MPLS + Optical DWDM" },
        { label: "Uptime", value: "Tier-IV (99.995%+)" },
        { label: "Interconnect", value: "Land, Sea, Air & Space" },
      ],
    },
  },
  {
    id: "mobile-network",
    name: "Mobile Network Tower",
    category: "LAND",
    x: 48.15,
    y: 23.91,
    icon: iconTower,
    description:
      "Cellular base transceiver station providing 4G/5G wireless connectivity to mobile subscribers within its coverage radius across urban and semi-urban areas.",
    connections: [
      "National Core Network",
      "Telecom Exchange",
      "INSAT / GSAT Satellite",
    ],
    details: {
      purpose: "Delivers high-speed wireless voice and broadband connectivity directly to smartphones, IoT sensors, and enterprise devices.",
      functionality: "Converts optical fiber backhaul into multi-band 4G LTE and 5G NR radio signals via sectorized Massive MIMO antennas.",
      applications: ["5G eMBB & Fixed Wireless", "4G LTE VoLTE Coverage", "NB-IoT Smart Grids", "Emergency Cell-on-Wheels"],
      specs: [
        { label: "Technologies", value: "4G LTE / 5G NR (SA & NSA)" },
        { label: "Spectrum", value: "700 MHz / 1800 / 3.5 / 26 GHz" },
        { label: "Backhaul", value: "Fiber / E-Band Microwave" },
        { label: "Latency", value: "1–10 ms (5G)" },
      ],
    },
  },
  {
    id: "rural-exchange",
    name: "Rural Exchange",
    category: "LAND",
    x: 17.05,
    y: 69.61,
    icon: iconExchange,
    description:
      "Remote telecommunications exchange extending connectivity to rural and underserved areas through wireline and wireless last-mile solutions.",
    connections: [
      "National Core Network",
      "Fiber Optic Backbone",
      "Satellite Dish / Earth Station",
    ],
    details: {
      purpose: "Bridges the digital divide by extending reliable broadband, telemedicine, and e-governance to remote villages.",
      functionality: "Terminates long-haul fiber or satellite backhaul at local OLTs and wireless access nodes powered by hybrid solar-grid systems.",
      applications: ["Village BharatNet Wi-Fi", "Telemedicine & E-Learning", "Agri-Tech IoT", "Digital Banking Access"],
      specs: [
        { label: "Access", value: "GPON / FWA / Satellite" },
        { label: "Power", value: "Solar + Battery Backup" },
        { label: "Capacity", value: "1–10 Gbps Uplink" },
        { label: "Coverage", value: "Remote & Rural Clusters" },
      ],
    },
  },
  {
    id: "telecom-exchange",
    name: "Telecom Exchange / Switching Centre",
    category: "LAND",
    x: 26.32,
    y: 58.45,
    icon: iconExchange,
    description:
      "Automated switching facility routing voice and data traffic between subscribers and interconnecting with other exchanges in the national telecom network.",
    connections: [
      "National Core Network",
      "Mobile Network Tower",
      "Fiber Optic Backbone",
    ],
    details: {
      purpose: "Switches regional voice, enterprise leased-line, and broadband subscriber traffic between access networks and the national core.",
      functionality: "Operates carrier-grade softswitches, optical line terminals (OLTs), and metro Ethernet aggregation switches.",
      applications: ["FTTH Broadband Aggregation", "Enterprise MPLS VPNs", "VoIP & PSTN Switching", "Metro Ring Protection"],
      specs: [
        { label: "Switching", value: "Metro Ethernet / OLT" },
        { label: "Protection", value: "< 50 ms Ring Failover" },
        { label: "Interfaces", value: "10G / 100G Optical" },
        { label: "Sync", value: "PTP IEEE 1588v2" },
      ],
    },
  },
  {
    id: "microwave-tower",
    name: "Microwave Communication Tower",
    category: "LAND",
    x: 66.09,
    y: 37.19,
    icon: iconTower,
    description:
      "Point-to-point microwave relay tower enabling high-capacity wireless backhaul links between distant network nodes using line-of-sight transmission.",
    connections: [
      "National Core Network",
      "VHF / HF / ADS-B",
      "Telecom Exchange",
    ],
    details: {
      purpose: "Provides rapid, high-capacity wireless backhaul across difficult terrain where laying optical fiber is impractical.",
      functionality: "Uses directional parabolic dishes on elevated towers to transmit line-of-sight microwave beams between relay hops.",
      applications: ["Mountain & River Crossings", "5G Cell-Site Backhaul", "Rapid Disaster Restoration", "Utility Telemetry"],
      specs: [
        { label: "Frequency", value: "6–42 GHz & E-Band (80 GHz)" },
        { label: "Throughput", value: "Up to 10–20 Gbps" },
        { label: "Hop Distance", value: "5–50 km Line-of-Sight" },
        { label: "Modulation", value: "Adaptive up to 4096-QAM" },
      ],
    },
  },
  {
    id: "fiber-backbone",
    name: "Fiber Optic Backbone",
    category: "LAND",
    type: "route",
    x: 38.88,
    y: 65.89,
    icon: iconFiber,
    routeWidth: 14,
    routeHeight: 6,
    description:
      "High-capacity fiber optic network forming the backbone infrastructure carrying terabits of voice, data, and video traffic across the nation.",
    connections: [
      "National Core Network",
      "Telecom Exchange",
      "Rural Exchange",
      "Submarine Cables",
    ],
    details: {
      purpose: "Forms the ultra-high-capacity terrestrial highway carrying national internet, cloud, and mobile backhaul traffic.",
      functionality: "Transmits multiplexed laser wavelengths (DWDM) through underground armored single-mode optical fibers with inline optical amplifiers.",
      applications: ["Inter-City Terabit Transport", "Data Centre Interconnect", "5G Backhaul Aggregation", "Submarine Landing Backhaul"],
      specs: [
        { label: "Technology", value: "Coherent DWDM Optical" },
        { label: "Capacity", value: "400G–800G per Wavelength" },
        { label: "Fiber Type", value: "G.652D / G.654E Single-Mode" },
        { label: "Resilience", value: "Multi-Path Mesh Routing" },
      ],
    },
  },
  {
    id: "naval-coast-guard",
    name: "Naval & Coast Guard",
    category: "SEA",
    x: 72.67,
    y: 84.48,
    icon: iconShip,
    description:
      "Maritime communication platform supporting naval operations, coastal surveillance, and maritime safety through satellite and HF radio links.",
    connections: [
      "NAVIC / GPS Satellite",
      "National Core Network",
      "Submarine",
    ],
    details: {
      purpose: "Secures maritime domain awareness, coastal patrol coordination, and vessel traffic management across territorial waters.",
      functionality: "Integrates stabilized maritime VSAT domes, HF/VHF marine radios, and AIS transponders with shore-based command centres.",
      applications: ["Coastal Surveillance", "Maritime Search & Rescue", "Fleet Command Links", "AIS Vessel Tracking"],
      specs: [
        { label: "Satcom", value: "Stabilized Ku / Ka VSAT" },
        { label: "Marine Radio", value: "HF / VHF DSC" },
        { label: "Tracking", value: "AIS + NAVIC" },
        { label: "Encryption", value: "Military-Grade Secure" },
      ],
    },
  },
  {
    id: "submarine",
    name: "Submarine",
    category: "SEA",
    x: 13.16,
    y: 88.20,
    icon: iconSubmarine,
    description:
      "Undersea vessel equipped with specialized communication systems including VLF/ELF receivers and satellite burst transmitters for secure naval communications.",
    connections: [
      "Naval & Coast Guard",
      "Submarine Cables",
      "NAVIC / GPS Satellite",
    ],
    details: {
      purpose: "Maintains covert, survivable command and control communications for undersea naval assets.",
      functionality: "Receives seawater-penetrating VLF/ELF transmissions while submerged and uses retractable mast satellite burst links at periscope depth.",
      applications: ["Submerged Command Reception", "Encrypted Burst Telemetry", "Acoustic Underwater Comms", "Strategic Deterrence"],
      specs: [
        { label: "Submerged RX", value: "VLF (3–30 kHz) / ELF" },
        { label: "Mast Links", value: "SHF / EHF Burst Satcom" },
        { label: "Navigation", value: "Inertial + GNSS Fix" },
        { label: "Security", value: "Low-Probability Intercept" },
      ],
    },
  },
  {
    id: "submarine-cables",
    name: "Submarine Cables",
    category: "SEA",
    type: "route",
    x: 56.82,
    y: 90.33,
    icon: iconCables,
    routeWidth: 20,
    routeHeight: 8,
    description:
      "Undersea fiber optic cable systems connecting continents and islands, carrying over 95% of international data traffic through the ocean floor.",
    connections: [
      "Fiber Optic Backbone",
      "National Core Network",
      "Naval & Coast Guard",
    ],
    details: {
      purpose: "Carries over 95% of international internet, cloud, and financial data across ocean basins to global landing stations.",
      functionality: "Uses armored multi-pair optical cables laid on the seabed with submerged erbium-doped repeaters spaced every 60–80 km.",
      applications: ["Global Internet Peering", "Transoceanic Cloud Sync", "Low-Latency Financial Routes", "International Voice/Data"],
      specs: [
        { label: "Capacity", value: "100–350+ Tbps per Cable" },
        { label: "Repeaters", value: "EDFA Optical (60–80 km)" },
        { label: "Depth", value: "Up to 8,000 m Seabed" },
        { label: "Lifespan", value: "25+ Years Design Life" },
      ],
    },
  },
];
