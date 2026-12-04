import { airlines, aviationSector } from "@/data/aviation";
import { cyberSector, securityCompanies } from "@/data/cyber";

export const sectors = [
  { id: aviationSector.id, name: aviationSector.name, title: "European Airlines", count: `${airlines.length} European airline groups`, companies: airlines },
  { id: cyberSector.id, name: cyberSector.name, title: "Cyber Security", count: `${securityCompanies.length} listed security companies`, companies: securityCompanies },
];

export const sectorById = (id: string | null) => sectors.find((sector) => sector.id === id);
