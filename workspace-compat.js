// DSH 0.4 workspace model compatibility: a Workspace owns an environment listing its directories.
// 0.3 and earlier exposed Workspace.path; 0.4 exposes defaultEnvironmentId and ctx.workspaceRegistry.environments.
// Reads prefer the installed registry shape so the same shipped module works on both declared lines.
export function workspaceMainDirectory(ctx, workspace) {
  if (!workspace || typeof workspace !== 'object') return null;
  if (typeof workspace.path === 'string' && workspace.path) return workspace.path;
  try {
    const id = workspace.defaultEnvironmentId;
    const environments = ctx?.workspaceRegistry?.environments;
    if (typeof id === 'string' && id && typeof environments?.mainDirectory === 'function') {
      const directory = environments.mainDirectory(id);
      if (typeof directory === 'string' && directory) return directory;
    }
  } catch (_) {}
  return null;
}

export function workspaceDirectories(ctx, workspace) {
  if (!workspace || typeof workspace !== 'object') return [];
  try {
    const id = workspace.defaultEnvironmentId;
    const environments = ctx?.workspaceRegistry?.environments;
    if (typeof id === 'string' && id && typeof environments?.get === 'function') {
      const environment = environments.get(id);
      const dirs = Array.isArray(environment?.resources) ? environment.resources.filter(r => r && r.kind === 'dir' && typeof r.path === 'string' && r.path).map(r => r.path) : [];
      if (dirs.length) return [...new Set(dirs)];
    }
  } catch (_) {}
  const main = workspaceMainDirectory(ctx, workspace);
  return main ? [main] : [];
}
