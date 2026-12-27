---
title: Simple and nice tree decompositions
course: algorithms
chapter: treewidth
order: 5
lectures: [a05]
goal: Make a tree decomposition simple by contractions, name the four node types of a nice one, and prove the conversion with its bounds.
needs: [algorithms/treewidth/tree-decompositions, algorithms/treewidth/tree-width]
stage: taught
priority: should
status: reviewed
long: true
---

This tree decomposition of the a–h graph has 8 nodes. Two of them, cf and f, hold nothing that
the node cdf does not hold already. Can we remove them, and how many nodes do we need at most?

```graph id=a05-ntd-opening widget=figure
caption: The a–h graph and a tree decomposition with 8 nodes. The bags of the two marked nodes cf and f lie inside the bag cdf.
intent: The graph of algorithms/05 p29. The tree is the lecture's decomposition with two new redundant nodes, cf and f. Same positions as a05-ntd-contract. New figure; the lecture has none on p38.
layout: fixed
panel: graph G
a @(0.5, 1.4); b @(0, 0.7); c @(1, 0.7); d @(2, 0.7)
e @(0, 0); f @(1, 0); g @(2, 0); h @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
panel: tree T
t1 [bag="c d f" label="cdf"] @(1.9, 1.6); x [bag="c f" label="cf"] @(1.1, 1.1); y [bag="f" label="f"] @(1.9, 0.7)
t2 [bag="b c f" label="bcf"] @(0.7, 0.55); t3 [bag="d f g" label="dfg"] @(2.7, 0.9)
t4 [bag="a b c" label="abc"] @(0, 0); t5 [bag="b e f" label="bef"] @(1.3, 0); t6 [bag="g h" label="gh"] @(3, 0.1)
t1 -- x; x -- t2; x -- y; t1 -- t3; t2 -- t4; t2 -- t5; t3 -- t6
class highlight: x y
```

## Simple decompositions

A [[def:tree-decomposition|tree decomposition]] without such useless bags is called simple.

::: definition {#def:simple-tree-decomposition title="Simple tree decomposition" defines="simple tree decomposition" source="algorithms/05 p38"}
A tree decomposition $(T, \{X_t\})$ is called **simple**, if for all distinct $s, t \in V(T)$ we
have $X_s \nsubseteq X_t$ and $X_t \nsubseteq X_s$.
:::

::: intuition
No bag lies inside another bag. So every bag holds something that a given other bag misses.
:::

```graph id=a05-ntd-simple widget=figure
caption: Two tree decompositions of the a–h graph. The first is simple. In the second, the marked bag df lies inside the bag cdf, so it is not simple.
intent: Example and non-example for the definition of algorithms/05 p38. The first tree is the lecture's decomposition of p29, the second has one extra node df. New figure.
layout: fixed
panel: simple
t1 [label="cdf"] @(1.5, 1.4); t2 [label="bcf"] @(0.75, 0.7); t3 [label="dfg"] @(2.25, 0.7)
t4 [label="abc"] @(0, 0); t5 [label="bef"] @(1.5, 0); t6 [label="gh"] @(2.5, 0)
t1 -- t2; t1 -- t3; t2 -- t4; t2 -- t5; t3 -- t6
panel: not simple
t1 [label="cdf"] @(1.5, 1.4); t2 [label="bcf"] @(0.75, 0.7); z [label="df" class=highlight] @(2.1, 0.95)
t3 [label="dfg"] @(2.7, 0.5); t4 [label="abc"] @(0, 0); t5 [label="bef"] @(1.5, 0); t6 [label="gh"] @(3.2, 0)
t1 -- t2; t1 -- z; z -- t3; t2 -- t4; t2 -- t5; t3 -- t6
```

::: lemma {#lem:simple-td-size title="Size of a simple tree decomposition" source="algorithms/05 p38"}
Let $(T, \{X_t\})$ be a simple tree decomposition of $G$. Then $|V(T)| \le |V(G)|$.
:::

::: intuition
Cut off a leaf of the tree. Its bag has a vertex that no other bag has. So every node that we
cut off costs the graph at least one vertex.
:::

The proof is an **induction** on the number of nodes: we remove one leaf of $T$.

:::: walkthrough {for=lem:simple-td-size}
```graph id=a05-ntd-size widget=stepper
caption: The lecture's simple decomposition of the a–h graph. We cut off the leaf abc.
intent: New figure for "a simple induction" of algorithms/05 p38; the decomposition of p29.
layout: fixed
t1 [label="cdf"] @(1.5, 1.4); t2 [label="bcf"] @(0.75, 0.7); t3 [label="dfg"] @(2.25, 0.7)
t4 [label="abc"] @(0, 0); t5 [label="bef"] @(1.5, 0); t6 [label="gh"] @(2.5, 0)
t1 -- t2; t1 -- t3; t2 -- t4; t2 -- t5; t3 -- t6
mark leaf: t4
mark s: t2
step: A tree with one node.
class muted: t2 t3 t4 t5 t6 t1--t2 t1--t3 t2--t4 t2--t5 t3--t6
class highlight: t1
step: A leaf abc and its neighbour bcf.
unclass muted: t2 t3 t4 t5 t6 t1--t2 t1--t3 t2--t4 t2--t5 t3--t6
unclass highlight: t1
class highlight: t4
class frontier: t2
class bold: t2--t4
step: The vertex a lies only in the leaf.
class muted: t1 t3 t5 t6 t1--t2 t1--t3 t2--t5 t3--t6
step: Remove the leaf from T and a from G.
unclass muted: t1 t3 t5 t6 t1--t2 t1--t3 t2--t5 t3--t6
unclass frontier: t2
remove t4
step: The induction hypothesis holds for the rest.
class color1: t1 t2 t3 t5 t6
```

::: step
One node: the graph has at least one vertex, so the bound holds.
:::

::: step
Otherwise take a [[fig:a05-ntd-size#leaf|leaf $\ell$]] with [[fig:a05-ntd-size#s|neighbour $s$]].
Here we use that $T$ is simple: the bag of $\ell$ does not lie inside the bag of $s$. So the set
$W$ of vertices in $X_{\ell}$ but not in $X_s$ is not empty. Here $W$ holds only $a$.
:::

::: step
A vertex of $W$ lies in no other bag. Every path from $\ell$ to another node runs through $s$, and
by the tree property $s$ would hold the vertex too.
:::

::: step
Remove $\ell$ from $T$ and $W$ from $G$. The other bags stay as they are, so none lies inside
another. They still cover what is left: the rest of $X_{\ell}$ lies in $X_s$. The smaller graph
still has a vertex: if $X_s$ were empty, it would lie inside $X_{\ell}$.
:::

::: step
The smaller tree has one node less, and the smaller graph has at least one vertex less. The
induction hypothesis holds for them, so the bound holds for $T$ and $G$. Here: 6 nodes, 8 vertices.
:::
::::

::: proof {for=lem:simple-td-size}
Induction on $|V(T)|$, for graphs with at least one vertex. If $|V(T)| = 1$, then
$|V(T)| = 1 \le |V(G)|$.

Let $|V(T)| \ge 2$. Let $\ell$ be a leaf of $T$ (a node with exactly one neighbour), $s$ its
neighbour, and $W = X_\ell \setminus X_s$. The decomposition is simple, so
$X_\ell \nsubseteq X_s$ and $W \ne \emptyset$. A vertex $w \in W$ lies in no bag other than
$X_\ell$: the path from $\ell$ to another node with $w$ in its bag contains $s$, so the tree
property would give $w \in X_s$.

Delete the node $\ell$ from $T$ and the set $W$ from $G$. The other bags do not change, so still no
bag lies inside another one. They form a tree decomposition of $G \setminus W$:

- every vertex and every edge of $G \setminus W$ that $X_\ell$ covers is covered by $X_s$, since
  $X_\ell \setminus W \subseteq X_s$
- deleting a leaf does not disconnect the nodes whose bags contain a given vertex

The graph $G \setminus W$ has a vertex: $X_s \ne \emptyset$, as otherwise $X_s \subseteq X_\ell$. By
the induction hypothesis $|V(T)| - 1 \le |V(G)| - |W| \le |V(G)| - 1$.
:::

<!-- REVIEW: algorithms/05 p38 says only "E.g. by a simple induction"; this is that induction written out. The graph must have a vertex (a tree has at least one node). -->

## Making a decomposition simple

::: theorem {#thm:simple-td-polynomial title="Computing a simple tree decomposition" source="algorithms/05 p38"}
Given a tree decomposition of $G$, we can, in polynomial time, compute a simple tree
decomposition of $G$ of the same width.
:::

::: intuition
If a bag lies inside the bag of a neighbour, glue the two nodes together and keep the larger
bag. Repeat until nothing can be glued.
:::

The proof **contracts edges of $T$** one by one. The figure does it on the opening tree.

:::: walkthrough {for=thm:simple-td-polynomial}
```graph id=a05-ntd-contract widget=stepper
caption: Two contractions turn the opening tree with 8 nodes into the lecture's simple decomposition with 6 nodes.
intent: The contraction proof of algorithms/05 p38 on the tree of a05-ntd-opening. New figure; the lecture has none.
layout: fixed
t1 [label="cdf"] @(1.9, 1.6); x [label="cf"] @(1.1, 1.1); y [label="f"] @(1.9, 0.7)
t2 [label="bcf"] @(0.7, 0.55); t3 [label="dfg"] @(2.7, 0.9)
t4 [label="abc"] @(0, 0); t5 [label="bef"] @(1.3, 0); t6 [label="gh"] @(3, 0.1)
t1 -- x; x -- t2 [id=xb]; x -- y [id=xy]; t1 -- t3; t2 -- t4; t2 -- t5; t3 -- t6
mark s: x
mark t: t1
mark f: y
mark far: t4
mark other: t3
mark next: t2
step: The bag cf lies inside the neighbouring bag cdf.
class highlight: x
class frontier: t1
class bold: t1--x
step: Contract the edge and keep the bag cdf.
merge x t1 -> t1
step: The nodes that hold c are still connected.
unclass frontier: t1
class color1: t1 t2 t4
step: The bag f lies inside cdf. Contract again: 6 nodes are left.
unclass color1: t1 t2 t4
merge y t1 -> t1
class frontier: t1
step: No nested neighbours are left. Could two distant bags be nested?
unclass frontier: t1
class highlight: t4 t3
class frontier: t2
class bold: t2--t4 @xb t1--t3
```

::: step
Look for an edge of $T$ between [[fig:a05-ntd-contract#s|$s$]] and [[fig:a05-ntd-contract#t|$t$]]
with the bag of $s$ inside the bag of $t$. Here: cf inside cdf.
:::

::: step
Contract this edge. The new node gets the larger bag $X_t$. Only $X_s$ disappears, and $X_t$ holds
all its vertices. So every vertex and every edge of $G$ is still covered, and the width stays the
same.
:::

::: step
The tree property holds too. The nodes with a given vertex were connected, and contracting an edge
keeps them connected. Check $c$: cdf, bcf, abc.
:::

::: step
Repeat: [[fig:a05-ntd-contract#f|the bag f]] lies inside cdf. Each contraction removes a node, so
there are fewer rounds than nodes. One round compares the two bags of every edge. This is
polynomial.
:::

::: step
At the end no edge has nested bags. Suppose [[fig:a05-ntd-contract#far|some $X_s$]] still lay
inside [[fig:a05-ntd-contract#other|a distant $X_t$]]. By
[[obs:tree-property-3a|condition 3a]] it would lie inside the bag of
[[fig:a05-ntd-contract#next|the next node $s'$]] on the path. Then the edge $s s'$ could be contracted.
Contradiction, so the decomposition is simple.
:::
::::

::: proof {for=thm:simple-td-polynomial}
By iteratively contracting edges $(s, t) \in E(T)$ such that $X_s \subseteq X_t$. The new node gets
the bag $X_t$. After one contraction we have a tree decomposition of $G$ of the same width:

- node coverage and edge coverage: only the bag $X_s$ disappears, and $X_s \subseteq X_t$
- tree property: the new node contains $v$ if and only if $s$ or $t$ did, and contracting an edge
  keeps a connected subgraph of $T$ connected
- width: $X_t$ stays and $|X_s| \le |X_t|$, so the maximum size of a bag does not change

Each contraction removes one node, so there are at most $|V(T)| - 1$ of them. To find the next
edge we compare the two bags of each edge of $T$. So the time is polynomial.

When no such edge is left, the decomposition is simple. Suppose that $X_s \subseteq X_t$ for
distinct $s, t \in V(T)$, and let $s'$ be the neighbour of $s$ on the $s$–$t$ path in $T$ (possibly
$s' = t$). By [[obs:tree-property-3a|condition 3a]], $X_s = X_s \cap X_t \subseteq X_{s'}$. So the
edge $(s, s')$ could still be contracted, a contradiction.
:::

<!-- REVIEW: the slide says "contracting edges (s, t) (or s-t paths in T) such that X_s ⊆ X_t". The last paragraph shows that edges suffice: nested bags anywhere give nested bags on an edge. -->

## Nice decompositions

A simple decomposition has few nodes, but neighbouring bags can differ a lot. A nice
decomposition is the opposite: more nodes, and at most one vertex changes along an edge.

::: definition {#def:nice-tree-decomposition title="Nice tree decomposition" defines="nice tree decomposition, Leaf node, Introduce node, Forget node, Join node" source="algorithms/05 p43"}
A tree decomposition $(T, \{X_t\})$ is **nice** if every node $t \in T$ has one of the following
four types:

- **Leaf**: no children, $|X_t| = 1$
- **Introduce**: one child $t'$, $X_t = X_{t'} \cup \{v\}$ for some $v \notin X_{t'}$
- **Forget**: one child $t'$, $X_t = X_{t'} \setminus \{v\}$ for some $v \in X_{t'}$
- **Join**: two children $t_1, t_2$, $X_t = X_{t_1} = X_{t_2}$
:::

::: intuition
Walk from the leaves to the root. We start with one vertex. Then each node adds one vertex,
drops one vertex, or joins two branches that hold the same bag.
:::

```graph id=a05-ntd-types widget=figure
caption: The four node types. The upper node is the node t, the lower nodes are its children. In the second and third panel the vertex that changes is v.
intent: The drawing of algorithms/05 p43 with the lecture's bags (the slide prints v in red in the second and third tree).
layout: fixed
panel: Leaf
t [label="v"] @(0, 1)
panel: Introduce
t [label="uvw"] @(0, 1); c [label="uw"] @(0, 0)
t -- c
panel: Forget
t [label="uw"] @(0, 1); c [label="uvw"] @(0, 0)
t -- c
panel: Join
t [label="uvw"] @(0.6, 1); c1 [label="uvw"] @(0, 0); c2 [label="uvw"] @(1.2, 0)
t -- c1; t -- c2
```

The next figure draws the same four types with the vertices inside the bags. Dashed links join the
copies of the same vertex.

```graph id=a05-ntd-types-apart widget=figure
caption: The four node types with their vertices. The raised piece is the node t, the lower pieces are its children. The filled vertex v is the one that appears or disappears. A Join node only glues equal copies together. The edges uv and vw are an example.
intent: New figure, the types of algorithms/05 p43 in the style of a05-td-pulled-apart, with the lecture's bags. The edges uv and vw are added so that the pieces look like parts of a graph.
layout: fixed
panel: Leaf
t_v [label=v class=highlight] @(0, 1.4)
group t: t_v
panel: Introduce
t_u [label=u] @(1.2, 2.1); t_v [label=v class=highlight] @(1.2, 1.4); t_w [label=w] @(1.2, 0.7)
c_u [label=u] @(0, 1.4); c_w [label=w] @(0, 0)
t_u -- t_v; t_v -- t_w
t_u -- c_u [class=dashed]; t_w -- c_w [class=dashed]
group t: t_u t_v t_w
group c: c_u c_w
panel: Forget
t_u [label=u] @(1.2, 2.1); t_w [label=w] @(1.2, 0.7)
c_u [label=u] @(0, 1.4); c_v [label=v class=highlight] @(0, 0.7); c_w [label=w] @(0, 0)
c_u -- c_v; c_v -- c_w
t_u -- c_u [class=dashed]; t_w -- c_w [class=dashed]
group t: t_u t_w
group c: c_u c_v c_w
panel: Join
t_u [label=u] @(1.2, 2.1); t_v [label=v] @(1.2, 1.4); t_w [label=w] @(1.2, 0.7)
c1_u [label=u] @(0, 1.4); c1_v [label=v] @(0, 0.7); c1_w [label=w] @(0, 0)
c2_u [label=u] @(2.4, 1.4); c2_v [label=v] @(2.4, 0.7); c2_w [label=w] @(2.4, 0)
t_u -- t_v; t_v -- t_w; c1_u -- c1_v; c1_v -- c1_w; c2_u -- c2_v; c2_v -- c2_w
t_u -- c1_u [class=dashed]; t_v -- c1_v [class=dashed]; t_w -- c1_w [class=dashed]
t_u -- c2_u [class=dashed]; t_v -- c2_v [class=dashed]; t_w -- c2_w [class=dashed]
group t: t_u t_v t_w
group c1: c1_u c1_v c1_w
group c2: c2_u c2_v c2_w
```

Here is a nice decomposition of the path with the edges $ab$ and $bc$. It uses all four types.

```graph id=a05-ntd-path widget=stepper
caption: A decomposition of the path a, b, c, read from the leaves to the root. Filled nodes are the ones the step talks about.
intent: New worked example for the four types of algorithms/05 p43 on a path with 3 vertices.
layout: fixed
r [label="b"] @(1.5, 1.8); l3 [label="b"] @(0.9, 1.35); r3 [label="b"] @(2.1, 1.35)
l2 [label="ab"] @(0.6, 0.7); r2 [label="bc"] @(2.4, 0.7); l1 [label="a"] @(0.3, 0); r1 [label="c"] @(2.7, 0)
r -- l3; r -- r3; l3 -- l2; l2 -- l1; r3 -- r2; r2 -- r1
step: Leaf nodes: one vertex each.
class highlight: l1 r1
step: Introduce nodes: both add b to the bag of their child.
unclass highlight: l1 r1
class highlight: l2 r2
step: Forget nodes: one drops a, the other drops c.
unclass highlight: l2 r2
class highlight: l3 r3
step: Join node: both children hold the same bag as the root.
unclass highlight: l3 r3
class highlight: r
class bold: r--l3 r--r3
```

::: pitfall
Read the types from the child up to the parent. A node whose bag is larger than the bag of its
child is an Introduce node, also when we walk down the tree.
:::

## From any decomposition to a nice one

What if we have a decomposition that is not nice?

::: lemma {#lem:nice-td-conversion title="Obtaining a nice tree decomposition" source="algorithms/05 p49, p52, p54"}
A tree decomposition of $G$ of width $k$ and $O(n)$ nodes can be turned into a nice tree
decomposition of width $k$ and $O(k \cdot n)$ nodes in time $O(k^2 \cdot n)$.
:::

::: intuition
Copy bags until no node has more than two children. Then fill every edge with intermediate bags,
so that only one vertex changes at a time. A bag has at most $k+1$ vertices, so an edge needs
at most $2k+1$ new nodes.
:::

The proof is a **construction in five stages**. We use the lecture's tree, now rooted at bcf. The
stages need a simple decomposition, so we **prepare** the tree first.

:::: walkthrough {for=lem:nice-td-conversion}
```graph id=a05-ntd-prepare widget=stepper
caption: The lecture's tree rooted at bcf, with one extra node dg between dfg and gh.
intent: The assumption "the input tree decomposition is simple" of algorithms/05 p52, and why one test per edge is enough. New figure; the lecture has none.
layout: fixed
t [label="bcf"] @(1, 1.4); a [label="abc"] @(0, 0.7); b [label="bef"] @(1, 0.5); c [label="cdf"] @(1.9, 1.1)
y [label="dfg"] @(2.5, 0.6); x [label="dg"] @(3.1, 0.1); z [label="gh"] @(3.8, 0.1)
t -- a; t -- b; t -- c; c -- y; x -- y; x -- z [id=xz]
mark x: x
mark y: y
mark u: z
step: dg lies inside dfg. The bags dg and gh are not nested.
class highlight: x
class frontier: y
step: After the contraction, dfg and gh are not nested either.
merge x y -> y
class highlight: z
class bold: @xz
step: Every edge is tested. No two bags are nested.
unclass highlight: z
unclass frontier: y
unclass bold: @xz
class color1: t a b c y z
```

::: step
Test every edge: are its two bags nested? If so, contract it. Let the bag of
[[fig:a05-ntd-prepare#x|$x$]] lie inside the bag of [[fig:a05-ntd-prepare#y|$y$]], and let the edge
from $x$ to [[fig:a05-ntd-prepare#u|$u$]] be tested already: not nested. Contraction turns it into an
edge from $y$ to $u$.
:::

::: step
Must we test it again? No. If $X_y$ lay inside $X_u$, so would $X_x$. If $X_u$ lay inside $X_y$,
then by condition 3a it would lie inside $X_x$, because $x$ was between $u$ and $y$. Both
contradict the first test.
:::

::: step
So one test per edge is enough, and each takes $O(k)$: this fits into the time bound. Now the
decomposition is simple, and by [[lem:simple-td-size|the size lemma]] $T$ has at most $n$ nodes.
:::
::::

Stages 1 and 2 **remove the larger branchings**. The root has three children.

:::: walkthrough {for=lem:nice-td-conversion}
```graph id=a05-ntd-branching widget=stepper
caption: Stages 1 and 2 at the root bcf with the children abc, bef and cdf. The nodes below cdf are left out.
intent: Stages 1 and 2 of algorithms/05 p53 on the decomposition of p29, rooted at bcf. New figure; the lecture has none.
layout: fixed
t [label="bcf"] @(1, 2); t1 [label="abc"] @(0.2, 0.7); t2 [label="bef"] @(1.2, 0); t3 [label="cdf"] @(2.6, 0)
t -- t1; t -- t2; t -- t3
mark t: t
mark t1: t1
step: Every bag holds something that its neighbours miss.
class color1: t t1 t2 t3
step: Stage 1. The copy of t takes over the children bef and cdf.
unclass color1: t t1 t2 t3
remove t--t2
remove t--t3
u [label="bcf" class=highlight] @(1.9, 1.35)
t -- u; u -- t2; u -- t3
mark copy: u
step: The nodes that hold f are still connected.
unclass highlight: u
class color1: t u t2 t3
class bold: t--u u--t2 u--t3
step: Stage 2. A copy goes above every child with a different bag.
unclass color1: t u t2 t3
unclass bold: t--u
remove t--t1
remove u--t2
remove u--t3
c1 [label="bcf" class=highlight] @(0.2, 1.35); c2 [label="bcf" class=highlight] @(1.2, 0.7); c3 [label="bcf" class=highlight] @(2.6, 0.7)
t -- c1; c1 -- t1; u -- c2; c2 -- t2; u -- c3; c3 -- t3
mark copies: c1 c2 c3
mark joins: t u
```

::: step
After the preparation no two bags are nested. But the root has three children, and a nice
decomposition allows at most two.
:::

::: step
Stage 1. Let [[fig:a05-ntd-branching#t|$t$]] have more than two children. Create
[[fig:a05-ntd-branching#copy|a copy $t'$]] with the same bag. Now $t$ keeps $t_1$ and gets $t'$,
and $t'$ takes the other children. Repeat with $t'$ while it has too many.
:::

::: step
The tree property survives. A vertex in the bag of $t$ lies in the copy next to it as well: check
$f$. The nodes of any other vertex lie all below one child or all outside the subtree of $t$, and
the subtree of a child moves as a whole.
:::

::: step
Stage 2. Let a node have two children. Above each child with a different bag we insert
[[fig:a05-ntd-branching#copies|a copy of the parent]]. Now
[[fig:a05-ntd-branching#joins|every node with two children]] is a Join node. A vertex in both ends
of an edge is also in the copy between them.
:::
::::

Stages 3 to 5 insert the **intermediate bags**. We follow one branch of the same tree: cdf, dfg, gh.

:::: walkthrough {for=lem:nice-td-conversion}
```graph id=a05-ntd-stages widget=stepper
caption: Stages 3 to 5 on the branch cdf, dfg, gh. The parent is always on the left.
intent: Stages 3 to 5 of algorithms/05 p53 on one branch of the decomposition of p29. New figure; the lecture has none.
layout: fixed
p [label="cdf"] @(0, 0); q [label="dfg"] @(1.2, 0); z [label="gh"] @(3, 0)
p -- q; q -- z
step: Stage 3. The intersections df and g go between the bags.
remove p--q
remove q--z
i [label="df" class=highlight] @(0.6, 0); j [label="g" class=highlight] @(2.4, 0)
p -- i; i -- q; q -- j; j -- z
mark i: i
mark j: j
step: The nodes that hold g are still connected.
unclass highlight: i j
class color1: q j z
step: Stage 4. From dfg to g two vertices vanish, so fg goes between.
unclass color1: q j z
remove q--j
m [label="fg" class=highlight] @(1.8, 0)
q -- m; m -- j
mark m: m
step: Stage 5. Below the leaf gh we hang h.
unclass highlight: m
h [label="h" class=highlight] @(3.6, 0)
z -- h
mark h: h
step: Filled: the Introduce nodes. Dashed: the Forget nodes. At the right end: a Leaf node.
unclass highlight: h
class color1: p q m z
class frontier: i j
```

::: step
Stage 3. Take an edge where neither bag lies inside the other. Put the intersection of the two
bags between them: [[fig:a05-ntd-stages#i|df]] and [[fig:a05-ntd-stages#j|g]]. Now the bags of
every edge are nested.
:::

::: step
The tree property survives. A vertex in both ends of the edge lies in the intersection: check $g$.
A vertex in only one end is not in the new bag.
:::

::: step
Stage 4. If the two bags of an edge differ by two or more vertices, insert the larger bag without
one of these vertices: [[fig:a05-ntd-stages#m|fg]]. Repeat until every step removes one vertex.
The new node is next to the larger bag, so the tree property survives.
:::

::: step
Stage 5. A leaf may hold more than one vertex. Hang a node with one vertex less below it, here
[[fig:a05-ntd-stages#h|h]]. Repeat until one vertex is left: a Leaf node.
:::

::: step
Every node with one child now differs from it by exactly one vertex, so it is an Introduce or a
Forget node. Equal bags occur only below Join nodes: the simple tree had none, and only stages 1
and 2 copy bags.
:::
::::

The last part **counts nodes and time**.

:::: walkthrough {for=lem:nice-td-conversion}
```graph id=a05-ntd-count widget=stepper
caption: The tree after stage 2. Where do new nodes appear?
intent: The analysis of algorithms/05 p54 on the last state of a05-ntd-branching. New figure; the lecture has none.
layout: fixed
t [label="bcf"] @(1, 2); u [label="bcf"] @(1.9, 1.35); c1 [label="bcf"] @(0.2, 1.35)
t1 [label="abc"] @(0.2, 0.7); c2 [label="bcf"] @(1.2, 0.7); c3 [label="bcf"] @(2.6, 0.7)
t2 [label="bef"] @(1.2, 0); t3 [label="cdf"] @(2.6, 0)
t -- c1; t -- u; c1 -- t1; u -- c2; u -- c3; c2 -- t2; c3 -- t3
mark old: t t1 t2 t3
mark new: u c1 c2 c3
mark edges: c1--t1 c2--t2 c3--t3
step: The old bags are still here.
class color1: t t1 t2 t3
step: Stages 1 and 2 added these four nodes.
unclass color1: t t1 t2 t3
class highlight: u c1 c2 c3
step: Stages 3 to 5 work on the edges and below the leaves.
unclass highlight: u c1 c2 c3
class bold: c1--t1 c2--t2 c3--t3
class color2: t1 t2
step: Each new node needs one bag of at most k + 1 vertices.
unclass bold: c1--t1 c2--t2 c3--t3
unclass color2: t1 t2
class color1: t t1 t2 t3 u c1 c2 c3
```

::: step
Every new bag lies inside [[fig:a05-ntd-count#old|an old bag]], and no old bag disappears. So the
width stays $k$, and all vertices and edges stay covered.
:::

::: step
[[fig:a05-ntd-count#new|New nodes of stages 1 and 2]]: stage 1 adds at most as many nodes
as there are children in total. Stage 2 adds at most two per node. Both are $O(n)$.
:::

::: step
Now the tree has $O(n)$ edges. Stage 3 adds at most one node per edge, for instance on
[[fig:a05-ntd-count#edges|these edges]]. So after stage 3 the number of edges is at most doubled. Stage 4 adds
at most $k$ nodes to each edge, and stage 5 at most $k$ per leaf. In total: $O(k \cdot n)$.
:::

::: step
We keep all bags sorted. Then comparing two bags, or writing a new one, takes $O(k)$. We do this
once per new node and a constant number of times per edge. Multiply: $O(k^2 \cdot n)$.
:::
::::

::: proof {for=lem:nice-td-conversion}
We take $k \ge 1$ and a graph with at least one vertex. All bags are sorted by one fixed order of
$V(G)$, so comparing two bags and computing $X_s \cap X_t$ or $X_s \setminus X_t$ takes $O(k)$.
Sorting costs $O(k \log k)$ per bag.

**Preparation.** We assume the input tree decomposition is simple. If it is not, we contract edges
with nested bags as in [[thm:simple-td-polynomial|the theorem above]]. One test per edge is
enough: if the bags of $(x, u)$ are not nested and we contract $(x, y)$ with $X_x \subseteq X_y$,
then the bags of $(y, u)$ are not nested either. Indeed $X_y \subseteq X_u$ gives
$X_x \subseteq X_u$, and $X_u \subseteq X_y$ gives $X_u = X_u \cap X_y \subseteq X_x$ by
[[obs:tree-property-3a|condition 3a]]. So this takes $O(k \cdot n)$. By
[[lem:simple-td-size|the size lemma]], $T$ now has at most $n$ nodes.

**Removing more than binary branching.**

1. For each node $t$ with $d > 2$ children $t_1, t_2, \dots, t_d$ create a new node $t'$ with
   $X_{t'} = X_t$. Now $t$ has the children $t_1$ and $t'$, and $t'$ has the children
   $t_2, \dots, t_d$. Repeat with $t'$ if $d - 1 > 2$. The tree property still holds: a vertex of
   $X_t$ is also in the bag of the neighbour $t'$. The nodes of any other vertex lie all below one
   child of $t$ or all outside the subtree of $t$, and the subtree of a child moves as a whole.
2. For each node $t$ with two children $t_1$ and $t_2$, and each $i$ with $X_t \ne X_{t_i}$, create a
   new node $t_i'$ with $X_{t_i'} = X_t$, make it a child of $t$ and make $t_i$ its child. Now every
   node with two children is a Join node.

Stages 2 to 4 subdivide an edge $st$ by a node with a bag $Y$ such that
$X_s \cap X_t \subseteq Y$ and $Y \subseteq X_s$ or $Y \subseteq X_t$. The tree property still holds:
a vertex in both $X_s$ and $X_t$ is also in $Y$, and a vertex of $Y$ is in the bag of a neighbour of
the new node.

**Inserting intermediate nodes.**

3. Subdivide each edge $st \in E(T)$ such that $X_t \nsubseteq X_s$ and $X_s \nsubseteq X_t$ with a
   new node $t'$ such that $X_{t'} = X_s \cap X_t$. Now the bags of every edge are nested.
4. While there is an edge $st \in E(T)$ such that $X_s \supseteq X_t$ and
   $|X_s \setminus X_t| \ge 2$, subdivide it by a new node $s'$ with $X_{s'} = X_s \setminus \{v\}$ for
   some $v \in X_s \setminus X_t$. Now the bags of every edge are equal or differ by exactly one
   vertex.
5. While there is a leaf $t$ with $|X_t| > 1$, give it a child $t'$ with $X_{t'} = X_t \setminus \{v\}$
   for some $v \in X_t$. The new bag is a subset of the bag of its only neighbour, so the tree
   property still holds.

**Correctness.** No stage deletes a bag, so node coverage and edge coverage hold, and at each step we
have a tree decomposition of $G$. Every new bag is a subset of an old one, so the width stays $k$. After
stage 5 every node has one of the four types:

- A node without children has $|X_t| = 1$. Stages 1 to 4 insert only nodes with children, so before
  stage 5 the leaves are those of the simple decomposition, and their bags are not empty. Stage 5
  stops at one vertex.
- A node with one child is an Introduce or a Forget node, because its bag and the bag of the child
  are not equal. Equal bags do not occur in a simple decomposition. Stages 1 and 2 create them only
  between a node with two children and its child. The bags of stages 3 to 5 differ from both
  neighbours.
- A node with two children is a Join node by stage 2. Its edges have equal bags, so stages 3 and 4 do
  not touch them.

**Number of nodes.** Stage 1 adds $d - 2$ nodes for a node with $d > 2$ children. The numbers of
children add up to $|V(T)| - 1$, so this is $O(n)$. Stage 2 adds at most 2 nodes per node, again
$O(n)$. So there are $O(n)$ edges and leaves before stage 3. Stage 3 adds at most one node per edge.
Stage 4 adds at most $k$ nodes for each of the resulting $O(n)$ edges, since
$|X_s \setminus X_t| \le k + 1$. Stage 5 adds at most $k$ nodes per leaf. In total there are
$O(k \cdot n)$ nodes.

**Time.** Each step creates one new node and can be implemented in time $O(k)$: we write one bag and
change a constant number of links of $T$ (the children of a node are kept in a linked list). The comparisons need $O(k)$ for each of the $O(n)$ edges per
stage; in stages 4 and 5 we compute the difference once and then remove its vertices one by one. With
the sorting, the total time is $O(k^2 \cdot n)$.
:::

<!-- REVIEW: two slips of algorithms/05 p53 are repaired. Stage 2 on the slide inserts both t_1' and t_2' as soon as one child differs; if the other child has the same bag (it does after stage 1), its copy is a node with one child and an equal bag, which is none of the four types. So we insert only above children with a different bag. Stage 4 on the slide asks for X_s \ X_t ≠ ∅; with exactly one vertex in the difference the new bag would equal X_t and the stage would never end. So we ask for at least two. The slide assumes a simple input; the paragraph "Preparation" justifies it. k ≥ 1 is needed because O(k·n) is 0 for k = 0. -->

All stages on the whole tree give this:

```graph id=a05-ntd-result widget=figure
caption: The a–h graph and a nice tree decomposition of width 2 with 21 nodes. The root is the leftmost node, and children are to the right of their parent. The six marked nodes are the nodes of the simple decomposition.
intent: The result of the five stages of algorithms/05 p53 on the decomposition of p29 rooted at bcf. npm test checks that it is nice. New figure.
layout: fixed
panel: graph G
a @(0.5, 1.4); b @(0, 0.7); c @(1, 0.7); d @(2, 0.7)
e @(0, 0); f @(1, 0); g @(2, 0); h @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
panel: nice tree
t [bag="b c f" label="bcf" class=highlight] @(0, 1)
a1 [bag="b c f" label="bcf"] @(0.7, 1.6); a2 [bag="b c" label="bc"] @(1.35, 1.6); a3 [bag="a b c" label="abc" class=highlight] @(2, 1.6); a4 [bag="a b" label="ab"] @(2.65, 1.6); a5 [bag="a" label="a"] @(3.3, 1.6)
u [bag="b c f" label="bcf"] @(0.7, 0.4)
b1 [bag="b c f" label="bcf"] @(1.35, 0.8); b2 [bag="b f" label="bf"] @(2, 0.8); b3 [bag="b e f" label="bef" class=highlight] @(2.65, 0.8); b4 [bag="b e" label="be"] @(3.3, 0.8); b5 [bag="b" label="b"] @(3.95, 0.8)
c1 [bag="b c f" label="bcf"] @(1.35, 0); c2 [bag="c f" label="cf"] @(2, 0); c3 [bag="c d f" label="cdf" class=highlight] @(2.65, 0); c4 [bag="d f" label="df"] @(3.3, 0); c5 [bag="d f g" label="dfg" class=highlight] @(3.95, 0)
c6 [bag="f g" label="fg"] @(4.6, 0); c7 [bag="g" label="g"] @(5.25, 0); c8 [bag="g h" label="gh" class=highlight] @(5.9, 0); c9 [bag="h" label="h"] @(6.55, 0)
t -- a1; a1 -- a2; a2 -- a3; a3 -- a4; a4 -- a5
t -- u; u -- b1; b1 -- b2; b2 -- b3; b3 -- b4; b4 -- b5
u -- c1; c1 -- c2; c2 -- c3; c3 -- c4; c4 -- c5; c5 -- c6; c6 -- c7; c7 -- c8; c8 -- c9
```

## Check yourself

:::: quiz {#q:a05-ntd-type}
In a nice decomposition a node with the bag $\{c, f\}$ has one child with the bag $\{c, d, f\}$.
Which type is the node?

- [ ] Introduce
- [x] Forget
- [ ] Join

::: explanation
Read from the child up: the vertex $d$ is in the bag of the child and not in the bag of the node.
So the node forgets $d$.
:::
::::

:::: quiz {#q:a05-ntd-both}
Can a nice tree decomposition with at least two nodes be simple?

- [ ] yes, always
- [ ] yes, sometimes
- [x] no, never

::: explanation
The root has a child. In each of the types Introduce, Forget and Join, one of the two bags lies
inside the other, or they are equal. So two distinct nodes have nested bags.
:::
::::

:::: quiz {#q:a05-ntd-stage4}
A node with the bag $\{a, b, c, d\}$ has one child with the bag $\{d\}$. How many nodes does stage 4
insert between them?

- [ ] 1
- [x] 2
- [ ] 3

::: explanation
Three vertices must vanish, one per edge. For instance $\{a, b, c, d\}$, $\{b, c, d\}$,
$\{c, d\}$, $\{d\}$: two new nodes in between.
:::
::::
