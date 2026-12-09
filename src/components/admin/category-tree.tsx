"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { DeleteButton } from "@/components/admin/fields";
import { StatusPill } from "@/components/admin/search";
import { deleteCategory, reorderCategories } from "@/lib/actions/categories";
import { buildCategoryTree, type CategoryNode } from "@/lib/category-tree";

type Row = CategoryNode & {
  _count: { puzzles: number; videos: number; photos: number; blogs: number; children: number };
};

export function CategoryTree({ categories }: { categories: Row[] }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(categories.map((row) => [row.id, true])),
  );
  const [pending, startTransition] = useTransition();
  const tree = useMemo(() => buildCategoryTree(categories), [categories]);

  function toggle(id: string) {
    setExpanded((current) => ({ ...current, [id]: !current[id] }));
  }

  function expandAll() {
    setExpanded(Object.fromEntries(categories.map((row) => [row.id, true])));
  }

  function collapseAll() {
    setExpanded(Object.fromEntries(categories.map((row) => [row.id, false])));
  }

  function onDrop(parentId: string | null, orderedIds: string[]) {
    const formData = new FormData();
    if (parentId) formData.set("parentId", parentId);
    for (const id of orderedIds) formData.append("orderedId", id);
    startTransition(async () => {
      await reorderCategories(formData);
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-neutral-500">
          {pending ? "Saving order…" : "Drag rows to reorder · tap +/− for subcategories"}
        </p>
        {tree.length ? (
          <div className="flex gap-2">
            <button type="button" onClick={expandAll} className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-600">
              Expand
            </button>
            <button type="button" onClick={collapseAll} className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-600">
              Collapse
            </button>
          </div>
        ) : null}
      </div>

      <TreeLevel
        nodes={tree as Array<Row & { children: Array<Row & { children: unknown[] }> }>}
        expanded={expanded}
        onToggle={toggle}
        onDrop={onDrop}
      />

      {!tree.length ? (
        <div className="rounded-2xl border border-dashed border-[#d9c9a8] bg-[#fbf7f0] px-4 py-10 text-center">
          <p className="text-sm text-neutral-600">No categories yet.</p>
          <Link href="/admin/categories/new" className="mt-3 inline-flex rounded-full bg-[#1c1f26] px-4 py-2 text-xs font-semibold text-[#e4c65a]">
            Create first category
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function TreeLevel({
  nodes,
  depth = 0,
  parentId = null,
  expanded,
  onToggle,
  onDrop,
}: {
  nodes: Array<Row & { children: Array<Row & { children: unknown[] }> }>;
  depth?: number;
  parentId?: string | null;
  expanded: Record<string, boolean>;
  onToggle: (id: string) => void;
  onDrop: (parentId: string | null, orderedIds: string[]) => void;
}) {
  const [dragId, setDragId] = useState<string | null>(null);

  function reorder(targetId: string) {
    if (!dragId || dragId === targetId) return;
    const ids = nodes.map((node) => node.id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;
    ids.splice(from, 1);
    ids.splice(to, 0, dragId);
    onDrop(parentId, ids);
    setDragId(null);
  }

  return (
    <ul className={depth === 0 ? "space-y-2.5" : "mt-2 space-y-2 border-l border-neutral-200 pl-2 sm:pl-3"}>
      {nodes.map((node) => {
        const open = expanded[node.id] !== false;
        const hasChildren = node.children.length > 0;
        return (
          <li key={node.id}>
            <div
              draggable
              onDragStart={() => setDragId(node.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => reorder(node.id)}
              className="rounded-2xl border border-neutral-200 bg-white p-3 shadow-[0_8px_24px_-22px_rgba(15,23,42,0.45)] sm:p-4"
            >
              <div className="flex items-start gap-2.5 sm:items-center sm:gap-3">
                <button
                  type="button"
                  className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-neutral-200 text-sm text-neutral-600 sm:mt-0"
                  onClick={() => onToggle(node.id)}
                  aria-label={open ? "Collapse" : "Expand"}
                  disabled={!hasChildren}
                >
                  {hasChildren ? (open ? "−" : "+") : "·"}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-neutral-950 sm:text-base">
                      {node.icon ? <span className="mr-1">{node.icon}</span> : null}
                      {node.name}
                    </p>
                    <StatusPill on={node.active} onLabel="Active" offLabel="Inactive" />
                    {node.featured ? (
                      <span className="rounded-full bg-[#fbf7ea] px-2 py-0.5 text-[10px] font-semibold text-[#9a7b1f]">Featured</span>
                    ) : null}
                    {node.showOnHome ? (
                      <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold text-neutral-600">Home</span>
                    ) : null}
                  </div>
                  <p className="mt-1 break-all text-[11px] text-neutral-500 sm:text-xs">/{node.slug}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <MetaChip label="Puzzles" value={node._count.puzzles} />
                    <MetaChip label="Child" value={node._count.children} />
                    <MetaChip label="Videos" value={node._count.videos} />
                    <MetaChip label="Photos" value={node._count.photos} />
                    <MetaChip label="Posts" value={node._count.blogs} />
                  </div>
                </div>

                <div className="hidden shrink-0 items-center gap-2 md:flex">
                  <Link
                    href={`/admin/categories/${node.id}/edit`}
                    className="rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-[#9a7b1f] hover:border-[#c9a227]"
                  >
                    Edit
                  </Link>
                  <DeleteButton action={deleteCategory} id={node.id} />
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-neutral-100 pt-3 md:hidden">
                <Link
                  href={`/admin/categories/${node.id}/edit`}
                  className="inline-flex items-center justify-center rounded-full border border-neutral-200 px-3 py-2 text-xs font-semibold text-[#9a7b1f]"
                >
                  Edit
                </Link>
                <div className="[&_button]:w-full [&_form]:w-full">
                  <DeleteButton action={deleteCategory} id={node.id} />
                </div>
              </div>
            </div>

            {hasChildren && open ? (
              <TreeLevel
                nodes={node.children as Array<Row & { children: Array<Row & { children: unknown[] }> }>}
                depth={depth + 1}
                parentId={node.id}
                expanded={expanded}
                onToggle={onToggle}
                onDrop={onDrop}
              />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

function MetaChip({ label, value }: { label: string; value: number }) {
  return (
    <span className="rounded-md bg-neutral-50 px-2 py-0.5 text-[10px] font-medium text-neutral-600">
      {label} {value}
    </span>
  );
}
