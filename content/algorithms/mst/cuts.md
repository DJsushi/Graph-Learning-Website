---
title: "Cuts"
course: algorithms
chapter: mst
order: 2
lectures: [a01]
stage: split
priority: should
status: draft
---

::: definition {#def:cut title="Cut" defines="cut (vertex partition), crossing edge" source="algorithms/01 p5"}
A **cut** in $G$ is a partition $(S, V \setminus S)$ of the vertex set with $\emptyset \ne S \ne V$; an edge **crosses** the cut
(goes **across** it, is a **crossing edge**) if it has one end in $S$ and the other in $V \setminus S$.
:::

::: intuition
A cut splits the vertices into two non-empty sides, and the crossing edges are the only connections between them. Every spanning
tree must use **at least one** crossing edge of every cut, otherwise it could not connect the two sides. The cut property below
says which crossing edge the MST uses. Example: in [[fig:a01-cut-property]], $S = \set{a, b, c}$ and the crossing edges are $bd$,
$ce$ and $cf$. The simplest cuts are $(\set{v}, V \setminus \set{v})$, crossed exactly by the edges at $v$. In a [[def:flow-network|flow network]], an
$s$–$t$ cut ([[def:flow-cut]]) is a cut with $s \in S$ and $t \notin S$; in an undirected graph, the crossing edges of such a cut
form an $s$–$t$ edge cut ([[def:st-cut]]).
:::

```graph id=a01-cuts widget=figure
caption: Two cuts of the running example. Left: $S = \set{a, b, c}$, crossed by $bd$, $ce$ and $cf$. Right: $S = \set{d}$, crossed exactly by the three edges at $d$.
intent: New figure for def:cut on the running example (positions of a01-example-graph): a cut is a vertex partition, the crossing edges are what goes across. Weights left out, the cut property comes later.
layout: fixed
layout-sync: true
edge-label: none
panel: $S = \set{a, b, c}$
a @(0, 0.5); b @(1, 1.6); c @(1, -0.6); d @(2.6, 1.6); e @(2.6, 0.3); f @(2.1, -1.1); g @(4.1, 1.3); h @(3.7, -1.1)
a -- b; a -- c; b -- c; b -- d [class=cut]; c -- e [class=cut]; c -- f [class=cut]
d -- e; d -- g; e -- f; e -- g; f -- h; g -- h
group S: a b c [label="$S$"]
panel: $S = \set{d}$
a @(0, 0.5); b @(1, 1.6); c @(1, -0.6); d @(2.6, 1.6); e @(2.6, 0.3); f @(2.1, -1.1); g @(4.1, 1.3); h @(3.7, -1.1)
a -- b; a -- c; b -- c; b -- d [class=cut]; c -- e; c -- f
d -- e [class=cut]; d -- g [class=cut]; e -- f; e -- g; f -- h; g -- h
group S: d [label="$S$"]
```

::: pitfall
Here a cut is a partition of the **vertices**, and what crosses it are edges. This is not the vertex cut (separator) of
[[def:minimal-cut]], which is a set of vertices whose deletion disconnects the graph.
:::
