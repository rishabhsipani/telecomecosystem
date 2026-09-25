import iconSatellite from "../assets/icons/satellite.jpg";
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
  },
  {
    id: "navic-gps",
    name: "NAVIC / GPS Satellite",
    category: "SPACE",
    x: 52.09,
    y: 5.31,
    icon: iconSatellite,
    description:
      "Regional navigation satellite system providing accurate real-time positioning and timing services for both civilian and strategic military applications.",
    connections: [
      "National Core Network",
      "Aircraft",
      "Naval & Coast Guard",
    ],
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
  },
];
