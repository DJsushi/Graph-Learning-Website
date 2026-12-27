---
title: Tree decompositions
course: algorithms
chapter: treewidth
order: 1
lectures: [a05]
goal: State the three conditions of a tree decomposition and the equivalent condition 3a, and check them by hand on a small graph.
needs: [algorithms/tree-dp/weighted-independent-set]
stage: taught
priority: should
status: reviewed
---

This graph is not a tree: $a$, $b$, $c$ form a triangle, and $c$, $d$, $f$ form another one.
So the dynamic programming of the previous chapter does not apply. Can we still cut the graph
into small overlapping pieces that hang together like a tree?

```graph id=a05-td-opening widget=figure
caption: The graph of the lecture's example III: 8 vertices and 11 edges, with triangles abc, cdf and dfg.
intent: The graph of algorithms/05 p29 (repeated on p33), with the lecture's vertex names and its drawing. Same graph and positions as a05-td-slide29 and a05-td-coverage.
layout: fixed
a @(0.5, 1.4); b @(0, 0.7); c @(1, 0.7); d @(2, 0.7)
e @(0, 0); f @(1, 0); g @(2, 0); h @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
```

## Limited interaction

The algorithms of this lecture so far work thanks to one principle: the input can be broken
down into subproblems with a very limited interaction. The graph classes considered so far are
trees and interval graphs. On a tree, the subtree below a vertex $v$ meets the rest of the tree
only through $v$.

Can this be generalized? The lecture names two extensions. Tree-like graphs are the graphs of
bounded tree-width. Clique-like graphs are the graphs of bounded clique-width. This chapter
follows the first one; clique-width is only named.

Here is the lecture's first example. The graph below is not a tree. Next to it, small groups of
its vertices are arranged as a tree. Two neighbouring groups share two vertices, and these
shared vertices are the only interaction between the two sides.

```graph id=a05-td-slide28 widget=figure
caption: Left, a graph on A to H. Right, six groups of three vertices, arranged as a tree. Every edge of the graph lies inside some group, and the groups that contain a given vertex are connected in the tree.
intent: The example of algorithms/05 p28 with the lecture's vertex names, drawn without the coloured tubes of the slide. The tubes show the tree property; here the caption says it in words.
layout: fixed
panel: graph
A @(0, 1.3); B @(1.2, 1.3); F @(2.4, 1.3); C @(0, 0.65); G @(2.4, 0.65)
D @(0, 0); E @(1.2, 0); H @(2.4, 0)
A -- B; B -- F; A -- C; B -- C; B -- E; B -- G; F -- G; C -- E; E -- G; C -- D; D -- E; E -- H; G -- H
panel: tree
t1 [bag="A B C" label="ABC"] @(0, 1.3); t2 [bag="C D E" label="CDE"] @(0, 0)
t3 [bag="B C E" label="BCE"] @(0.9, 0.65); t4 [bag="B E G" label="BEG"] @(1.9, 0.65)
t5 [bag="B F G" label="BFG"] @(2.8, 1.3); t6 [bag="E G H" label="EGH"] @(2.8, 0)
t1 -- t3; t2 -- t3; t3 -- t4; t4 -- t5; t4 -- t6
```

The lecture also shows a larger cycle with chords, and a triangulated graph with such a
tree of triangles drawn next to it. The definition below makes "small groups arranged as a tree" exact.

## Tree decompositions

::: definition {#def:tree-decomposition title="Tree decomposition" defines="tree decomposition, node coverage, edge coverage, tree property" source="algorithms/05 p32"}
**Tree decomposition** of a graph $G$ is a pair $(T, \{X_t \mid t \in T\})$, where $T$ is a
(rooted) tree and $X_t$, for each $t \in T$, a set of vertices of $G$ satisfying the following
properties:

1. $\bigcup_{t \in T} X_t = V(G)$ (**node coverage**)
2. for each edge $uv \in E(G)$ there exists a node $t \in T$ s.t. $\{u, v\} \subseteq X_t$
   (**edge coverage**)
3. for each vertex $v \in V(G)$ the subgraph of $T$ induced by the nodes $t$ s.t. $v \in X_t$
   is non-empty and connected (**tree property**)
:::

::: intuition
Every node $t$ of the tree $T$ carries a set $X_t$ of vertices of $G$. Every vertex must appear
somewhere, every edge must appear inside one set, and the nodes that hold a given vertex must
form one connected piece of $T$.
:::

Here is the lecture's decomposition of the opening graph. The tree $T$ has six nodes. Each
node shows its set $X_t$: the node cdf holds $X_t = \{c, d, f\}$.

```graph id=a05-td-slide29 widget=figure
caption: The opening graph and the lecture's tree decomposition of it. The root holds c, d, f, and every node shows the vertices of its set.
intent: The drawing of algorithms/05 p29 (repeated on p33) with the lecture's vertex names and sets. npm test checks the three conditions.
layout: fixed
panel: graph G
a @(0.5, 1.4); b @(0, 0.7); c @(1, 0.7); d @(2, 0.7)
e @(0, 0); f @(1, 0); g @(2, 0); h @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
panel: tree T
t1 [bag="c d f" label="cdf"] @(1.5, 1.4); t2 [bag="b c f" label="bcf"] @(0.75, 0.7)
t3 [bag="d f g" label="dfg"] @(2.25, 0.7); t4 [bag="a b c" label="abc"] @(0, 0)
t5 [bag="b e f" label="bef"] @(1.5, 0); t6 [bag="g h" label="gh"] @(2.5, 0)
t1 -- t2; t1 -- t3; t2 -- t4; t2 -- t5; t3 -- t6
```

The next figure draws the same decomposition with the graph itself inside the nodes. Pull $G$
apart along $T$: each circled piece is one set $X_t$ with the edges of $G$ between its vertices.
A vertex that lies in several sets gets one copy in each of them.

```graph id=a05-td-pulled-apart widget=stepper
caption: G pulled apart into the six sets of the decomposition. A dashed link joins two copies of the same vertex in neighbouring nodes of T. Gluing the copies back together gives G.
intent: The decomposition of algorithms/05 p29 with the induced subgraph G[X_t] drawn inside every node. New figure. Vertex v of the set X_ti is ti_v; every piece keeps the shape it has in a05-td-opening. Group hulls are the nodes of T, dashed edges join copies along the edges of T.
layout: fixed
t4_a [label=a] @(0.5, 2.6); t4_b [label=b] @(0, 1.9); t4_c [label=c] @(1, 1.9)
t2_b [label=b] @(0, 0.7); t2_c [label=c] @(1, 0.7); t2_f [label=f] @(1, 0)
t5_b [label=b] @(0, -0.8); t5_e [label=e] @(0, -1.5); t5_f [label=f] @(1, -1.5)
t1_c [label=c] @(2.6, 0.7); t1_d [label=d] @(3.6, 0.7); t1_f [label=f] @(2.6, 0)
t3_d [label=d] @(5.7, 0.7); t3_f [label=f] @(4.7, 0); t3_g [label=g] @(5.7, 0)
t6_g [label=g] @(7.3, 0); t6_h [label=h] @(8.3, 0)
t4_a -- t4_b; t4_a -- t4_c; t4_b -- t4_c
t2_b -- t2_c; t2_c -- t2_f
t5_b -- t5_e; t5_e -- t5_f
t1_c -- t1_d; t1_c -- t1_f; t1_d -- t1_f
t3_d -- t3_f; t3_d -- t3_g; t3_f -- t3_g
t6_g -- t6_h
t1_c -- t2_c [class=dashed]; t1_f -- t2_f [class=dashed]
t1_d -- t3_d [class=dashed]; t1_f -- t3_f [class=dashed]
t2_b -- t4_b [class=dashed]; t2_c -- t4_c [class=dashed]
t2_b -- t5_b [class=dashed]; t2_f -- t5_f [class=dashed]
t3_g -- t6_g [class=dashed]
group t1: t1_c t1_d t1_f
group t2: t2_b t2_c t2_f
group t3: t3_d t3_f t3_g
group t4: t4_a t4_b t4_c
group t5: t5_b t5_e t5_f
group t6: t6_g t6_h
step: Six pieces, one for each node of T. Every vertex and every edge of G is in some piece.
step: Follow f. Its four copies are joined by dashed links, so the nodes that hold f are connected in T.
class highlight: t1_f t2_f t3_f t5_f
class bold: t1_f--t2_f t1_f--t3_f t2_f--t5_f
step: Follow c. Its three copies are joined as well.
unclass highlight: t1_f t2_f t3_f t5_f
unclass bold: t1_f--t2_f t1_f--t3_f t2_f--t5_f
class highlight: t1_c t2_c t4_c
class bold: t1_c--t2_c t2_c--t4_c
```

We check conditions 1 and 2 by hand. Walk through the nodes of $T$ from the root down. At each
node, mark the vertices of its set and the edges of $G$ with both ends in it.

```graph id=a05-td-coverage widget=stepper
caption: Node by node, the sets of the decomposition cover all 8 vertices and all 11 edges of G. Filled vertices are the current set; thick edges are covered so far.
intent: Hand check of node coverage and edge coverage for the decomposition of algorithms/05 p29, nodes in the order cdf, bcf, abc, bef, dfg, gh. New stepper on the lecture's graph.
layout: fixed
a @(0.5, 1.4); b @(0, 0.7); c @(1, 0.7); d @(2, 0.7)
e @(0, 0); f @(1, 0); g @(2, 0); h @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
step: Node cdf covers the edges cd, cf and df.
class highlight: c d f
class bold: c--d c--f d--f
step: Node bcf adds the edge bc. The pair bf is no edge of G.
unclass highlight: d
class highlight: b
class bold: b--c
step: Node abc adds the edges ab and ac.
unclass highlight: f
class highlight: a
class bold: a--b a--c
step: Node bef adds the edges be and ef.
unclass highlight: a c
class highlight: e f
class bold: b--e e--f
step: Node dfg adds the edges dg and fg.
unclass highlight: b e
class highlight: d g
class bold: d--g f--g
step: Node gh adds the last edge gh. All 8 vertices and all 11 edges are covered.
unclass highlight: d f
class highlight: h
class bold: g--h
```

For condition 3 we look at $T$, not at $G$. Fix a vertex $v$ of $G$ and mark the nodes whose
set contains $v$. These nodes must form a connected subtree of $T$.

```graph id=a05-td-tree-property widget=stepper
caption: The tree T of the decomposition. For a fixed vertex, the filled nodes are the nodes whose set contains it.
intent: Hand check of the tree property on the decomposition of algorithms/05 p29, for f and c, then a broken variant (h added to the set abc, relabelled abch) that violates condition 3 and condition 3a. New stepper on the lecture's tree; the nodes carry labels only, so the broken variant is not checked as a decomposition.
layout: fixed
t1 [label="cdf"] @(1.5, 1.4); t2 [label="bcf"] @(0.75, 0.7)
t3 [label="dfg"] @(2.25, 0.7); t4 [label="abc"] @(0, 0)
t5 [label="bef"] @(1.5, 0); t6 [label="gh"] @(2.5, 0)
t1 -- t2; t1 -- t3; t2 -- t4; t2 -- t5; t3 -- t6
mark t4: t4
mark t2: t2
mark t6: t6
step: Vertex f lies in cdf, bcf, bef and dfg: four nodes, connected.
class highlight: t1 t2 t3 t5
class bold: t1--t2 t1--t3 t2--t5
step: Vertex c lies in cdf, bcf and abc: three nodes, connected.
unclass highlight: t3 t5
unclass bold: t1--t3 t2--t5
class highlight: t4
class bold: t2--t4
step: Vertex h lies only in gh: one node, connected.
unclass highlight: t1 t2 t4
unclass bold: t1--t2 t2--t4
class highlight: t6
step: Now break it on purpose: put h into the set of abc, which becomes abch. Vertex h lies in abch and gh, and these two nodes are not connected.
set t4 [label="abch"]
class highlight: t4
class dashed: t2--t4 t1--t2 t1--t3 t3--t6
step: The path between them runs through bcf, cdf and dfg, and none of them contains h.
class rejected: t2 t1 t3
```

The lecture's decomposition has the tree property. The last two steps break it on purpose: we
add $h$ to the set of the node abc, which becomes $\{a, b, c, h\}$. Now two nodes hold $h$,
the changed node [[fig:a05-td-tree-property#t4|abch]] and
[[fig:a05-td-tree-property#t6|gh]]. No node between them on the path of $T$ contains $h$, so
the tree property fails. The lecture states condition 3 in a second way that names exactly
this path.

::: observation {#obs:tree-property-3a title="Condition 3a" source="algorithms/05 p32"}
The last condition can also be stated as:

3a. Let $t_1, t_2, t_3$ be nodes of $T$ such that $t_2$ lies on the (unique) path between
$t_1$ and $t_3$. Then $X_{t_1} \cap X_{t_3} \subseteq X_{t_2}$.
:::

The lecture states this without proof.

::: intuition
A vertex that two nodes share must also lie in every node on the path between them. It cannot
leave the path and come back later.
:::

In the broken example, take $t_1 =$ abch, $t_3 =$ gh and $t_2 =$
[[fig:a05-td-tree-property#t2|bcf]]. The sets of $t_1$ and $t_3$ share $h$, but bcf does not
contain $h$: condition 3a fails too. In the lecture's decomposition, the first
node is abc without $h$. It shares no vertex with gh, so this triple is fine.

::: pitfall
Condition 3 is about the tree $T$, not about $G$. Fix one vertex $v$ of $G$, mark the nodes of
$T$ whose set contains $v$, and check that the marked nodes are connected in $T$. Do this for
every vertex. Also note "non-empty": every vertex must lie in at least one set.
:::

## Check yourself

:::: quiz {#q:a05-td-drop-h}
In the lecture's decomposition, the set of the node gh becomes $\{g\}$. Which conditions of
the definition fail?

- [x] node coverage
- [x] edge coverage
- [x] tree property

::: explanation
No set contains $h$ any more. So the union of the sets misses $h$: node coverage fails. No set
contains both ends of the edge $gh$: edge coverage fails. The nodes whose set contains $h$
induce an empty subgraph of $T$, and condition 3 asks for a non-empty one: the tree property
fails too.
:::
::::

:::: quiz {#q:a05-td-drop-f}
In the lecture's decomposition, the set of the node bef becomes $\{b, e\}$. Which conditions
fail?

- [ ] node coverage
- [x] edge coverage
- [ ] tree property

::: explanation
Every vertex still lies in some set: $f$ is still in cdf, bcf and dfg. The edge $ef$ was
covered only by bef, so edge coverage fails. The nodes holding $f$ are now cdf, bcf and dfg,
still connected; $e$ lies only in bef and $b$ in abc, bcf and bef, both connected. So the tree
property holds.
:::
::::

:::: quiz {#q:a05-td-one-node}
Let $G$ be any graph. The tree $T$ has a single node $t$ with $X_t = V(G)$. Is this a tree
decomposition of $G$?

- [x] Yes, always.
- [ ] Only if $G$ is a tree.
- [ ] Only if $G$ is connected.

::: explanation
The one set is all of $V(G)$, so node coverage holds, and it contains both ends of every edge,
so edge coverage holds. For each vertex $v$ the nodes holding $v$ are just $t$: one node,
non-empty and connected.
:::
::::
