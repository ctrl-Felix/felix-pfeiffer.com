import { DnsIcon, FlightIcon, IpIcon, SubdomainIcon, WhoisIcon } from "@/components/Icons";
import { toolInfos, type ToolInfo } from "@/data/tools";
import DnsTool from "./DnsTool";
import FlightsTool from "./FlightsTool";
import IpTool from "./IpTool";
import SubdomainTool from "./SubdomainTool";
import type { ToolProps } from "./toolNavigation";
import WhoisTool from "./WhoisTool";

type Tool = ToolInfo & {
  Icon: () => React.JSX.Element;
  Component: React.ComponentType<ToolProps>;
};

const parts: Record<string, Pick<Tool, "Icon" | "Component">> = {
  whois: { Icon: WhoisIcon, Component: WhoisTool },
  dns: { Icon: DnsIcon, Component: DnsTool },
  subdomains: { Icon: SubdomainIcon, Component: SubdomainTool },
  ip: { Icon: IpIcon, Component: IpTool },
  flights: { Icon: FlightIcon, Component: FlightsTool },
};

export const tools: Tool[] = toolInfos.map((info) => ({ ...info, ...parts[info.id] }));

export function matchTools(query: string) {
  const needle = query.trim().toLowerCase();
  return tools.filter((tool) => [tool.name, tool.description, ...tool.keywords].join(" ").toLowerCase().includes(needle));
}
