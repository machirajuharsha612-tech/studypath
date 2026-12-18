import { useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  FolderPlus,
  Link2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ProjectFileMeta, StudentProject } from '../types';
import { deleteFileBlob, getFileBlob, saveFileBlob, triggerBlobDownload } from '../utils/fileStore';
import {
  buildProjectMarkdownExport,
  formatBytes,
  normalizeUrl,
  slugifyFilename,
} from '../utils/workspaceEngine';

interface ProjectsViewProps {
  projects: StudentProject[];
  onCreateProject: (project: StudentProject) => void;
  onUpdateProject: (project: StudentProject) => void;
  onDeleteProject: (id: string) => void;
}

const STATUS_OPTIONS: StudentProject['status'][] = ['Planning', 'In Progress', 'Completed'];

export function ProjectsView({
  projects,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
}: ProjectsViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(projects[0]?.id ?? null);
  const [creating, setCreating] = useState(false);

  // New project form state
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState('Academic / Exam');

  // Add link form
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [fileFeedback, setFileFeedback] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedProject =
    projects.find((p) => p.id === selectedId) ?? projects[0] ?? null;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const today = new Date().toISOString().slice(0, 10);
    const created: StudentProject = {
      id: `proj-${Date.now()}`,
      title,
      description: newDesc.trim(),
      category: newCategory.trim() || 'General',
      status: 'Planning',
      notes: '',
      links: [],
      files: [],
      updatedAt: today,
    };
    onCreateProject(created);
    setSelectedId(created.id);
    setNewTitle('');
    setNewDesc('');
    setCreating(false);
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    const url = normalizeUrl(linkUrl);
    if (!url) return;
    const title = linkTitle.trim() || url.replace(/^https?:\/\//, '').split('/')[0];
    const updated: StudentProject = {
      ...selectedProject,
      links: [
        ...selectedProject.links,
        { id: `lnk-${Date.now()}`, title, url },
      ],
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onUpdateProject(updated);
    setLinkTitle('');
    setLinkUrl('');
  };

  const handleRemoveLink = (linkId: string) => {
    if (!selectedProject) return;
    onUpdateProject({
      ...selectedProject,
      links: selectedProject.links.filter((l) => l.id !== linkId),
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedProject) return;
    setFileFeedback(null);

    if (file.size > 15 * 1024 * 1024) {
      setFileFeedback('Please attach files smaller than 15 MB for browser storage.');
      e.target.value = '';
      return;
    }

    const fileId = `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    try {
      await saveFileBlob(fileId, file);
      const meta: ProjectFileMeta = {
        id: fileId,
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        uploadedAt: new Date().toISOString().slice(0, 10),
      };
      onUpdateProject({
        ...selectedProject,
        files: [...selectedProject.files, meta],
        updatedAt: new Date().toISOString().slice(0, 10),
      });
      setFileFeedback(`Saved “${file.name}” to this project.`);
    } catch {
      setFileFeedback('Could not save that file in browser storage.');
    }
    e.target.value = '';
  };

  const handleDownloadFile = async (meta: ProjectFileMeta) => {
    setFileFeedback(null);
    if (meta.inlineContent !== undefined) {
      const blob = new Blob([meta.inlineContent], {
        type: meta.type || 'text/markdown;charset=utf-8',
      });
      triggerBlobDownload(blob, meta.name);
      return;
    }
    try {
      const blob = await getFileBlob(meta.id);
      if (!blob) {
        setFileFeedback(`File “${meta.name}” is not available in this browser.`);
        return;
      }
      triggerBlobDownload(blob, meta.name);
    } catch {
      setFileFeedback(`Failed to download “${meta.name}”.`);
    }
  };

  const handleDeleteFile = async (meta: ProjectFileMeta) => {
    if (!selectedProject) return;
    if (!meta.inlineContent) {
      try {
        await deleteFileBlob(meta.id);
      } catch {
        // Ignore cleanup errors
      }
    }
    onUpdateProject({
      ...selectedProject,
      files: selectedProject.files.filter((f) => f.id !== meta.id),
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const handleDownloadProjectSummary = () => {
    if (!selectedProject) return;
    const md = buildProjectMarkdownExport(selectedProject);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    triggerBlobDownload(blob, `${slugifyFilename(selectedProject.title)}.md`);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white">
            My Projects
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">
            Save your hackathon builds, research notes, reference links, and downloadable study files in one organized workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreating((c) => !c)}
          className="btn-horizon inline-flex cursor-pointer items-center gap-2 self-start rounded-xl px-4 py-2.5 text-sm whitespace-nowrap shrink-0 sm:self-auto"
        >
          <FolderPlus className="h-4 w-4" aria-hidden="true" />
          <span>{creating ? 'Close Form' : 'New Project'}</span>
        </button>
      </div>

      {/* Create new project drawer card */}
      {creating && (
        <form
          onSubmit={handleCreateSubmit}
          className="glass-panel mt-6 rounded-2xl p-5 sm:p-6"
        >
          <h2 className="text-base font-semibold text-white">Create a new project</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="proj-title" className="mb-1 block text-xs font-medium text-slate-300">
                Project title
              </label>
              <input
                id="proj-title"
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., College Hackathon App, GATE Notes Archive"
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm placeholder:text-slate-400"
              />
            </div>
            <div>
              <label htmlFor="proj-cat" className="mb-1 block text-xs font-medium text-slate-300">
                Category
              </label>
              <input
                id="proj-cat"
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Hackathon / Study / Research"
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm placeholder:text-slate-400"
              />
            </div>
          </div>
          <div className="mt-3">
            <label htmlFor="proj-desc" className="mb-1 block text-xs font-medium text-slate-300">
              Short description
            </label>
            <input
              id="proj-desc"
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="What are you building or collecting for this project?"
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm placeholder:text-slate-400"
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="btn-glass cursor-pointer rounded-xl px-4 py-2 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-horizon cursor-pointer rounded-xl px-4 py-2 text-xs"
            >
              Save Project
            </button>
          </div>
        </form>
      )}

      {/* Workspace split */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Project list sidebar */}
        <div className="space-y-3 lg:col-span-4">
          {projects.length === 0 ? (
            <div className="glass-panel rounded-2xl p-6 text-center text-sm text-slate-300">
              No projects yet. Click “New Project” to start organizing your files and links.
            </div>
          ) : (
            projects.map((proj) => {
              const active = selectedProject?.id === proj.id;
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(proj.id);
                    setFileFeedback(null);
                  }}
                  className={`glass-panel w-full cursor-pointer rounded-2xl p-4 text-left transition-colors ${
                    active
                      ? 'border-sky-300/50 bg-sky-400/12'
                      : 'hover:border-white/25 hover:bg-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>{proj.category}</span>
                    <span
                      className={
                        proj.status === 'Completed'
                          ? 'text-emerald-300'
                          : proj.status === 'In Progress'
                            ? 'text-sky-300'
                            : 'text-slate-300'
                      }
                    >
                      {proj.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-white">
                    {proj.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-400 tabular-nums">
                    {proj.files.length} file{proj.files.length === 1 ? '' : 's'} · {proj.links.length} link{proj.links.length === 1 ? '' : 's'}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Project Details */}
        <div className="lg:col-span-8">
          {selectedProject ? (
            <div className="glass-panel space-y-6 rounded-2xl p-6">
              {/* Header */}
              <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-sky-300">
                    {selectedProject.category} · Updated {selectedProject.updatedAt}
                  </p>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">
                    {selectedProject.title}
                  </h2>
                  {selectedProject.description && (
                    <p className="mt-1.5 text-sm text-slate-300">
                      {selectedProject.description}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <div className="relative">
                    <select
                      aria-label="Project status"
                      value={selectedProject.status}
                      onChange={(e) =>
                        onUpdateProject({
                          ...selectedProject,
                          status: e.target.value as StudentProject['status'],
                          updatedAt: new Date().toISOString().slice(0, 10),
                        })
                      }
                      className="glass-input appearance-none rounded-lg py-2 pr-8 pl-3 text-xs font-medium"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadProjectSummary}
                    className="btn-horizon inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-xs whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download Summary</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteProject(selectedProject.id)}
                    aria-label={`Delete project ${selectedProject.title}`}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-slate-300 transition-colors hover:border-rose-400/50 hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Project Files (Upload + Download) */}
              <section>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      Saved files &amp; downloads
                    </h3>
                    <p className="text-xs text-slate-400">
                      Attach PDFs, notes, slides, or code and download them anytime from this page.
                    </p>
                  </div>

                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="sr-only"
                      aria-label="Upload file to project"
                      onChange={handleFileUpload}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="btn-glass inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap"
                    >
                      <Upload className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                      <span>Upload File</span>
                    </button>
                  </div>
                </div>

                {fileFeedback && (
                  <p className="mt-2 text-xs text-sky-300">{fileFeedback}</p>
                )}

                {selectedProject.files.length === 0 ? (
                  <div className="mt-3 rounded-xl border border-dashed border-white/15 p-5 text-center text-xs text-slate-400">
                    No files attached yet. Upload a document or click “Download Summary” above to export your notes.
                  </div>
                ) : (
                  <ul className="mt-3 divide-y divide-white/8 rounded-xl border border-white/10 bg-white/[0.03]">
                    {selectedProject.files.map((file) => (
                      <li
                        key={file.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <FileText className="h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-100">{file.name}</p>
                            <p className="text-xs text-slate-400 tabular-nums">
                              {formatBytes(file.size)} · Saved {file.uploadedAt}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDownloadFile(file)}
                            className="btn-glass inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-sky-200 hover:text-white"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Download</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFile(file)}
                            aria-label={`Remove file ${file.name}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Saved Reference Links */}
              <section className="border-t border-white/10 pt-5">
                <h3 className="text-base font-semibold text-white">Saved links</h3>
                <form onSubmit={handleAddLink} className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <label htmlFor="proj-link-title" className="sr-only">
                    Link label
                  </label>
                  <input
                    id="proj-link-title"
                    type="text"
                    value={linkTitle}
                    onChange={(e) => setLinkTitle(e.target.value)}
                    placeholder="Label (e.g., GitHub Repo, NPTEL Playlist)"
                    className="glass-input rounded-xl px-3 py-2 text-xs placeholder:text-slate-400 sm:w-52"
                  />
                  <label htmlFor="proj-link-url" className="sr-only">
                    Link URL
                  </label>
                  <input
                    id="proj-link-url"
                    type="text"
                    required
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://..."
                    className="glass-input flex-1 rounded-xl px-3 py-2 text-xs placeholder:text-slate-400"
                  />
                  <button
                    type="submit"
                    className="btn-glass inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                    <span>Save Link</span>
                  </button>
                </form>

                {selectedProject.links.length > 0 && (
                  <ul className="mt-3 divide-y divide-white/8">
                    {selectedProject.links.map((link) => (
                      <li
                        key={link.id}
                        className="flex items-center justify-between gap-3 py-2.5 text-sm"
                      >
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-w-0 items-center gap-2 font-medium text-sky-300 hover:text-sky-200 hover:underline"
                        >
                          <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{link.title}</span>
                          <ExternalLink className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRemoveLink(link.id)}
                          aria-label={`Remove link ${link.title}`}
                          className="cursor-pointer rounded p-1 text-slate-400 hover:bg-white/10 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Editable Notes */}
              <section className="border-t border-white/10 pt-5">
                <label htmlFor="proj-notes" className="block text-base font-semibold text-white">
                  Project notes
                </label>
                <p className="mt-0.5 text-xs text-slate-400">
                  Auto-saved locally and included when you download the project summary.
                </p>
                <textarea
                  id="proj-notes"
                  rows={4}
                  value={selectedProject.notes}
                  onChange={(e) =>
                    onUpdateProject({
                      ...selectedProject,
                      notes: e.target.value,
                      updatedAt: new Date().toISOString().slice(0, 10),
                    })
                  }
                  placeholder="Write project milestones, exam prep formulas, or ideas here..."
                  className="glass-input mt-3 w-full rounded-xl p-3.5 text-sm leading-relaxed placeholder:text-slate-400"
                />
              </section>
            </div>
          ) : (
            <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-300">
              Select a project on the left or create a new one.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
