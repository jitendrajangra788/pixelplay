export type CategoryNode = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  sortOrder: number;
  active: boolean;
  featured?: boolean;
  showOnHome?: boolean;
  coverImage?: string;
  icon?: string;
  description?: string;
  _count?: {
    puzzles?: number;
    videos?: number;
    photos?: number;
    blogs?: number;
    children?: number;
  };
  children?: CategoryNode[];
};

export function buildCategoryTree<T extends { id: string; parentId: string | null; sortOrder: number; name: string }>(
  rows: T[],
): Array<T & { children: Array<T & { children: unknown[] }> }> {
  const byId = new Map<string, T & { children: Array<T & { children: unknown[] }> }>();
  for (const row of rows) {
    byId.set(row.id, { ...row, children: [] });
  }

  const roots: Array<T & { children: Array<T & { children: unknown[] }> }> = [];
  for (const row of rows) {
    const node = byId.get(row.id)!;
    if (row.parentId && byId.has(row.parentId)) {
      byId.get(row.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortDeep = (nodes: Array<T & { children: Array<T & { children: unknown[] }> }>) => {
    nodes.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
    for (const node of nodes) sortDeep(node.children as Array<T & { children: Array<T & { children: unknown[] }> }>);
  };
  sortDeep(roots);
  return roots;
}

export function flattenCategoryOptions(
  rows: Array<{ id: string; name: string; parentId: string | null; sortOrder: number }>,
  excludeId?: string,
) {
  const tree = buildCategoryTree(rows);
  const options: Array<{ id: string; name: string; depth: number; parentId: string | null }> = [];

  const walk = (nodes: typeof tree, depth: number) => {
    for (const node of nodes) {
      if (node.id === excludeId) continue;
      options.push({
        id: node.id,
        name: `${"— ".repeat(depth)}${node.name}`,
        depth,
        parentId: node.parentId,
      });
      walk(node.children as typeof tree, depth + 1);
    }
  };
  walk(tree, 0);
  return options;
}

export function wouldCreateCycle(
  rows: Array<{ id: string; parentId: string | null }>,
  categoryId: string,
  nextParentId: string | null,
) {
  if (!nextParentId) return false;
  if (nextParentId === categoryId) return true;
  const byId = new Map(rows.map((row) => [row.id, row.parentId]));
  let cursor: string | null = nextParentId;
  const seen = new Set<string>();
  while (cursor) {
    if (cursor === categoryId) return true;
    if (seen.has(cursor)) return true;
    seen.add(cursor);
    cursor = byId.get(cursor) ?? null;
  }
  return false;
}

export function categoryBreadcrumb(
  rows: Array<{ id: string; name: string; slug: string; parentId: string | null }>,
  categoryId: string,
) {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const trail: Array<{ id: string; name: string; slug: string }> = [];
  let cursor: string | null = categoryId;
  const seen = new Set<string>();
  while (cursor && !seen.has(cursor)) {
    seen.add(cursor);
    const row = byId.get(cursor);
    if (!row) break;
    trail.unshift({ id: row.id, name: row.name, slug: row.slug });
    cursor = row.parentId;
  }
  return trail;
}
