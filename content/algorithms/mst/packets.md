---
title: "Packets"
course: algorithms
chapter: mst
order: 14
lectures: [a01]
stage: split
priority: nice
status: draft
---

Each Fredman–Tarjan phase still does up to $\Theta(m)$ `DECREASE-KEY` operations, one for every edge scanned from a newly added vertex. Their cost is already
$\O(1)$, so we must decrease their **number**. Observation: from the edges incident with a vertex $u$ added to the tree, we are interested only in the lightest
ones; the heavy ones may not even be needed before the algorithm finishes. **Idea:** avoid processing heavy edges before light ones by putting edges into
**packets**.

::: algorithm {#alg:gabow-packets title="Packets (Gabow, Galil, Spencer, Tarjan)" source="algorithms/01 p34–35"}
1. For each vertex $v$, split its incident edges into packets of $p$ edges each (one packet may be smaller): about $2m/p$ packets in total.
2. Sort each packet internally ($\O(m \log p)$ in total); the weight of a packet is the weight of its lightest edge.
3. Run Fredman–Tarjan on packets instead of edges: put only the lightest remaining edge of each packet into the heap; once it is used, take the next one
   from the same packet.
:::

::: intuition
Most `DECREASE-KEY` operations come from heavy edges that turn out to be useless, because a lighter edge reaches the same vertex first. A sorted
packet hides its heavier edges behind its lightest one, and they enter the heap only when needed. Example: a vertex with $12$ incident edges and
$p = 3$ has $4$ packets, so it first puts only $4$ edges into the heap instead of $12$.
:::

```graph id=a01-packets widget=stepper
caption: Packets at one vertex $u$ with $12$ incident edges and $p = 3$. Only the edges at $u$ are drawn; in the algorithm they compete in the heap with the edges of the other tree vertices.
intent: New figure (the lecture, algorithms/01 p34–35, has no picture), the example of the intuition above. Made-up distinct weights; packets are consecutive edges around u, split without looking at the weights. Frontier = in the heap, muted = waiting in its packet, tree = extracted. After three extractions (1, 2, 3) the heap holds 4, 8, 9, 5 and the heaviest edge of every packet (14, 11, 12, 10) has never entered it.
layout: fixed
u @(0, 0)
v1 @(0.65, 2.41); v2 @(1.77, 1.77); v3 @(2.41, 0.65); v4 @(2.41, -0.65); v5 @(1.77, -1.77); v6 @(0.65, -2.41)
v7 @(-0.65, -2.41); v8 @(-1.77, -1.77); v9 @(-2.41, -0.65); v10 @(-2.41, 0.65); v11 @(-1.77, 1.77); v12 @(-0.65, 2.41)
u -- v1 [w=9]; u -- v2 [w=2]; u -- v3 [w=14]; u -- v4 [w=6]; u -- v5 [w=11]; u -- v6 [w=4]
u -- v7 [w=12]; u -- v8 [w=1]; u -- v9 [w=8]; u -- v10 [w=5]; u -- v11 [w=10]; u -- v12 [w=3]
step: Without packets, scanning the new tree vertex $u$ puts all $12$ of its edges into the heap.
class frontier: u--v1 u--v2 u--v3 u--v4 u--v5 u--v6 u--v7 u--v8 u--v9 u--v10 u--v11 u--v12
step: Split the edges at $u$ into packets of $p = 3$ and sort each packet: $P_1 = (2, 9, 14)$, $P_2 = (4, 6, 11)$, $P_3 = (1, 8, 12)$, $P_4 = (3, 5, 10)$.
unclass frontier: u--v1 u--v2 u--v3 u--v4 u--v5 u--v6 u--v7 u--v8 u--v9 u--v10 u--v11 u--v12
group P1: v1 v2 v3 [label="$P_1$" class=color1]
group P2: v4 v5 v6 [label="$P_2$" class=color2]
group P3: v7 v8 v9 [label="$P_3$" class=color3]
group P4: v10 v11 v12 [label="$P_4$" class=color4]
step: Only the lightest edge of each packet enters the heap: $2$, $4$, $1$ and $3$. Four edges instead of twelve; the others wait in their packet.
class frontier: u--v2 u--v6 u--v8 u--v12
class muted: u--v1 u--v3 u--v4 u--v5 u--v7 u--v9 u--v10 u--v11
step: The heap returns the edge of weight $1$ from $P_3$. Now the next edge of $P_3$, of weight $8$, enters the heap.
unclass frontier: u--v8
class tree: u--v8
unclass muted: u--v9
class frontier: u--v9
step: Then the edge of weight $2$ from $P_1$; the next edge of $P_1$, of weight $9$, takes its place.
unclass frontier: u--v2
class tree: u--v2
unclass muted: u--v1
class frontier: u--v1
step: Then $3$ from $P_4$, replaced by $5$. The heaviest edges $14$, $11$, $12$ and $10$ have not entered the heap at all: each enters only after the lighter edges of its packet are used.
unclass frontier: u--v12
class tree: u--v12
unclass muted: u--v10
class frontier: u--v10
```

Choosing $p = \beta(m, n)$, there are still at most $\beta(m, n)$ phases, the heap work per phase drops to $\O(m/p)$, and packet manipulation costs
$\O(m \log \beta(m, n))$ in total. **Total time: $\O(m \log \beta(m, n))$.**
