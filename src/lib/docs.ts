import employeeGuide from "../../docs/manual/employee-guide.md";
import creatorGuide from "../../docs/manual/content-creator-guide.md";
import managerGuide from "../../docs/manual/manager-guide.md";
import adminGuide from "../../docs/manual/admin-guide.md";

export interface GuideInfo {
  id: string;
  title: string;
  description: string;
  roles: string[];
  content: string;
  icon: string;
}

export const GUIDES: GuideInfo[] = [
  {
    id: "employee",
    title: "Employee Guide",
    description: "Browse, engage with, and share knowledge articles",
    roles: ["employee", "contentCreator", "manager", "admin"],
    content: employeeGuide,
    icon: "BookOpen",
  },
  {
    id: "content-creator",
    title: "Content Creator Guide",
    description: "Create, publish, and manage articles",
    roles: ["contentCreator", "admin"],
    content: creatorGuide,
    icon: "PenTool",
  },
  {
    id: "manager",
    title: "Manager Guide",
    description: "Team analytics and management features",
    roles: ["manager", "admin"],
    content: managerGuide,
    icon: "BarChart3",
  },
  {
    id: "admin",
    title: "Admin Guide",
    description: "Platform administration and configuration",
    roles: ["admin"],
    content: adminGuide,
    icon: "Settings",
  },
];
