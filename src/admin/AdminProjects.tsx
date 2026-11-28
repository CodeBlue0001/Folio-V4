import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FolderGit2,
  GitBranch,
  RefreshCw,
  Plus,
  Eye,
  EyeOff,
  Star,
  ExternalLink,
  Edit3,
  Trash2,
  Search,
  Check,
  X,
  AlertCircle,
  Save,
  Sparkles
} from 'lucide-react';
import {
  type ProjectItem,
  getProjects,
  saveProjectsToStorage,
  DEFAULT_PROJECT_GRADIENTS
} from '../data/projectsData';

export const AdminProjects: React.FC = () => {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Filters & Search
  const [search, setSearch] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'owner' | 'contributor'>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'visible' | 'hidden'>('all');
  const [featuredFilter, setFeaturedFilter] = useState<boolean>(false);
  const [highlightFilter, setHighlightFilter] = useState<'all' | 'with-highlight' | 'without-highlight'>('all');

  // Modal State
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);

  // Modal Form State
  const [formTitle, setFormTitle] = useState('');
  const [formRepoFullName, setFormRepoFullName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formDemoUrl, setFormDemoUrl] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formRole, setFormRole] = useState<'owner' | 'contributor'>('owner');
  const [formBranchesCount, setFormBranchesCount] = useState<number>(1);
  const [formContributionDetails, setFormContributionDetails] = useState('');
  const [formShowHighlight, setFormShowHighlight] = useState(false);
  const [formVisible, setFormVisible] = useState(true);
  const [formFeatured, setFormFeatured] = useState(false);
  const [formGradient, setFormGradient] = useState(DEFAULT_PROJECT_GRADIENTS[0]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch all projects (including hidden ones) on mount
  const fetchAllProjects = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/projects?all=true');
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : (Array.isArray(data.repos) ? data.repos : (Array.isArray(data.all) ? data.all : []));
        if (list.length > 0) {
          const mapped: ProjectItem[] = list.map((p: any, idx: number) => ({
            id: String(p.id || `proj_${idx}`),
            title: p.title || p.name,
            description: p.description || '',
            tags: Array.isArray(p.tags) && p.tags.length ? p.tags : (p.topics?.length ? p.topics : [p.language || 'Code']),
            url: p.url || p.html_url || '',
            demoUrl: p.demoUrl || p.homepage || '',
            stars: p.stars !== undefined ? p.stars : (p.stargazers_count || 0),
            forks: p.forks !== undefined ? p.forks : (p.forks_count || 0),
            branches_count: p.branches_count !== undefined ? p.branches_count : 1,
            role: p.role || 'owner',
            contributionDetails: p.contributionDetails || '',
            showHighlight: p.showHighlight !== undefined ? p.showHighlight : (p.role === 'contributor'),
            featured: Boolean(p.featured),
            visible: p.visible !== false,
            source: p.source || 'github',
            repoFullName: p.repoFullName || p.full_name || p.title || p.name,
            gradient: p.gradient || DEFAULT_PROJECT_GRADIENTS[idx % DEFAULT_PROJECT_GRADIENTS.length],
            updatedAt: p.updatedAt || p.updated_at || new Date().toISOString()
          }));
          setProjects(mapped);
          saveProjectsToStorage(mapped);
          return;
        }
      }
    } catch { }

    // Fallback to local storage / projects.json
    const initial = getProjects();
    setProjects(initial);
    setLoading(false);
  };

  useEffect(() => {
    fetchAllProjects().finally(() => setLoading(false));
  }, []);

  // Save changes to backend server and local storage
  const handleSaveToServer = async (itemsToSave: ProjectItem[] = projects) => {
    setIsSaving(true);
    try {
      saveProjectsToStorage(itemsToSave);
      const res = await fetch('/api/projects/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projects: itemsToSave })
      });
      if (res.ok) {
        showToast('Projects saved and published successfully!', 'success');
      } else {
        showToast('Changes saved locally (server sync status ' + res.status + ')', 'info');
      }
    } catch (err: any) {
      showToast('Saved locally: ' + err.message, 'info');
    } finally {
      setIsSaving(false);
    }
  };

  // Rescan GitHub option
  const handleRescanGithub = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/projects/sync?refresh=true&all=true', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data.all) ? data.all : (Array.isArray(data.repos) ? data.repos : (Array.isArray(data.projects) ? data.projects : []));
        if (list.length > 0) {
          const mapped: ProjectItem[] = list.map((p: any, idx: number) => ({
            id: String(p.id || `proj_${idx}`),
            title: p.title || p.name,
            description: p.description || '',
            tags: Array.isArray(p.tags) && p.tags.length ? p.tags : (p.topics?.length ? p.topics : [p.language || 'Code']),
            url: p.url || p.html_url || '',
            demoUrl: p.demoUrl || p.homepage || '',
            stars: p.stars !== undefined ? p.stars : (p.stargazers_count || 0),
            forks: p.forks !== undefined ? p.forks : (p.forks_count || 0),
            branches_count: p.branches_count !== undefined ? p.branches_count : 1,
            role: p.role || 'owner',
            contributionDetails: p.contributionDetails || '',
            showHighlight: p.showHighlight !== undefined ? p.showHighlight : (p.role === 'contributor'),
            featured: Boolean(p.featured),
            visible: p.visible !== false,
            source: p.source || 'github',
            repoFullName: p.repoFullName || p.full_name || p.title || p.name,
            gradient: p.gradient || DEFAULT_PROJECT_GRADIENTS[idx % DEFAULT_PROJECT_GRADIENTS.length],
            updatedAt: p.updatedAt || p.updated_at || new Date().toISOString()
          }));
          setProjects(mapped);
          saveProjectsToStorage(mapped);
          showToast(`Rescan complete! Updated ${mapped.length} repositories and branch counts`, 'success');
          return;
        }
      }
      showToast('GitHub rescanned. Repository data is up-to-date.', 'info');
    } catch (err: any) {
      showToast('Rescan failed: ' + err.message, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  // Toggle Project Visibility (Show / Hide)
  const toggleVisibility = async (id: string) => {
    const updated = projects.map(p => {
      if (p.id === id) {
        return { ...p, visible: !p.visible };
      }
      return p;
    });
    setProjects(updated);
    saveProjectsToStorage(updated);

    const target = updated.find(p => p.id === id);
    if (target) {
      fetch(`/api/projects/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visible: target.visible })
      }).catch(() => { });
      showToast(`Project "${target.title}" is now ${target.visible ? 'VISIBLE' : 'HIDDEN'}`, 'info');
    }
  };

  // Toggle Featured Project
  const toggleFeatured = async (id: string) => {
    const updated = projects.map(p => {
      if (p.id === id) {
        return { ...p, featured: !p.featured };
      }
      return p;
    });
    setProjects(updated);
    saveProjectsToStorage(updated);

    const target = updated.find(p => p.id === id);
    if (target) {
      fetch(`/api/projects/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ featured: target.featured })
      }).catch(() => { });
      showToast(`Project "${target.title}" featured status: ${target.featured ? 'ON' : 'OFF'}`, 'info');
    }
  };

  // Toggle Role (Owner vs Contributor)
  const toggleRole = async (id: string) => {
    const updated = projects.map(p => {
      if (p.id === id) {
        const nextRole: 'owner' | 'contributor' = p.role === 'contributor' ? 'owner' : 'contributor';
        return {
          ...p,
          role: nextRole,
          showHighlight: nextRole === 'contributor' ? true : false
        };
      }
      return p;
    });
    setProjects(updated);
    saveProjectsToStorage(updated);

    const target = updated.find(p => p.id === id);
    if (target) {
      fetch(`/api/projects/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: target.role, showHighlight: target.showHighlight })
      }).catch(() => { });
      showToast(`Role updated to ${target.role === 'contributor' ? '🤝 Contributed' : '📁 Personal / Owned'}`, 'info');
    }
  };

  // ─── Control for Yellow Writing / Highlight on ONE Project ───────────────────
  const toggleSingleHighlight = async (id: string) => {
    const updated = projects.map(p => {
      if (p.id === id) {
        const next = !p.showHighlight;
        return { ...p, showHighlight: next };
      }
      return p;
    });
    setProjects(updated);
    handleSaveToServer(updated);

    const target = updated.find(p => p.id === id);
    if (target) {
      showToast(`Yellow writing for "${target.title}": ${target.showHighlight ? 'ENABLED' : 'DISABLED'}`, 'info');
    }
  };

  const clearSingleHighlight = async (id: string) => {
    const updated = projects.map(p => {
      if (p.id === id) {
        return { ...p, contributionDetails: '', showHighlight: false };
      }
      return p;
    });
    setProjects(updated);
    handleSaveToServer(updated);
    showToast('Removed yellow writing note from project', 'success');
  };

  // ─── Control for Yellow Writing on ALL My Projects (Owned Repos) ──────────────
  const handleBulkOwnedHighlight = async (action: 'hide' | 'clear' | 'show') => {
    const updated = projects.map(p => {
      if (p.role !== 'contributor') {
        if (action === 'clear') {
          return { ...p, contributionDetails: '', showHighlight: false };
        }
        if (action === 'hide') {
          return { ...p, showHighlight: false };
        }
        if (action === 'show') {
          return { ...p, showHighlight: true };
        }
      }
      return p;
    });
    setProjects(updated);
    handleSaveToServer(updated);
    if (action === 'clear') {
      showToast('Cleared all yellow writing notes from My Projects', 'success');
    } else if (action === 'hide') {
      showToast('Disabled yellow writing display on all My Projects', 'success');
    } else {
      showToast('Enabled yellow writing display on My Projects', 'info');
    }
  };

  // ─── Control for Yellow Writing on Contributed Projects ──────────────────────
  const handleBulkContribHighlight = async (show: boolean) => {
    const updated = projects.map(p => {
      if (p.role === 'contributor') {
        return { ...p, showHighlight: show };
      }
      return p;
    });
    setProjects(updated);
    handleSaveToServer(updated);
    showToast(`Yellow writing on Contributed Projects: ${show ? 'ENABLED' : 'DISABLED'}`, 'info');
  };

  // Delete Project
  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;
    const updated = projects.filter(p => p.id !== id);
    setProjects(updated);
    saveProjectsToStorage(updated);

    try {
      await fetch(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch { }

    showToast(`Deleted "${title}"`, 'success');
  };

  // Open Edit Modal
  const openEditModal = (proj: ProjectItem) => {
    setEditingProject(proj);
    setFormTitle(proj.title);
    setFormRepoFullName(proj.repoFullName || proj.title);
    setFormDescription(proj.description || '');
    setFormUrl(proj.url || '');
    setFormDemoUrl(proj.demoUrl || '');
    setFormTags(proj.tags.join(', '));
    setFormRole(proj.role === 'contributor' ? 'contributor' : 'owner');
    setFormBranchesCount(proj.branches_count || 1);
    setFormContributionDetails(proj.contributionDetails || '');
    setFormShowHighlight(proj.showHighlight !== undefined ? proj.showHighlight : (proj.role === 'contributor'));
    setFormVisible(proj.visible !== false);
    setFormFeatured(Boolean(proj.featured));
    setFormGradient(proj.gradient || DEFAULT_PROJECT_GRADIENTS[0]);
    setModalOpen(true);
  };

  // Open Add Modal
  const openAddModal = () => {
    setEditingProject(null);
    setFormTitle('');
    setFormRepoFullName('');
    setFormDescription('');
    setFormUrl('');
    setFormDemoUrl('');
    setFormTags('Python, React');
    setFormRole('contributor');
    setFormBranchesCount(1);
    setFormContributionDetails('');
    setFormShowHighlight(true);
    setFormVisible(true);
    setFormFeatured(false);
    setFormGradient(DEFAULT_PROJECT_GRADIENTS[projects.length % DEFAULT_PROJECT_GRADIENTS.length]);
    setModalOpen(true);
  };

  // Save Modal Form
  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      showToast('Title is required', 'error');
      return;
    }

    const parsedTags = formTags
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);

    if (editingProject) {
      // Edit existing
      const updated = projects.map(p => {
        if (p.id === editingProject.id) {
          return {
            ...p,
            title: formTitle.trim(),
            repoFullName: formRepoFullName.trim() || formTitle.trim(),
            description: formDescription.trim(),
            url: formUrl.trim(),
            demoUrl: formDemoUrl.trim(),
            tags: parsedTags.length ? parsedTags : ['Code'],
            role: formRole,
            branches_count: Math.max(1, Number(formBranchesCount) || 1),
            contributionDetails: formContributionDetails.trim(),
            showHighlight: formShowHighlight,
            visible: formVisible,
            featured: formFeatured,
            gradient: formGradient,
            updatedAt: new Date().toISOString()
          };
        }
        return p;
      });
      setProjects(updated);
      handleSaveToServer(updated);
      showToast(`Updated "${formTitle}"`, 'success');
    } else {
      // Add new project / contribution
      const newId = `contrib_${Date.now()}`;
      const newProj: ProjectItem = {
        id: newId,
        title: formTitle.trim(),
        repoFullName: formRepoFullName.trim() || formTitle.trim(),
        description: formDescription.trim(),
        url: formUrl.trim(),
        demoUrl: formDemoUrl.trim(),
        tags: parsedTags.length ? parsedTags : ['Code'],
        role: formRole,
        branches_count: Math.max(1, Number(formBranchesCount) || 1),
        contributionDetails: formContributionDetails.trim(),
        showHighlight: formShowHighlight,
        visible: formVisible,
        featured: formFeatured,
        source: 'manual',
        gradient: formGradient,
        stars: 0,
        forks: 0,
        updatedAt: new Date().toISOString()
      };
      const updated = [newProj, ...projects];
      setProjects(updated);
      handleSaveToServer(updated);
      showToast(`Added project "${formTitle}"`, 'success');
    }

    setModalOpen(false);
  };

  // Filtered project list
  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      if (roleFilter !== 'all' && p.role !== roleFilter) return false;
      if (visibilityFilter === 'visible' && p.visible === false) return false;
      if (visibilityFilter === 'hidden' && p.visible !== false) return false;
      if (featuredFilter && !p.featured) return false;
      if (highlightFilter === 'with-highlight' && (!p.contributionDetails || !p.showHighlight)) return false;
      if (highlightFilter === 'without-highlight' && p.contributionDetails && p.showHighlight) return false;
      const q = search.toLowerCase().trim();
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.repoFullName && p.repoFullName.toLowerCase().includes(q)) ||
        p.description.toLowerCase().includes(q) ||
        p.tags.some(t => t.toLowerCase().includes(q)) ||
        (p.contributionDetails && p.contributionDetails.toLowerCase().includes(q))
      );
    });
  }, [projects, roleFilter, visibilityFilter, featuredFilter, highlightFilter, search]);

  // Statistics
  const stats = useMemo(() => {
    const total = projects.length;
    const owned = projects.filter(p => p.role !== 'contributor').length;
    const contributed = projects.filter(p => p.role === 'contributor').length;
    const visible = projects.filter(p => p.visible !== false).length;
    const hidden = projects.filter(p => p.visible === false).length;
    const featured = projects.filter(p => Boolean(p.featured)).length;
    const withHighlight = projects.filter(p => Boolean(p.contributionDetails && p.showHighlight)).length;
    return { total, owned, contributed, visible, hidden, featured, withHighlight };
  }, [projects]);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-20 right-6 z-50">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`px-4 py-3 rounded-xl shadow-2xl text-xs font-semibold flex items-center gap-2 border ${
              toast.type === 'success'
                ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-300'
                : toast.type === 'error'
                ? 'bg-red-950/95 border-red-500/40 text-red-300'
                : 'bg-cyan-950/95 border-cyan-500/40 text-cyan-300'
            }`}
          >
            {toast.type === 'success' ? <Check className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4" />}
            <span>{toast.message}</span>
          </motion.div>
        </div>
      )}

      {/* Top Banner & Main Actions */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900/90 via-slate-900/60 to-slate-900/90 border border-slate-800 shadow-xl backdrop-blur-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <FolderGit2 className="w-5 h-5 text-blue-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Projects & Contributions Manager</h2>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
              Live Control
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Control which projects are visible or hidden, configure yellow writing / highlight notes, adjust branch counts, and rescan directly from GitHub.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handleRescanGithub}
            disabled={isSyncing}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 transition-all cursor-pointer disabled:opacity-50 shadow-sm"
            title="Scan GitHub for new repositories, branches, and contributions"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-sky-400' : ''}`} />
            <span>{isSyncing ? 'Scanning GitHub...' : 'Rescan GitHub'}</span>
          </button>

          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Contribution</span>
          </button>

          <button
            onClick={() => handleSaveToServer(projects)}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 transition-all cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5 text-emerald-400" />
            <span>{isSaving ? 'Saving...' : 'Save All'}</span>
          </button>
        </div>
      </div>

      {/* ─── Yellow Writing (Highlight Box) Control Toolbar ────────────────────── */}
      <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-amber-300">Yellow Writing / Highlight Box Controls</div>
            <p className="text-[11px] text-amber-400/80">
              Manage the yellow highlight notes across My Projects (owned repos) and Contributed Projects
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => handleBulkOwnedHighlight('clear')}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-500/30 transition-all cursor-pointer"
            title="Clear all highlight text from personal repositories"
          >
            🚫 Remove Yellow Writing from My Repos
          </button>

          <button
            onClick={() => handleBulkContribHighlight(true)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 transition-all cursor-pointer"
            title="Enable yellow highlight notes on all contributed repositories"
          >
            🤝 Enable Notes on Contributed Repos
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="text-[10px] uppercase font-mono text-slate-400">Total Repos</div>
          <div className="text-xl font-bold text-white mt-1">{stats.total}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="text-[10px] uppercase font-mono text-slate-400">My Repos</div>
          <div className="text-xl font-bold text-slate-200 mt-1">{stats.owned}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="text-[10px] uppercase font-mono text-amber-400">🤝 Contributed</div>
          <div className="text-xl font-bold text-amber-300 mt-1">{stats.contributed}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="text-[10px] uppercase font-mono text-emerald-400">👁️ Visible</div>
          <div className="text-xl font-bold text-emerald-400 mt-1">{stats.visible}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="text-[10px] uppercase font-mono text-rose-400">🚫 Hidden</div>
          <div className="text-xl font-bold text-rose-400 mt-1">{stats.hidden}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="text-[10px] uppercase font-mono text-amber-400">🟡 Yellow Box Active</div>
          <div className="text-xl font-bold text-amber-300 mt-1">{stats.withHighlight}</div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search projects, tags, branches, notes..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl text-xs bg-slate-950 border border-slate-800 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
          {/* Role Filter */}
          <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 text-xs">
            <button
              onClick={() => setRoleFilter('all')}
              className={`px-3 py-1 rounded-lg transition-all ${roleFilter === 'all' ? 'bg-slate-800 text-white font-semibold' : 'text-slate-400'}`}
            >
              All Roles
            </button>
            <button
              onClick={() => setRoleFilter('owner')}
              className={`px-3 py-1 rounded-lg transition-all ${roleFilter === 'owner' ? 'bg-slate-800 text-blue-300 font-semibold' : 'text-slate-400'}`}
            >
              My Repos
            </button>
            <button
              onClick={() => setRoleFilter('contributor')}
              className={`px-3 py-1 rounded-lg transition-all ${roleFilter === 'contributor' ? 'bg-amber-500/20 text-amber-300 font-semibold' : 'text-slate-400'}`}
            >
              🤝 Contributed
            </button>
          </div>

          {/* Visibility Filter */}
          <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 text-xs">
            <button
              onClick={() => setVisibilityFilter('all')}
              className={`px-2.5 py-1 rounded-lg transition-all ${visibilityFilter === 'all' ? 'bg-slate-800 text-white font-semibold' : 'text-slate-400'}`}
            >
              All
            </button>
            <button
              onClick={() => setVisibilityFilter('visible')}
              className={`px-2.5 py-1 rounded-lg transition-all ${visibilityFilter === 'visible' ? 'bg-emerald-500/20 text-emerald-300 font-semibold' : 'text-slate-400'}`}
            >
              👁️ Visible
            </button>
            <button
              onClick={() => setVisibilityFilter('hidden')}
              className={`px-2.5 py-1 rounded-lg transition-all ${visibilityFilter === 'hidden' ? 'bg-rose-500/20 text-rose-300 font-semibold' : 'text-slate-400'}`}
            >
              🚫 Hidden
            </button>
          </div>

          {/* Yellow Box Filter */}
          <div className="flex items-center bg-slate-950 rounded-xl p-0.5 border border-slate-800 text-xs">
            <button
              onClick={() => setHighlightFilter(highlightFilter === 'with-highlight' ? 'all' : 'with-highlight')}
              className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${
                highlightFilter === 'with-highlight'
                  ? 'bg-amber-500/20 text-amber-300 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>🟡 Note Active</span>
            </button>
          </div>

          {/* Featured Toggle Filter */}
          <button
            onClick={() => setFeaturedFilter(!featuredFilter)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all flex items-center gap-1.5 ${
              featuredFilter
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${featuredFilter ? 'fill-amber-400 text-amber-400' : ''}`} />
            <span>Featured</span>
          </button>
        </div>
      </div>

      {/* Projects List / Table */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 font-mono text-xs flex items-center justify-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-blue-400" />
          <span>Loading project records...</span>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="py-16 text-center rounded-2xl bg-slate-900/40 border border-slate-800">
          <FolderGit2 className="w-10 h-10 text-slate-600 mx-auto mb-2" />
          <div className="text-sm font-semibold text-slate-300">No matching projects found</div>
          <p className="text-xs text-slate-500 mt-1">Try resetting your search query or filters.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProjects.map((project) => {
            const isVisible = project.visible !== false;
            const isFeatured = Boolean(project.featured);
            const isContrib = project.role === 'contributor';
            const isHighlightActive = Boolean(project.contributionDetails && project.showHighlight);

            return (
              <motion.div
                key={project.id}
                layout
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className={`p-4 rounded-xl border transition-all ${
                  isVisible
                    ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                    : 'bg-slate-950/60 border-slate-900 opacity-60 hover:opacity-90'
                }`}
              >
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
                  {/* Left Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-bold text-sm text-white hover:text-blue-400 transition-colors">
                        {project.title}
                      </span>

                      {/* Role Pill */}
                      {isContrib ? (
                        <button
                          onClick={() => toggleRole(project.id)}
                          title="Click to toggle role between Contributed and Owned"
                          className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition-all cursor-pointer"
                        >
                          <span>🤝 Contributed</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => toggleRole(project.id)}
                          title="Click to toggle role between Contributed and Owned"
                          className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-all cursor-pointer"
                        >
                          <span>📁 Personal Repo</span>
                        </button>
                      )}

                      {/* Branch Count Tag */}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono rounded-md bg-sky-950/40 text-sky-400 border border-sky-800/40">
                        <GitBranch className="w-2.5 h-2.5 text-sky-400" />
                        <span>{project.branches_count || 1} {(project.branches_count || 1) === 1 ? 'branch' : 'branches'}</span>
                      </span>

                      {/* Stars */}
                      {project.stars > 0 && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-amber-950/30 text-amber-300 border border-amber-800/30">
                          ★ {project.stars}
                        </span>
                      )}

                      {/* Visibility Status Badge */}
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                          isVisible
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        }`}
                      >
                        {isVisible ? 'Visible' : 'Hidden'}
                      </span>

                      {/* Yellow Writing Active Pill */}
                      <button
                        onClick={() => toggleSingleHighlight(project.id)}
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full border transition-all cursor-pointer ${
                          isHighlightActive
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                            : 'bg-slate-950 text-slate-500 border-slate-800 hover:text-slate-300'
                        }`}
                        title="Click to toggle the yellow writing box for this project"
                      >
                        {isHighlightActive ? '🟡 Yellow Writing ON' : '⚪ Yellow Writing OFF'}
                      </button>
                    </div>

                    {/* Contribution Details / Yellow Writing Box */}
                    {isHighlightActive && project.contributionDetails && (
                      <div className="p-2 px-3 rounded-lg text-[11px] font-mono text-amber-300/90 bg-amber-950/30 border border-amber-500/30 my-1 max-w-2xl flex items-center justify-between gap-2">
                        <span className="line-clamp-2">{project.contributionDetails}</span>
                        <button
                          onClick={() => clearSingleHighlight(project.id)}
                          className="text-[10px] text-amber-400/60 hover:text-red-400 shrink-0 font-sans transition-colors cursor-pointer"
                          title="Remove note"
                        >
                          Clear
                        </button>
                      </div>
                    )}

                    {/* Description */}
                    <p className="text-xs text-slate-400 line-clamp-1 max-w-3xl mb-1.5">
                      {project.description || 'No description provided.'}
                    </p>

                    {/* Tags */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {project.tags.map((t) => (
                        <span key={t} className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400">
                          {t}
                        </span>
                      ))}
                      {project.repoFullName && project.repoFullName !== project.title && (
                        <span className="text-[10px] font-mono text-slate-500">
                          ({project.repoFullName})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right Action Controls */}
                  <div className="flex items-center gap-2 shrink-0 w-full lg:w-auto justify-end pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-800/80">
                    {/* Yellow Writing Toggle */}
                    <button
                      onClick={() => toggleSingleHighlight(project.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        isHighlightActive
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                      title={isHighlightActive ? 'Click to hide yellow writing on this project' : 'Click to show yellow writing on this project'}
                    >
                      <Sparkles className={`w-3.5 h-3.5 ${isHighlightActive ? 'text-amber-400' : 'text-slate-500'}`} />
                      <span className="hidden sm:inline">Note</span>
                    </button>

                    {/* Visibility Toggle Button */}
                    <button
                      onClick={() => toggleVisibility(project.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        isVisible
                          ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30'
                          : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-500/30'
                      }`}
                      title={isVisible ? 'Click to HIDE from public portfolio' : 'Click to SHOW on public portfolio'}
                    >
                      {isVisible ? <Eye className="w-3.5 h-3.5 text-emerald-400" /> : <EyeOff className="w-3.5 h-3.5 text-rose-400" />}
                      <span>{isVisible ? 'Visible' : 'Hidden'}</span>
                    </button>

                    {/* Featured Toggle Button */}
                    <button
                      onClick={() => toggleFeatured(project.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        isFeatured
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                      title={isFeatured ? 'Featured on home page' : 'Not featured on home page'}
                    >
                      <Star className={`w-3.5 h-3.5 ${isFeatured ? 'fill-amber-400 text-amber-400' : ''}`} />
                    </button>

                    {/* External Link */}
                    {project.url && (
                      <a
                        href={project.url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800 transition-colors"
                        title="Open on GitHub"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}

                    {/* Edit Button */}
                    <button
                      onClick={() => openEditModal(project)}
                      className="p-2 rounded-xl text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 border border-blue-500/20 transition-colors cursor-pointer"
                      title="Edit project details"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {/* Delete Button */}
                    <button
                      onClick={() => handleDelete(project.id, project.title)}
                      className="p-2 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-500/10 border border-red-500/20 transition-colors cursor-pointer"
                      title="Delete project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Project Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-2xl text-slate-100"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
                    <FolderGit2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-white">
                      {editingProject ? 'Edit Project / Contribution' : 'Add New Project / Contribution'}
                    </h3>
                    <p className="text-[11px] text-slate-400">Configure repository metadata, visibility, role, and highlight note</p>
                  </div>
                </div>
                <button
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleModalSubmit} className="space-y-4">
                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Project / Repo Title <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={e => setFormTitle(e.target.value)}
                    placeholder="e.g. insurance_claim_powerBI"
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Role & Branches Count */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Role / Authorship
                    </label>
                    <select
                      value={formRole}
                      onChange={e => {
                        const next = e.target.value as any;
                        setFormRole(next);
                        if (next === 'contributor') setFormShowHighlight(true);
                      }}
                      className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="owner">📁 Personal / Owned Repository</option>
                      <option value="contributor">🤝 Open Source Contributor</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Number of Branches Present
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={formBranchesCount}
                      onChange={e => setFormBranchesCount(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>
                </div>

                {/* ─── Yellow Writing (Highlight Note) Controls ──────────────── */}
                <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/30 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>Yellow Writing Box (Highlight Note)</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formShowHighlight}
                        onChange={e => setFormShowHighlight(e.target.checked)}
                        className="w-3.5 h-3.5 rounded text-amber-500 bg-slate-900 border-amber-500/50"
                      />
                      <span>Show Yellow Box</span>
                    </label>
                  </div>

                  <input
                    type="text"
                    value={formContributionDetails}
                    onChange={e => setFormContributionDetails(e.target.value)}
                    placeholder="Enter custom note e.g. Contributed feature branches, data pipelines, etc."
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-amber-500/30 text-amber-200 placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono"
                  />

                  {/* Live preview */}
                  {formShowHighlight && formContributionDetails.trim() && (
                    <div className="pt-1">
                      <div className="text-[10px] text-amber-400/80 mb-1 font-mono">Live Card Preview:</div>
                      <div className="p-2 px-3 rounded-lg text-[11px] font-mono text-amber-300/90 bg-black/40 border border-amber-500/30">
                        <span>{formContributionDetails}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Repository Full Name / GitHub URL */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Repository Full Name (owner/repo)
                    </label>
                    <input
                      type="text"
                      value={formRepoFullName}
                      onChange={e => setFormRepoFullName(e.target.value)}
                      placeholder="e.g. SudipDey18/insurance_claim_powerBI"
                      className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      GitHub URL
                    </label>
                    <input
                      type="url"
                      value={formUrl}
                      onChange={e => setFormUrl(e.target.value)}
                      placeholder="https://github.com/..."
                      className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>
                </div>

                {/* Demo URL & Tags */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Live Demo URL (optional)
                    </label>
                    <input
                      type="url"
                      value={formDemoUrl}
                      onChange={e => setFormDemoUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Technologies / Tags (comma separated)
                    </label>
                    <input
                      type="text"
                      value={formTags}
                      onChange={e => setFormTags(e.target.value)}
                      placeholder="e.g. Python, Streamlit, PowerBI"
                      className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={formDescription}
                    onChange={e => setFormDescription(e.target.value)}
                    placeholder="Brief summary of the repository or contribution..."
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none"
                  />
                </div>

                {/* Toggles: Visible & Featured */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formVisible}
                      onChange={e => setFormVisible(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600 bg-slate-900 border-slate-700 focus:ring-0"
                    />
                    <span className="text-xs font-semibold text-slate-200">
                      Visible on Public Portfolio
                    </span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formFeatured}
                      onChange={e => setFormFeatured(e.target.checked)}
                      className="w-4 h-4 rounded text-amber-500 bg-slate-900 border-slate-700 focus:ring-0"
                    />
                    <span className="text-xs font-semibold text-amber-300 flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400" /> Feature on Home Page
                    </span>
                  </label>
                </div>

                {/* Modal Footer Buttons */}
                <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-500/20 transition-all cursor-pointer"
                  >
                    {editingProject ? 'Save Changes' : 'Add Project'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
