import initialProjectsJson from './projects.json';

export type ProjectRole = 'owner' | 'contributor' | 'maintainer' | 'team';

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  tags: string[];
  url: string;
  demoUrl?: string;
  stars: number;
  forks?: number;
  role: ProjectRole;
  branches_count?: number;
  contributionDetails?: string;
  showHighlight?: boolean;
  featured: boolean;
  visible: boolean;
  source: 'github' | 'manual';
  repoFullName?: string;
  gradient?: string;
  updatedAt?: string;
}

export const DEFAULT_PROJECT_GRADIENTS = [
  'from-blue-500 to-cyan-500',
  'from-purple-500 to-pink-500',
  'from-orange-500 to-red-500',
  'from-emerald-500 to-teal-500',
  'from-indigo-500 to-violet-500',
  'from-amber-500 to-yellow-500',
];

const STORAGE_KEY = '_custom_projects_data_v2';

export const getProjects = (): ProjectItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch { }

  return (initialProjectsJson as unknown as ProjectItem[]) || [];
};

export const saveProjectsToStorage = (projects: ProjectItem[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch { }
};

export const addProjectCard = (project: Partial<ProjectItem>): ProjectItem[] => {
  const current = getProjects();
  const id = project.id || `proj_${Date.now()}`;
  const newProj: ProjectItem = {
    id,
    title: project.title || 'Untitled Project',
    description: project.description || '',
    tags: project.tags?.length ? project.tags : ['Code'],
    url: project.url || '',
    demoUrl: project.demoUrl || '',
    stars: project.stars || 0,
    forks: project.forks || 0,
    role: project.role || 'owner',
    branches_count: project.branches_count !== undefined ? project.branches_count : 1,
    contributionDetails: project.contributionDetails || '',
    showHighlight: project.showHighlight !== undefined ? project.showHighlight : (project.role === 'contributor'),
    featured: Boolean(project.featured),
    visible: project.visible !== false,
    source: project.source || 'manual',
    repoFullName: project.repoFullName || '',
    gradient: project.gradient || DEFAULT_PROJECT_GRADIENTS[current.length % DEFAULT_PROJECT_GRADIENTS.length],
    updatedAt: new Date().toISOString()
  };

  const updated = [newProj, ...current.filter((p) => p.id !== id)];
  saveProjectsToStorage(updated);
  return updated;
};

export const updateProjectCard = (id: string, project: Partial<ProjectItem>): ProjectItem[] => {
  const current = getProjects();
  const updated = current.map((p) => {
    if (p.id === id) {
      return {
        ...p,
        ...project,
        id,
        updatedAt: new Date().toISOString()
      };
    }
    return p;
  });

  saveProjectsToStorage(updated);
  return updated;
};

export const deleteProjectCard = (id: string): ProjectItem[] => {
  const current = getProjects();
  const updated = current.filter((p) => p.id !== id);
  saveProjectsToStorage(updated);
  return updated;
};

export const resetProjects = (): ProjectItem[] => {
  const initial = (initialProjectsJson as unknown as ProjectItem[]) || [];
  saveProjectsToStorage(initial);
  return initial;
};

export const fetchRepoLookup = async (url: string): Promise<Partial<ProjectItem>> => {
  const res = await fetch(`/api/github/repo-lookup?url=${encodeURIComponent(url)}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Repository lookup failed (${res.status})`);
  }
  return await res.json();
};

export const syncProjectsFromGithub = async (): Promise<{
  success: boolean;
  message: string;
  total: number;
  ownedCount: number;
  contributedCount: number;
  projects: ProjectItem[];
}> => {
  const res = await fetch('/api/projects/sync', { method: 'POST' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Sync failed (${res.status})`);
  }
  const data = await res.json();
  if (Array.isArray(data.projects) && data.projects.length > 0) {
    saveProjectsToStorage(data.projects);
  }
  return data;
};
