---
title: Tree-width and path-width
course: algorithms
chapter: treewidth
order: 2
lectures: [a05]
goal: Compute the width of a given decomposition, recall the tree-width of the standard graph classes, and relate tree-width to path-width.
needs: [algorithms/treewidth/tree-decompositions]
stage: taught
priority: should
status: reviewed
---

The cycle below has two tree decompositions. One puts all six vertices into a single set. The
other uses four sets of three vertices along a path. Both satisfy the three conditions. Which
one is better, and how do we measure it?

```graph id=a05-tw-opening widget=figure
caption: The cycle on a to f with two tree decompositions. The first has one node that holds all six vertices. The second has four nodes along a path, each holding three vertices.
intent: New example (the lecture has none on slide 34). Same cycle and positions as a05-tw-width. npm test checks the one-node decomposition; the path decomposition is checked by a scratch script.
layout: fixed
panel: cycle G
a @(0, 0.65); b @(0.6, 1.3); c @(1.6, 1.3); d @(2.2, 0.65); e @(1.6, 0); f @(0.6, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- a
panel: one node
t [bag="a b c d e f" label="a-f"] @(0, 0.65)
panel: four nodes
p1 [bag="a b c" label="abc"] @(0, 0.65); p2 [bag="a c d" label="acd"] @(0.8, 0.65)
p3 [bag="a d e" label="ade"] @(1.6, 0.65); p4 [bag="a e f" label="aef"] @(2.4, 0.65)
p1 -- p2; p2 -- p3; p3 -- p4
```

## Width and tree-width

A graph has many different [[def:tree-decomposition|tree decompositions]]. The sets are the
interfaces between the parts of the graph, so we want them small.

::: definition {#def:tree-width title="Width, tree-width" defines="width, tree-width, tw, node, bag" source="algorithms/05 p34"}
**Width** of a tree decomposition $(T, \{X_t\})$ of a graph $G$ is defined as
$$\operatorname{width}(T, \{X_t\}) = \max_{t \in T} |X_t| - 1.$$

**Tree-width** of a graph $G$, $\operatorname{tw}(G)$, is the minimum width of any tree
decomposition of $G$.

Terminology and notation:

- we call the vertices of $T$ **nodes**
- we call the sets $X_t$ **bags**
- we use $k$ to denote the width of a decomposition/tree-width
:::

::: intuition
Find the largest bag and subtract one: that is the width. The tree-width is the smallest width
we can reach over all tree decompositions of the graph.
:::

We compute the width of both decompositions of the opening cycle, bag by bag.

```graph id=a05-tw-width widget=stepper
caption: The bags of the two decompositions of the cycle, one at a time. Filled vertices are the current bag.
intent: Worked example of the width for a05-tw-opening: the one-node decomposition has width 5, the path decomposition width 2. New stepper; same cycle and positions as a05-tw-opening.
layout: fixed
a @(0, 0.65); b @(0.6, 1.3); c @(1.6, 1.3); d @(2.2, 0.65); e @(1.6, 0); f @(0.6, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- a
step: One node: its bag holds all 6 vertices, so the width is 5.
class highlight: a b c d e f
step: Four nodes. Bag abc has 3 vertices and covers the edges ab and bc.
unclass highlight: d e f
class bold: a--b b--c
step: Bag acd has 3 vertices and covers cd.
unclass highlight: b
class highlight: d
class bold: c--d
step: Bag ade has 3 vertices and covers de.
unclass highlight: c
class highlight: e
class bold: d--e
step: Bag aef has 3 vertices and covers ef and fa. The largest bag has 3 vertices: width 2.
unclass highlight: d
class highlight: f
class bold: e--f f--a
```

Pull the cycle apart along these four nodes, with one copy of a vertex in every bag that holds it.
Now we can see how a cycle fits on a path.

```graph id=a05-tw-apart widget=stepper
caption: The cycle pulled apart into the bags abc, acd, ade and aef. Dashed links join the copies of the same vertex in neighbouring nodes.
intent: New figure, the path decomposition of a05-tw-opening in the style of a05-td-pulled-apart. Vertex v of the bag of pi is pi_v.
layout: fixed
p1_a [label=a] @(0.5, 0); p1_b [label=b] @(0, 1); p1_c [label=c] @(1, 1)
p2_a [label=a] @(2.7, 0); p2_c [label=c] @(2.2, 1); p2_d [label=d] @(3.2, 1)
p3_a [label=a] @(4.9, 0); p3_d [label=d] @(4.4, 1); p3_e [label=e] @(5.4, 1)
p4_a [label=a] @(7.1, 0); p4_e [label=e] @(6.6, 1); p4_f [label=f] @(7.6, 1)
p1_a -- p1_b; p1_b -- p1_c; p2_c -- p2_d; p3_d -- p3_e; p4_e -- p4_f; p4_a -- p4_f
p1_a -- p2_a [class=dashed]; p1_c -- p2_c [class=dashed]
p2_a -- p3_a [class=dashed]; p2_d -- p3_d [class=dashed]
p3_a -- p4_a [class=dashed]; p3_e -- p4_e [class=dashed]
group p1: p1_a p1_b p1_c
group p2: p2_a p2_c p2_d
group p3: p3_a p3_d p3_e
group p4: p4_a p4_e p4_f
step: Four pieces with 3 vertices each, so the width is 2. Each of the 6 edges of the cycle is in one piece.
step: The edge ab is in the first piece and the edge fa is in the last one. So a must also lie in both pieces between them.
class highlight: p1_a p2_a p3_a p4_a
class bold: p1_a--p1_b p4_a--p4_f p1_a--p2_a p2_a--p3_a p3_a--p4_a
step: The other vertices need no long chain: c, d and e lie in two neighbouring pieces, b and f in one.
unclass highlight: p1_a p2_a p3_a p4_a
unclass bold: p1_a--p1_b p4_a--p4_f p1_a--p2_a p2_a--p3_a p3_a--p4_a
class highlight: p1_c p2_c p2_d p3_d p3_e p4_e
class bold: p1_c--p2_c p2_d--p3_d p3_e--p4_e
```

So the path of four nodes is better: width 2 against width 5.

::: pitfall
One decomposition of width 2 shows only that the tree-width is at most 2. To know that it is
exactly 2, we must also know that no decomposition of width 1 exists.
:::

## Tree-width of some graph classes

::: observation {#obs:tree-width-of-classes title="Tree-width of some graph classes" source="algorithms/05 p35"}
- $\operatorname{tw}(G) = 0$ if and only if $E(G) = \emptyset$.
- Trees and forests with at least one edge: tree-width 1. This is an exact characterization: the graphs of
  tree-width at most 1 are exactly the forests. (That is the reason for "$-1$" in the
  definition.)
- Series-parallel graphs: tree-width $\le 2$.
- $K_n$ (clique of size $n$): tree-width $n - 1$.
- $C_n$ (a cycle on $n$ vertices): tree-width 2.
- Control-flow graphs of
  - Algol/Pascal programs: $\le 3$,
  - Modula-2 programs (+ break, multiple returns): $\le 5$,
  - C programs (+ continue): $\le 6$, if goto-free.
:::

<!-- REVIEW: "(non-empty) trees, forests: 1" read as "with at least one edge"; a single vertex has tree-width 0 by the first line. -->

The lecture states this without proof.

::: intuition
No edges: bags of one vertex suffice. Forests: bags of two, one per edge (and one bag for each isolated vertex). Cycles need three.
A clique needs one bag with all its vertices.
:::

Why "$-1$"? An edge must lie inside some bag, so a graph with an edge needs a bag of at least
two vertices. A tree needs no more: take one bag per edge. The "$-1$" turns this 2 into
tree-width 1. Here is the construction on a small tree.

```graph id=a05-tw-spider widget=figure
caption: A tree G and a tree decomposition of width 1. Each bag is one edge of G. The three bags with s are connected in T.
intent: New example for the forests line of algorithms/05 p35. The same tree returns in the quiz q:a05-tw-spider-pw. npm test checks the decomposition and its width.
layout: fixed
panel: tree G
s @(1.5, 1.3); a @(0.75, 0.65); b @(0, 0); c @(1.5, 0.65); d @(1.5, 0); e @(2.25, 0.65); f @(3, 0)
s -- a; a -- b; s -- c; c -- d; s -- e; e -- f
panel: decomposition T
n1 [bag="s c" label="sc"] @(1.5, 1.3); n2 [bag="s a" label="sa"] @(0.75, 0.65)
n3 [bag="a b" label="ab"] @(0, 0); n4 [bag="c d" label="cd"] @(1.5, 0.65)
n5 [bag="s e" label="se"] @(2.25, 0.65); n6 [bag="e f" label="ef"] @(3, 0)
n1 -- n2; n2 -- n3; n1 -- n4; n1 -- n5; n5 -- n6
```

Slide 30 of the lecture shows the control-flow graph
of a short structured program: one vertex per statement (in, loop, if, then, exit, fi, pool,
out), and arcs to the statements that can run next. Slide 31 shows a Java method with `while`,
`if`, `continue` and `break`, next to a tree decomposition of its control-flow graph. Every
bag there holds only a few statements.

## Path decompositions

What if we ask the tree $T$ to be a path? The four-node decomposition of the opening cycle is
already of this kind.

::: definition {#def:path-decomposition title="Path decomposition, path-width" defines="path decomposition, path-width, pw" source="algorithms/05 p56"}
**Path decomposition** is a tree decomposition $(T, \{X_t\})$ such that $T$ is a path.

**Path-width** of a graph, $\operatorname{pw}(G)$, is the minimum width of any path
decomposition of $G$.
:::

::: intuition
The same definition with one extra demand: the bags hang on a path, not on a branching tree.
The path-width is the smallest width we can reach that way.
:::

::: observation {#obs:tw-at-most-pw title="Tree-width at most path-width" source="algorithms/05 p56"}
Basic property: $\operatorname{tw}(G) \le \operatorname{pw}(G)$.
:::

The lecture states this without proof.

::: intuition
Every path is a tree. So every path decomposition is also a tree decomposition, and the
minimum over all tree decompositions can only be smaller or equal.
:::

The inequality can be strict. The tree $G$ above has tree-width 1, and here is a path
decomposition of it of width 2. The last quiz shows that width 1 is not possible.

```graph id=a05-tw-spider-path widget=figure
caption: The tree G of the earlier figure and a path decomposition of width 2. Only the bag scd has three vertices.
intent: New example for tw ≤ pw of algorithms/05 p56, on the tree of a05-tw-spider: tree-width 1, path-width 2 (brute force in a scratch script). npm test checks the decomposition and its width.
layout: fixed
panel: tree G
s @(1.5, 1.3); a @(0.75, 0.65); b @(0, 0); c @(1.5, 0.65); d @(1.5, 0); e @(2.25, 0.65); f @(3, 0)
s -- a; a -- b; s -- c; c -- d; s -- e; e -- f
panel: path decomposition
y1 [bag="a b" label="ab"] @(0, 0.65); y2 [bag="s a" label="sa"] @(0.75, 0.65)
y3 [bag="s c d" label="scd"] @(1.5, 0.65); y4 [bag="s e" label="se"] @(2.25, 0.65)
y5 [bag="e f" label="ef"] @(3, 0.65)
y1 -- y2; y2 -- y3; y3 -- y4; y4 -- y5
```

The lecture adds that the dynamic programming approach of the following pages is even simpler
for path decompositions.

A caterpillar is a tree that becomes a path when we delete all its leaves. Its path-width is
1: walk along the central path and put one bag per edge.

```graph id=a05-tw-caterpillar widget=figure
caption: A caterpillar with central path p, q, r, and a path decomposition of width 1. The bags follow the central path from left to right.
intent: New example for the caterpillar line of algorithms/05 p56. npm test checks the decomposition and its width.
layout: fixed
panel: caterpillar G
a @(0, 0); p @(0.6, 1.3); b @(1.1, 0); c @(1.7, 0); q @(1.4, 1.3); r @(2.4, 1.3); d @(3, 0)
p -- a; p -- q; q -- b; q -- c; q -- r; r -- d
panel: path decomposition T
x1 [bag="p a" label="pa"] @(0, 0.65); x2 [bag="p q" label="pq"] @(0.6, 0.65)
x3 [bag="q b" label="qb"] @(1.2, 0.65); x4 [bag="q c" label="qc"] @(1.8, 0.65)
x5 [bag="q r" label="qr"] @(2.4, 0.65); x6 [bag="r d" label="rd"] @(3, 0.65)
x1 -- x2; x2 -- x3; x3 -- x4; x4 -- x5; x5 -- x6
```

::: observation {#obs:path-width-facts title="Path-width: width 1 and complexity" source="algorithms/05 p56"}
- Graphs of path-width 1: caterpillar trees. More precisely, the connected graphs of path-width
  1 are exactly the caterpillar trees with at least one edge.
- Computing path-width is NP-complete.
:::

<!-- REVIEW: the slide says "graphs of path-width 1: caterpillar trees"; a disjoint union of two caterpillars also has path-width 1, so the statement is restricted to connected graphs. -->

The lecture states this without proof.

::: intuition
A caterpillar's bags can follow its central path, one edge per bag. A tree with a longer side
branch, like the one in the quiz below, cannot be laid out along a path in this way.
:::

## Check yourself

:::: quiz {#q:a05-tw-width-td}
The decomposition of the a–h graph on the previous page has the bags cdf, bcf, dfg, abc, bef
and gh. What is its width?

- [x] 2
- [ ] 3
- [ ] 5

::: explanation
The largest bag has 3 vertices, so the width is $3 - 1 = 2$. This shows that the tree-width of
the graph is at most 2. It does not show that it equals 2.
:::
::::

:::: quiz {#q:a05-tw-values}
Which statements hold by the lecture's list of graph classes?

- [x] $\operatorname{tw}(K_4) = 3$
- [x] $\operatorname{tw}(C_{10}) = 2$
- [ ] A tree on 10 vertices has tree-width 9.
- [x] A graph of tree-width 0 has no edges.

::: explanation
A clique $K_n$ has tree-width $n - 1$, so $K_4$ has 3. Every cycle has tree-width 2, however
long. A tree with an edge has tree-width 1, whatever its number of vertices. And tree-width 0
holds exactly for the graphs without edges.
:::
::::

:::: quiz {#q:a05-tw-spider-pw}
Take the tree $G$ of the figure with the decomposition of width 1 (centre $s$ and three legs of
two edges each). Which statements are true?

- [x] $\operatorname{tw}(G) = 1$
- [ ] $\operatorname{pw}(G) = 1$
- [x] $\operatorname{pw}(G) \ge 2$

::: explanation
$G$ is a tree with an edge, so its tree-width is 1. Delete its leaves $b$, $d$, $f$: what
remains is $s$ with three neighbours $a$, $c$, $e$, which is not a path. So $G$ is not a
caterpillar, and as $G$ is connected its path-width is not 1. Since
$\operatorname{pw}(G) \ge \operatorname{tw}(G) = 1$, the path-width is at least 2.
:::
::::
