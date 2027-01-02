"use client";

import Link from "next/link";
import { useEffect, useState, type MouseEvent } from "react";
import { copyText } from "@/lib/copy-text";
import type { ChartFocusPayload, ChartNode, ChartSearchHit } from "@/lib/types";
import { Avatar } from "./Avatar";

function replaceNode(
  node: ChartNode,
  id: string,
  updater: (current: ChartNode) => ChartNode,
): ChartNode {
  if (node.id === id) return updater(node);
  if (node.children.length === 0) return node;
  return {
    ...node,
    children: node.children.map((child) => replaceNode(child, id, updater)),
  };
}

function applyBranches(node: ChartNode, branches: Record<string, ChartNode[]>): ChartNode {
  const loadedChildren = branches[node.id];
  const source = loadedChildren ?? node.children;
  const children = source.map((child) => {
    const existing = node.children.find((item) => item.id === child.id);
    return applyBranches(
      {
        ...child,
        children: existing?.children ?? child.children,
        childrenLoaded: existing?.childrenLoaded ?? child.childrenLoaded,
      },
      branches,
    );
  });

  return {
    ...node,
    children,
    childrenLoaded: Boolean(loadedChildren) || node.childrenLoaded,
    reportCount: loadedChildren ? loadedChildren.length : node.reportCount,
  };
}

function findNode(node: ChartNode, id: string): ChartNode | null {
  if (node.id === id) return node;
  for (const child of node.children) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

function findPath(node: ChartNode, id: string, trail: ChartNode[] = []): ChartNode[] | null {
  const nextTrail = [...trail, node];
  if (node.id === id) return nextTrail;
  for (const child of node.children) {
    const found = findPath(child, id, nextTrail);
    if (found) return found;
  }
  return null;
}

function collectIds(node: ChartNode): string[] {
  return [node.id, ...node.children.flatMap(collectIds)];
}

function scrollNodeIntoView(personId: string) {
  window.setTimeout(() => {
    document.getElementById(`chart-node-${personId}`)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
      inline: "center",
    });
  }, 50);
}

function avatarSize(level: number) {
  if (level <= 0) return 32;
  if (level === 1) return 28;
  return 26;
}

function CopyEmailButton({ name, email }: { name: string; email: string }) {
  const [copied, setCopied] = useState(false);

  async function copy(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    const copiedOk = await copyText(email);
    if (!copiedOk) {
      setCopied(false);
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? `Copied email for ${name}` : `Copy email for ${name}`}
      title={copied ? "Copied" : "Copy email"}
      className="chart-copy-email absolute -left-1.5 -top-1.5 z-10 flex h-[16px] w-[16px] items-center justify-center rounded-full border border-[var(--line)] bg-white text-[var(--muted)] shadow-sm hover:bg-[var(--background)] hover:text-[var(--foreground)]"
    >
      {copied ? (
        <svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true">
          <path
            d="M3.5 8.5 6.5 11.5 12.5 4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true">
          <rect
            x="5.5"
            y="5.5"
            width="7"
            height="7"
            rx="1.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M10.5 5.5V4.2A1.2 1.2 0 0 0 9.3 3H4.2A1.2 1.2 0 0 0 3 4.2v5.1A1.2 1.2 0 0 0 4.2 10.5H5.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      )}
    </button>
  );
}

function cardWidth(level: number) {
  if (level <= 0) return "min-w-[132px] max-w-[160px]";
  if (level === 1) return "min-w-[118px] max-w-[144px]";
  return "min-w-[108px] max-w-[132px]";
}

function ChartCard({
  node,
  level,
  expanded,
  focused,
  loading,
  canManageTeams,
  ownPersonId,
  onToggle,
}: {
  node: ChartNode;
  level: number;
  expanded: boolean;
  focused: boolean;
  loading: boolean;
  canManageTeams: boolean;
  ownPersonId: string | null;
  onToggle: () => void;
}) {
  const isOwnTile = Boolean(ownPersonId) && node.id === ownPersonId && node.canUpdateSubtree;
  const canOpenSubtreeTeam = Boolean(ownPersonId) && node.canUpdateSubtree;
  const canOpenTeam = (canManageTeams && node.canUpdateSubtree) || canOpenSubtreeTeam;
  const teamHref = canManageTeams
    ? `/admin/team/${node.id}`
    : isOwnTile
      ? "/my-team"
      : `/my-team/${node.id}`;
  const teamLabel = isOwnTile && !canManageTeams ? "Manage my team" : `Manage team for ${node.name}`;
  const tileHoverTitle = `${node.name}\n${node.titleName}`;

  return (
    <div
      id={`chart-node-${node.id}`}
      title={tileHoverTitle}
      className={`chart-card chart-level-${level % 3} relative flex flex-col items-center rounded-lg border px-2.5 py-2 shadow-sm ${cardWidth(level)} ${
        focused ? "border-[var(--accent)] ring-2 ring-[var(--accent-soft)]" : "border-[var(--line)]"
      } ${canOpenTeam ? "cursor-pointer hover:border-[var(--accent)]" : ""}`}
    >
      {canOpenTeam ? (
        <Link
          href={teamHref}
          aria-label={teamLabel}
          title={tileHoverTitle}
          className="absolute inset-0 z-[1] rounded-lg"
        />
      ) : null}
      {node.email ? <CopyEmailButton name={node.name} email={node.email} /> : null}
      {node.reportCount > 0 ? (
        <button
          type="button"
          onClick={onToggle}
          disabled={loading}
          aria-expanded={expanded}
          aria-label={
            loading
              ? `Loading ${node.reportCount} report${node.reportCount === 1 ? "" : "s"}`
              : expanded
                ? `Hide ${node.reportCount} report${node.reportCount === 1 ? "" : "s"}`
                : `Show ${node.reportCount} report${node.reportCount === 1 ? "" : "s"}`
          }
          className={`chart-report-badge absolute -right-1.5 -top-1.5 z-10 flex h-[16px] min-w-[16px] items-center justify-center rounded-full border px-1 shadow-sm ${
            expanded
              ? "border-[var(--accent)] bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
              : "border-[var(--line)] bg-white text-[var(--foreground)] hover:bg-[var(--background)]"
          } ${loading ? "cursor-wait opacity-80" : ""}`}
        >
          {loading ? "…" : node.reportCount}
        </button>
      ) : null}
      <div className={`flex w-full min-w-0 flex-col items-center ${canOpenTeam ? "pointer-events-none" : ""}`}>
        <Avatar name={node.name} photoUrl={node.photoUrl} size={avatarSize(level)} />
        <div className="mt-1.5 w-full min-w-0 text-center">
          <div
            className="truncate text-sm font-semibold leading-tight text-[var(--foreground)]"
            title={tileHoverTitle}
          >
            {node.name}
          </div>
          <div
            className="truncate text-xs leading-tight text-[var(--muted)]"
            title={tileHoverTitle}
          >
            {node.titleName}
          </div>
        </div>
      </div>
    </div>
  );
}

function HiddenSiblingsHint({
  hidden,
  onOpen,
}: {
  hidden: ChartNode[];
  onOpen: (node: ChartNode) => void;
}) {
  if (hidden.length === 0) return null;

  return (
    <div className="chart-hidden-hint">
      <ul className="chart-hidden-names" aria-label="Other people on this level">
        {hidden.map((node) => (
          <li key={node.id}>
            <button type="button" onClick={() => onOpen(node)}>
              {node.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ChartBranch({
  node,
  level,
  expandedIds,
  focusedId,
  chainActive,
  loadingId,
  canManageTeams,
  ownPersonId,
  onToggle,
  onOpen,
}: {
  node: ChartNode;
  level: number;
  expandedIds: Set<string>;
  focusedId: string | null;
  chainActive: boolean;
  loadingId: string | null;
  canManageTeams: boolean;
  ownPersonId: string | null;
  onToggle: (node: ChartNode) => void;
  onOpen: (node: ChartNode) => void;
}) {
  const expanded = expandedIds.has(node.id);
  const focused = focusedId === node.id || (chainActive && expanded);
  const openChild = expanded
    ? node.children.find((child) => expandedIds.has(child.id))
    : undefined;
  const visibleChildren = openChild ? [openChild] : node.children;
  const hiddenSiblings = openChild
    ? node.children.filter((child) => child.id !== openChild.id)
    : [];

  return (
    <li className="chart-node flex flex-col items-center">
      <ChartCard
        node={node}
        level={level}
        expanded={expanded}
        focused={focused}
        loading={loadingId === node.id}
        canManageTeams={canManageTeams}
        ownPersonId={ownPersonId}
        onToggle={() => onToggle(node)}
      />
      {expanded && node.children.length > 0 ? (
        <>
          <ul className="chart-children flex flex-col items-stretch gap-3 md:flex-row md:items-start md:justify-center md:gap-5">
            {visibleChildren.map((child) => (
              <ChartBranch
                key={child.id}
                node={child}
                level={level + 1}
                expandedIds={expandedIds}
                focusedId={focusedId}
                chainActive={chainActive}
                loadingId={loadingId}
                canManageTeams={canManageTeams}
                ownPersonId={ownPersonId}
                onToggle={onToggle}
                onOpen={onOpen}
              />
            ))}
            {hiddenSiblings.length > 0 ? (
              <li className="chart-sibling-hint flex items-start justify-center">
                <HiddenSiblingsHint hidden={hiddenSiblings} onOpen={onOpen} />
              </li>
            ) : null}
          </ul>
        </>
      ) : null}
    </li>
  );
}

export function OrgChart({
  root,
  canManageTeams = false,
  ownPersonId = null,
}: {
  root: ChartNode;
  canManageTeams?: boolean;
  ownPersonId?: string | null;
}) {
  const [tree, setTree] = useState(root);
  const [expandedIds, setExpandedIds] = useState(() => new Set([root.id]));
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ChartSearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const trimmedQuery = query.trim();
  const visibleResults = trimmedQuery.length >= 2 ? results : [];
  const chainActive =
    focusedId !== null || [...expandedIds].some((id) => id !== tree.id);

  useEffect(() => {
    if (trimmedQuery.length < 2) return;

    const handle = window.setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(`/api/chart/search?q=${encodeURIComponent(trimmedQuery)}`);
        if (!response.ok) throw new Error("Search failed.");
        const data = (await response.json()) as { results: ChartSearchHit[] };
        setResults(data.results);
        setSearchError(null);
      } catch {
        setSearchError("Search could not be completed.");
      } finally {
        setSearching(false);
      }
    }, 200);

    return () => window.clearTimeout(handle);
  }, [trimmedQuery]);

  async function loadChildren(node: ChartNode) {
    if (node.childrenLoaded) return;
    const response = await fetch(`/api/chart/children?managerId=${encodeURIComponent(node.id)}`);
    if (!response.ok) throw new Error("Could not load reports.");
    const data = (await response.json()) as { children: ChartNode[] };
    setTree((current) =>
      replaceNode(current, node.id, (existing) => ({
        ...existing,
        children: data.children,
        childrenLoaded: true,
        reportCount: data.children.length,
      })),
    );
  }

  async function openExclusive(node: ChartNode) {
    setLoadingId(node.id);
    try {
      await loadChildren(node);
      const path = findPath(tree, node.id);
      const next = new Set(path ? path.map((item) => item.id) : [tree.id, node.id]);
      setExpandedIds(next);
      setFocusedId(node.id);
      scrollNodeIntoView(node.id);
    } finally {
      setLoadingId(null);
    }
  }

  async function onToggle(node: ChartNode) {
    if (expandedIds.has(node.id)) {
      const currentNode = findNode(tree, node.id) ?? node;
      setExpandedIds((current) => {
        const next = new Set(current);
        for (const id of collectIds(currentNode)) next.delete(id);
        if (node.id !== tree.id) next.add(tree.id);
        const path = findPath(tree, node.id);
        if (path) {
          for (const ancestor of path.slice(0, -1)) next.add(ancestor.id);
        }
        return next;
      });
      const path = findPath(tree, node.id);
      const parent = path && path.length > 1 ? path[path.length - 2] : null;
      setFocusedId(parent && parent.id !== tree.id ? parent.id : null);
      return;
    }

    await openExclusive(node);
  }

  async function focusPerson(personId: string) {
    setLoadingId(personId);
    try {
      const response = await fetch(`/api/chart/focus?personId=${encodeURIComponent(personId)}`);
      if (!response.ok) throw new Error("Could not open that person.");
      const data = (await response.json()) as ChartFocusPayload;
      setTree((current) => applyBranches(current, data.branches));
      setExpandedIds(new Set([tree.id, ...data.pathIds.slice(0, -1)]));
      setFocusedId(personId);
      setResults([]);
      scrollNodeIntoView(personId);
    } catch {
      setSearchError("That person could not be opened on the chart.");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="relative max-w-xl">
        <label className="flex flex-col gap-1 text-sm">
          Find a person
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, email, or title"
            className="rounded-md border border-[var(--line)] px-3 py-2"
          />
        </label>
        {trimmedQuery.length >= 2 && searching ? (
          <p className="mt-2 text-sm text-[var(--muted)]">Searching...</p>
        ) : null}
        {trimmedQuery.length >= 2 && searchError ? (
          <p className="mt-2 text-sm text-[var(--danger)]">{searchError}</p>
        ) : null}
        {visibleResults.length > 0 ? (
          <ul className="absolute z-20 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-[var(--line)] bg-white shadow-sm">
            {visibleResults.map((hit) => (
              <li key={hit.id}>
                <button
                  type="button"
                  onClick={() => focusPerson(hit.id)}
                  className="flex w-full flex-col items-start px-3 py-2 text-left hover:bg-[var(--background)]"
                >
                  <span className="font-medium">{hit.name}</span>
                  <span className="text-sm text-[var(--muted)]">
                    {hit.titleName} · {hit.email}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="org-chart overflow-x-auto px-2 pb-8 pt-2">
        <ul className="flex justify-center">
          <ChartBranch
            node={tree}
            level={0}
            expandedIds={expandedIds}
            focusedId={focusedId}
            chainActive={chainActive}
            loadingId={loadingId}
            canManageTeams={canManageTeams}
            ownPersonId={ownPersonId}
            onToggle={onToggle}
            onOpen={openExclusive}
          />
        </ul>
      </div>
    </div>
  );
}
