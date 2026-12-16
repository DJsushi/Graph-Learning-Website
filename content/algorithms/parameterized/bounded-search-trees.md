---
title: Bounded search trees for vertex cover
course: algorithms
chapter: parameterized
order: 3
lectures: [a06]
goal: Solve vertex cover by branching on an edge in time O(2^k·n), shrink the tree, and run it on Buss's kernel.
needs: [algorithms/parameterized/vertex-cover-kernel]
stage: taught
priority: must
long: true # three results with four walkthroughs (the 2^k tree, the degree-3 branching and its recurrence, kernel then search tree): one exam answer needs all of them
status: reviewed
---

Can 2 vertices cover every edge of this graph? Look at [[fig:a06-bst-opening#ca|the thick
edge]] from $c$ to $a$. Something must cover it, so every vertex cover contains $c$ or $a$. We
try both: once with $c$ in the cover, once with $a$.

```graph id=a06-bst-opening widget=figure
caption: Budget $k = 2$. Every vertex cover contains $c$ or $a$, the two ends of the thick edge.
intent: New example (the readings have no drawing) on the graph and positions of a06-opening (kernels page). The first branching of the search tree of Theorem 3.2.1 (searchtrees-downey p2) is on the edge ca.
layout: fixed
c @(1, 0.7); a @(0.2, 1.4); b @(1.8, 1.4); d @(0.2, 0); e @(1.8, 0)
x @(2.8, 1.4); y @(2.8, 0); z @(3.6, 0.7)
c -- a [class=bold]; c -- b; c -- d; c -- e; x -- y
mark ca: c--a
```

Each try spends one unit of budget. Then we pick an uncovered edge and try both its ends
again. After 2 levels the budget is gone: at most 4 candidate covers, however large the graph.
This tree of tries is the **search tree**, and its size depends on the budget $k$ alone.

## The method

::: definition {#def:bounded-search-tree title="Bounded search trees" aka="bounded search tree method, search tree" defines="bounded search tree, search tree" source="algorithms/supplementary/searchtrees-downey p1"}
The method of **bounded search trees** works in two stages:

- First, we compute some search space, which is often a search tree of size bounded by a
  function of the parameter (typically exponential).
- Thereafter, we run some relatively efficient algorithm on each branch of the tree.
:::

::: intuition
Split the problem into a few cases, and each case again, only to a depth set by the parameter.
The tree of cases then has a size that depends on the parameter alone, and each case is cheap.
:::

## A search tree for vertex cover

::: theorem {#thm:vc-search-tree title="Vertex cover in time O(2^k·n)" aka="Theorem 3.2.1, basic search tree" source="algorithms/supplementary/searchtrees-downey p1–2"}
Vertex Cover is solvable in time $O(2^k \abs{V(G)})$, where the hidden constant is independent
of $k$ and $\abs{V(G)}$.
:::

::: intuition
One end of an uncovered edge is in the cover: try both. Each try uses one unit of budget, so
we stop after $k$ levels: a binary tree with at most $2^k$ leaves.
:::

Each node is labelled with the vertex it adds; its set $S$ is the labels on its path from the
root.

```graph id=a06-bst-run widget=stepper
caption: Left, the graph with budget $k = 2$: filled vertices are the set $S$ of the current node, thin edges are covered. Right, the search tree.
intent: New example (the readings have no drawing) on the graph and positions of a06-opening (kernels page): the binary search tree of Theorem 3.2.1 (searchtrees-downey p2), branching on ca, then on xy below c and on cb below a. Two leaves are covers, two are dead ends.
layout: fixed
c @(1, 0.7); a @(0.2, 1.4); b @(1.8, 1.4); d @(0.2, 0); e @(1.8, 0)
x @(2.8, 1.4); y @(2.8, 0); z @(3.6, 0.7)
c -- a; c -- b; c -- d; c -- e; x -- y
r [label="$\emptyset$"] @(6, 1.4)
step: The root: $S$ is empty, budget 2. We branch on the edge $ca$.
class bold: c--a
class current: r
step: Child $c$: $S = \set{c}$, budget 1. Only $xy$ is left.
tc [label="$c$"] @(5, 0.7)
r -- tc
unclass bold: c--a
unclass current: r
class current: tc
class highlight: c
class muted: c--a c--b c--d c--e
class bold: x--y
step: We branch on $xy$. Child $x$: $S = \set{c, x}$ covers every edge.
tcx [label="$x$"] @(4.5, 0)
tc -- tcx
unclass current: tc
class highlight: x tcx
class muted: x--y
unclass bold: x--y
step: Child $y$: $S = \set{c, y}$ is a cover as well.
tcy [label="$y$"] @(5.5, 0)
tc -- tcy
unclass highlight: x
class highlight: y tcy
step: Child $a$ of the root: $S = \set{a}$, budget 1. We branch on $cb$.
ta [label="$a$"] @(7, 0.7)
r -- ta
unclass highlight: c y
unclass muted: c--b c--d c--e x--y
class highlight: a
class current: ta
class bold: c--b
step: Child $c$: $S = \set{a, c}$, budget 0, but $xy$ is uncovered: a dead end.
tac [label="$c$"] @(6.5, 0)
ta -- tac
unclass current: ta
unclass bold: c--b
class highlight: c
class muted: c--b c--d c--e
class rejected: tac
class bold: x--y
step: Child $b$: $S = \set{a, b}$ leaves $cd$, $ce$ and $xy$: a dead end.
tab [label="$b$"] @(7.5, 0)
ta -- tab
unclass highlight: c
unclass muted: c--d c--e
class highlight: b
class rejected: tab
class bold: c--d c--e
step: The whole tree: 7 nodes, height 2, 4 leaves. Two leaves give covers.
unclass highlight: a b
unclass muted: c--a c--b
unclass bold: c--d c--e x--y
class highlight: c x
```

## Why it is true

The proof **branches on an edge**: one of its two ends is in every cover.

:::: walkthrough {for=thm:vc-search-tree}
```graph id=a06-bst-tree widget=stepper
caption: The search tree of the opening graph with budget $k = 2$. Each node is labelled with the vertex it adds.
intent: The tree of a06-bst-run alone, for the proof of Theorem 3.2.1 (searchtrees-downey p2): root edge uv = ca, below c the edge wq = xy; height k = 2, 7 = 2^(k+1) − 1 nodes.
layout: tree root=r
r [label="$\emptyset$"]; tc [label="$c$"]; ta [label="$a$"]
tcx [label="$x$"]; tcy [label="$y$"]; tac [label="$c$"]; tab [label="$b$"]
r -- tc; r -- ta; tc -- tcx; tc -- tcy; ta -- tac; ta -- tab
mark root: r
mark uv: tc ta
mark wq: tcx tcy
mark C: r tc tcx r--tc tc--tcx
mark dead: tac tab
step: The root: the empty set and $G$.
class muted: tc ta tcx tcy tac tab r--tc r--ta tc--tcx tc--tcy ta--tac ta--tab
class current: r
step: An edge $uv$: two children, $u$ and $v$.
unclass muted: tc ta r--tc r--ta
unclass current: r
class highlight: tc ta
step: A node: a set $S$ and what is left to cover.
unclass highlight: ta
class bold: r--tc
step: An uncovered edge $wq$: children $w$ and $q$.
unclass bold: r--tc
unclass highlight: tc
unclass muted: tcx tcy tc--tcx tc--tcy
class highlight: tcx tcy
step: A node at height at most $k$ that covers $G$.
unclass highlight: tcy
step: If a small cover exists, one path finds it.
class path: r--tc tc--tcx
class highlight: r tc
step: No need to go below height $k$.
unclass muted: tac tab ta--tac ta--tab
class rejected: tac tab
step: At most $2^{k+1} - 1$ nodes.
unclass path: r--tc tc--tcx
unclass highlight: r tc tcx
unclass rejected: tac tab
step: Work $O(n)$ per node: delete edges going down, restore them going up.
class bold: r--tc tc--tcx
```

::: step
We label [[fig:a06-bst-tree#root|the root]] with the empty set and the graph $G$. The empty set
is the start of a cover; $G$ is what still has to be covered.
:::

::: step
Choose an edge $uv$ of $G$. Every vertex cover contains $u$ or $v$: that is what covering the
edge means. So we create [[fig:a06-bst-tree#uv|two children]], one labelled $u$ and one
labelled $v$. Here $u$ is $c$ and $v$ is $a$.
:::

::: step
A node with the set $S$ stands for a potential vertex cover. Its graph is the part of $G$ that
$S$ does not cover yet. Each level adds one vertex, so at height $h$ the set has at most $h$
vertices.
:::

::: step
At a node with the set $S$, we choose an edge $wq$ with neither end in $S$. One of $w$ and $q$
must still join the cover. So the [[fig:a06-bst-tree#wq|two children]] get $S$ plus $w$ and
$S$ plus $q$. Here $S$ holds $c$, and the edge goes from $x$ to $y$.
:::

::: step
If a node at height at most $k$ has a set that covers $G$, we have found a vertex cover with
at most $k$ vertices: the answer is yes. Here $c$ and $x$, at height 2.
:::

::: step
Conversely, let $C$ be a cover with at most $k$ vertices. From the root, always go to the child
whose new vertex is in $C$; one of $w$ and $q$ is, since $C$ covers their edge. So $S$ stays
inside $C$. Once $S$ is as large as $C$, it equals $C$ and covers $G$. Here
[[fig:a06-bst-tree#C|the path to $x$]].
:::

::: step
So a yes-instance is found within height $k$, and we never explore deeper. A node at height $k$
whose set does not cover $G$ is a dead end, like [[fig:a06-bst-tree#dead|both children of
$a$]]. If no node within height $k$ covers $G$, the answer is no.
:::

::: step
A binary tree of height $k$ has at most $2^{k+1} - 1$ nodes; here 7. Let $n$ be the number of
vertices. It remains to show that each node costs $O(n)$, with a constant independent of $k$
and $G$.
:::

::: step
A cover vertex touches at most $n - 1$ edges, so with more than $k(n - 1)$ edges we answer no.
Keep the uncovered edges in lists. Going down to a child deletes the edges at its new vertex,
at most $n - 1$; going back restores them. The start reads at most that many edges too.
:::
::::

<!-- REVIEW: Theorem 3.2.1 states O(2^k |V(G)|); the reading does not count the work per node. The last walkthrough step fills in the standard argument (reject if m > k(n − 1); delete the chosen vertex's edges in O(n), restore them on backtracking). A plain pass over G per node would give only O(2^k (n + m)), Grohe's Corollary 1.19 form. -->

::: proof
We construct a binary tree of height $k$ as follows. Label the root of the tree with the empty
set and the graph $G$. Choose an edge $uv \in E$. In any vertex cover $V'$ of $G$, we must have
either $u \in V'$ or $v \in V'$, so we create children of the root node corresponding to these
two possibilities, one labelled $u$ and one with $v$. The set of vertices labelling a node
represents a potential vertex cover, and the graph labelling the node represents what remains
to be covered in $G$. In general, for a node labelled with the set of vertices $S$, we choose an
edge $wq \in E(G)$ with neither $w$ nor $q$ connected to any vertex in $S$, and create the two
child nodes labelled, respectively, $S \cup \set{w}$ and $S \cup \set{q}$. If we create a node
at height at most $k$ in the tree that covers $G$, then a vertex cover of cardinality at most
$k$ has been found. There is no need to explore the tree beyond height $k$.
:::

<!-- REVIEW: the reading writes "an edge wq with neither w nor q connected to any vertex in S"; it means neither w nor q is in S (the edge is not covered yet). Kept verbatim. -->

## A smaller tree

::: theorem {#thm:vc-search-tree-degree3 title="Vertex cover in time O(5^(k/4)·n)" aka="Theorem 3.2.2, shrinking the search tree, Balasubramanian–Fellows–Raman" source="algorithms/supplementary/searchtrees-downey p2–3"}
Vertex Cover can be solved in time $O([5^{1/4}]^k \abs{G})$.
:::

::: intuition
Branch on a vertex $v_0$ of degree at least 3: take $v_0$, or all its neighbours. One branch
spends 1 unit of budget, the other at least 3, so the tree is smaller.
:::

## Why it is true

Two parts: a **branching on a vertex**, then a **recurrence** for the number of nodes, solved by
a guess and induction.

:::: walkthrough {for=thm:vc-search-tree-degree3}
```graph id=a06-bst-v0 widget=stepper
caption: The opening graph with budget $k = 2$. The vertex $c$ has degree 4 and plays the role of $v_0$.
intent: New example on the graph and positions of a06-opening (kernels page) for the branching of Theorem 3.2.2 (searchtrees-downey p2): v0 = c with p = 4 neighbours; the branch of the neighbours needs budget 2 − 4 < 0, the branch of c leaves the edge xy (maximum degree 1, 1 ≤ 2k − 2 edges).
layout: fixed
c @(1, 0.7); a @(0.2, 1.4); b @(1.8, 1.4); d @(0.2, 0); e @(1.8, 0)
x @(2.8, 1.4); y @(2.8, 0); z @(3.6, 0.7)
c -- a; c -- b; c -- d; c -- e; x -- y
mark v0: c
mark w: a b d e
mark low: x y z x--y
step: No vertex of degree 3 or more: paths, cycles, isolated vertices.
class muted: c a b d e c--a c--b c--d c--e
class bold: x--y
step: Otherwise choose $v_0$ of degree at least 3.
unclass muted: c a b d e c--a c--b c--d c--e
unclass bold: x--y
class current: c
step: A cover without $v_0$ contains all its neighbours.
unclass current: c
class highlight: a b d e
class bold: c--a c--b c--d c--e
step: Branch $v_0$: budget $k - 1$.
unclass highlight: a b d e
unclass bold: c--a c--b c--d c--e
class highlight: c
class muted: c--a c--b c--d c--e a b d e
step: Branch of the neighbours: budget $k - p$, at most $k - 3$.
unclass highlight: c
unclass muted: a b d e
class muted: c
class rejected: a b d e
step: Repeat in each branch while a vertex of degree 3 or more remains.
unclass muted: c--a c--b c--d c--e
unclass rejected: a b d e
unclass muted: c
class highlight: c
class muted: a b d e c--a c--b c--d c--e
class bold: x--y
```

::: step
First suppose $G$ has no vertex of degree 3 or more. Then $G$ consists of paths, cycles and
isolated vertices; the reading calls this fairly trivial. Each vertex covers at most 2 edges,
so more than $2k$ edges means no cover of size $k$. Here [[fig:a06-bst-v0#low|the part right
of $c$]] has 1 edge.
:::

::: step
So we may assume such a vertex exists. Choose
[[fig:a06-bst-v0#v0|$v_0$]] of degree at least 3, with neighbours $w_1$ to $w_p$, so $p$ is at
least 3. Here $v_0$ is $c$ and $p$ is 4.
:::

::: step
Take any vertex cover without $v_0$. It must cover each edge from $v_0$ to a neighbour $w_i$ by
the other end, $w_i$. So either $v_0$ is in the cover, or [[fig:a06-bst-v0#w|all its
neighbours]] are. Two branches suffice.
:::

::: step
In the branch labelled $v_0$, we delete what $v_0$ covers. The rest needs a cover of size
$k - 1$. Here budget 1 is left for the edge from $x$ to $y$.
:::

::: step
In the branch of the neighbours, the rest needs a cover of size $k - p$, at most $k - 3$: here
the degree hypothesis pays. In the example the budget is 2 minus 4, below 0: the branch dies.
:::

::: step
We repeat in each branch while a vertex of degree 3 or more remains; then the first step
applies. Every branching lowers the budget by 1 on one side and by at least 3 on the other.
:::
::::

:::: walkthrough {for=thm:vc-search-tree-degree3}
```graph id=a06-bst-recurrence widget=stepper
caption: The top of the search tree for budget 6. Each node shows its budget: the left child lowers it by 1, the right child by 3.
intent: New figure for the recurrence of Theorem 3.2.2 (searchtrees-downey p2–3) in the worst case p = 3: the root with budget k + 3 = 6, the subtrees with budgets k + 2 = 5 and k = 3.
layout: tree root=r
r [label="6"]; l [label="5"]; q [label="3"]
ll [label="4"]; lr [label="2"]; ql [label="2"]; qr [label="0"]
r -- l; r -- q; l -- ll; l -- lr; q -- ql; q -- qr
mark root: r
mark left: l ll lr r--l l--ll l--lr
mark right: q ql qr r--q q--ql q--qr
step: $a_k$ counts the nodes for budget $k$; the root is one node.
class current: r
step: The branch $v_0$ has budget $k + 2$.
unclass current: r
class color1: l ll lr
step: The branch of the neighbours has budget at most $k$.
class color2: q ql qr
step: The recurrence: one node plus the two subtrees.
class bold: r--l r--q
step: Guess $a_k = c^k - 1$.
unclass bold: r--l r--q
unclass color1: l ll lr
unclass color2: q ql qr
class highlight: r l q
step: The number $c = 5^{1/4}$ satisfies $c^3 \ge c^2 + 1$.
unclass highlight: l q
step: Induction from three base cases.
class highlight: ll lr ql
step: Count the nodes, times linear work per node.
unclass highlight: r ll lr ql
class muted: qr
```

::: step
Let $a_k$ be the number of nodes of the search tree when the budget is $k$. Look at a tree with
budget $k + 3$. Its [[fig:a06-bst-recurrence#root|root]] is one node. Here the budget is 6.
:::

::: step
The branch labelled $v_0$ has budget $k + 2$, so [[fig:a06-bst-recurrence#left|its subtree]]
has $a_{k+2}$ nodes. Here 5.
:::

::: step
The branch of the $p$ neighbours has budget $k + 3$ minus $p$, at most $k$. So
[[fig:a06-bst-recurrence#right|its subtree]] has at most $a_k$ nodes: the sequence of the next
step never decreases, since each term is the one before plus $a_k + 1$. The worst case is $p$
equal to 3. Here 3.
:::

::: step
Adding up gives the recurrence $a_{k+3} = a_{k+2} + a_k + 1$, with starting values 0, 1, 1 for
$a_0$, $a_1$, $a_2$. The split goes "3 back". The values are 0, 1, 1, 2, 4, 6, 9, 14.
:::

::: step
Guess that $a_k$ is $c^k$ minus 1; the minus 1 absorbs the plus 1. Put the guess into the
recurrence and divide by that power. The reading solves
$c^3 = c^2 + 1$; the induction below only needs the cube to be at least the square plus 1.
:::

::: step
Take $c$ to be $5^{1/4}$. Its square is the square root of 5, about 2.236, and its cube is
about 3.344. So $c^2 + 1$ is about 3.236, at most the cube, as needed.
:::

::: step
Now induction on $k$. The base cases: $a_2$ is 1 against 1.236, $a_3$ is 2 against 2.344, and
$a_4$ is 4 against 4. The step adds the bounds for $a_{k+2}$ and $a_k$ and the 1:
$a_{k+3} \le c^k (c^2 + 1) - 1 \le c^{k+3} - 1$.
:::

::: step
So $a_k \le 5^{k/4} - 1$ for $k$ at least 2. Each node again does linear work, and the easy
graphs at the leaves add only an additive term. The time is $O(5^{k/4} \abs{G})$. The base is
about 1.4953, against 2 for the basic tree.
:::
::::

::: proof
Fix $k$ and consider a graph $G$. If $G$ does not have a vertex of degree 3 or more, then it is
a fairly trivial graph consisting of a collection of paths and cycles and isolated vertices. If
such a $G$ has more than $2k$ edges, then it cannot have a size $k$ vertex cover. Thus, without
loss of generality (at the expense of an additive constant factor), we only concern ourselves
with graphs with many vertices of degree 3 or greater. Choose a vertex of degree 3 or greater,
say $v_0$. Either $v_0$ is in a vertex cover or all of its neighbours are. Thus we can begin a
search tree with one branch labelled $v_0$ and the other labelled $\set{w_1, \dots, w_p}$,
where $p \ge 3$ and $w_1, \dots, w_p$ are the neighbours of $v_0$. Consider the subgraphs of
$G$ not covered by $\set{v_0}$ and $\set{w_1, \dots, w_p}$, respectively. In one, we need a
size $k - 1$ vertex cover, but in the other we only need a size $k - p$ vertex cover. Again we
only consider graphs where we always have a vertex of degree 3 or greater in the relevant
subgraph. Thus the complexity of the search is determined not by a tree of size $O(2^k)$ but by
a smaller one. The recurrence relation which generates the number of nodes in this new search
tree is
$$a_{k+3} = a_{k+2} + a_k + 1, \qquad a_0 = 0, \quad a_1 = a_2 = 1.$$
Here we always generate one node as $k$ increases by 1, and we get a splitting on the nodes
"3 back". To estimate the solution of this recurrence, we try $a_k = c^k$ and want the best
$c$. To take care of the 1 on the right-hand side, we try $a_k = c^k - 1$, so that now we have
to solve $c^{k+3} = c^{k+2} + c^k$, or $c^3 = c^2 + 1$. When $c = 5^{1/4}$, it is true that
$1 + \sqrt 5 \le 5^{3/4}$. Hence $a_k \le 5^{k/4} - 1$ for $k \ge 2$ can be verified by
induction. This yields the running time $O([5^{1/4}]^k \abs{G})$.
:::

<!-- REVIEW: the reading claims a_k ≤ 5^{k/4} − 1 for all k; it fails at k = 1 (a_1 = 1 > 5^{1/4} − 1 ≈ 0.495). "for k ≥ 2" added: the bases a_2, a_3, a_4 hold and the induction step needs k ≥ 2. The O-bound is unchanged. -->
<!-- REVIEW: the reading says "5^{1/4} is bounded above by 1.466"; in fact 5^{1/4} ≈ 1.4953. The real root of c³ = c² + 1 is ≈ 1.4656, so the tree has O(1.4656^k) nodes, but the proof as written gives 5^{1/4}. Not repeated on this page. -->

## Kernel first, then search tree

::: corollary {#cor:vc-kernel-search-tree title="Kernel, then search tree" aka="Corollary 9.6" source="algorithms/supplementary/kernelization-grohe p4"}
Vertex Cover can be solved in time $O(n + m + 2^k \cdot k^2)$, where $k$ denotes the parameter,
$n$ the number of vertices of the input graph, and $m$ the number of edges of the input graph.
:::

::: intuition
Spend linear time once to cut the graph down to a size quadratic in $k$. Then run the search
tree on the small graph. The two costs add instead of multiply.
:::

The proof **chains two algorithms**: a kernelization, then the search tree on its output.

:::: walkthrough {for=cor:vc-kernel-search-tree}
```graph id=a06-bst-kernel-first widget=stepper
caption: The opening graph with budget $k = 2$: Buss's kernel leaves the edge $xy$ with budget 1, and the search tree on it has 3 nodes.
intent: New example on the graph and positions of a06-opening (kernels page) for the proof of Corollary 9.6 (kernelization-grohe p4): Reduce deletes c (degree 4 > 2), k′ = 1; the kernel is the edge xy (1 ≤ k′² edges, 2 ≤ 2k′² vertices); the search tree of Theorem 3.2.1 on it has 3 nodes; the cover {x} plus c covers G.
layout: fixed
c @(1, 0.7); a @(0.2, 1.4); b @(1.8, 1.4); d @(0.2, 0); e @(1.8, 0)
x @(2.8, 1.4); y @(2.8, 0); z @(3.6, 0.7)
c -- a; c -- b; c -- d; c -- e; x -- y
mark c: c
mark kernel: x y x--y
step: Reduce: $c$ has degree 4, more than $k = 2$.
class current: c
class bold: c--a c--b c--d c--e
step: Delete $c$; budget 1; drop isolated vertices: the kernel.
remove c a b d e z
step: Search tree on the kernel: 3 nodes.
r [label="$\emptyset$"] @(1, 1.4); tx [label="$x$"] @(0.4, 0); ty [label="$y$"] @(1.6, 0)
r -- tx; r -- ty
class highlight: tx
step: The kernel is equivalent: $\set{x}$ plus $c$ covers $G$.
c @(1, 0.7) [class=highlight]
class highlight: x
remove r tx ty
step: Add the two costs.
class muted: c x y x--y
```

::: step
First compute a kernel with Buss's [[alg:buss-reduce|Reduce]]. It takes every vertex of degree
above the budget into the cover and lowers the budget. Here [[fig:a06-bst-kernel-first#c|$c$]]
has degree 4, more than 2. Reduce runs in time $O(k + n + m)$, with $m$ the number of edges.
:::

::: step
Reduce returns the trivial no-instance, or an instance with a budget $k'$ at most $k$, at most
$(k')^2$ edges and at most $2(k')^2$ vertices once isolated vertices are deleted. So the kernel
has size quadratic in $k$. Here [[fig:a06-bst-kernel-first#kernel|one edge]] with budget 1.
:::

::: step
Apply [[thm:vc-search-tree|the basic search tree]] to the kernel. Since $k'$ is at most $k$, it
has $O(2^k)$ nodes. Each does work linear in the size of the kernel, which is $O(k^2)$. Here 3
nodes, against 7 on the whole graph.
:::

::: step
Every rule of Reduce is safe, so the kernel has the same answer as $G$. Here $x$ covers the kernel, and adding the deleted $c$ gives a cover of
$G$.
:::

::: step
Add the two stages. The $k$ in the time of Reduce is smaller than the search tree's
$2^k \cdot k^2$, so it disappears. The total is $O(n + m + 2^k \cdot k^2)$. The search tree
alone would pay its factor on the whole graph.
:::
::::

::: proof
Compute a kernel using Buss' kernelization ([[alg:buss-reduce]]) and then apply the bounded
search tree algorithm (Grohe's Corollary 1.19, [[thm:vc-search-tree]] here) to the kernel.
:::

::: pitfall
The order matters. The kernel comes first and costs linear time once. Branching first and
kernelizing later would pay the exponential factor on the whole graph.
:::

## Check yourself

:::: quiz {#q:a06-bst-leaves}
The basic search tree has budget 3. How many leaves can it have at most?

answer: 8

::: explanation
Each node has at most 2 children, and the tree stops at height $k = 3$. So there are at most
$2^3 = 8$ leaves, and at most $2^4 - 1 = 15$ nodes.
:::
::::

:::: quiz {#q:a06-bst-degree5}
Budget 4, and we branch on a vertex $v_0$ of degree 5. Which budgets do the branches get?

- [x] 3 for the branch $v_0$, and $-1$ for the branch of the neighbours, which dies at once.
- [ ] 3 and 3: each branch takes one vertex.
- [ ] 3 and 1: the branch of the neighbours always loses exactly 3.

::: explanation
The branch $v_0$ takes one vertex: budget $4 - 1 = 3$. The other branch takes all 5
neighbours: budget $4 - 5 = -1$. A negative budget is a no-instance, so that branch ends.
:::
::::

## Exam answer

:::: exercise {#exr:a06-bst-exam title="Search tree for vertex cover, with a kernel" difficulty=2}
Describe the bounded search tree algorithm for Vertex Cover with parameter $k$. Prove that it is
correct and that it runs in time $O(2^k \cdot n)$. Then combine it with Buss's kernel and give
the resulting running time.

::: solution
**Algorithm.** Each node of the tree has a set $S$, starting with the empty set at the root. At
a node, if $S$ covers every edge, answer yes. If $\abs{S} = k$, the node is a dead end.
Otherwise choose an edge $wq$ with $w, q \notin S$ and create two children with the sets
$S \cup \set{w}$ and $S \cup \set{q}$. Answer no if no node answers yes.

**Correctness.** A yes-answer comes with a set $S$ of at most $k$ vertices that covers $G$.
Conversely, let $C$ be a cover with $\abs{C} \le k$. Every edge $wq$ has an end in $C$, so from
the root we can always move to a child whose new vertex is in $C$. Along this path $S \subseteq
C$, and $S$ grows by one vertex per level. So $\abs{S} \le k$ throughout. If $\abs{S}$ reaches
$\abs{C}$, then $S = C$, which covers $G$. So the path ends at a node whose $S$ covers $G$, and
the algorithm answers yes.

**Running time.** Each node has at most 2 children and the height is at most $k$, so there are
at most $2^{k+1} - 1$ nodes. Each cover vertex touches at most $n - 1$ edges, so if
$m > k(n - 1)$, answer no at once. Otherwise keep the uncovered edges in lists: an uncovered edge
is found in $O(1)$, moving to a child deletes the at most $n - 1$ edges at its new vertex, and
moving back restores exactly the edges this step deleted. So each node costs $O(n)$, the start
$O(kn)$ (stop reading after $k(n - 1) + 1$ edges), and the
total is $O(2^k \cdot n)$ (Downey–Fellows, Theorem 3.2.1). A plain pass over the graph at each
node gives only $O(2^k (n + m))$.

**With the kernel.** First run Buss's kernelization in time $O(k + n + m)$: it returns the trivial
no-instance, or $(G', k')$ with $k' \le k$, $\abs{E(G')} \le k'^2$ and at most $2k'^2$ vertices
after isolated vertices are deleted. The rules are safe, so $(G', k')$ has the same answer.
Then run the search tree on $(G', k')$: $O(2^k)$ nodes with $O(k^2)$ work each. Since $k \le
2^k \cdot k^2$, the total is $O(n + m + 2^k \cdot k^2)$ (Grohe, Corollary 9.6). The order matters: kernel first, then
search tree.
:::
::::

## More

::: remark {title="Faster algorithms and a lower bound" source="algorithms/supplementary/searchtrees-downey p3"}
Chen, Kanj and Jia gave an $O(1.286^k + k\abs{G})$ algorithm, which further shrinks the search
tree with a finer analysis of the graph structure and needs the graph to be pre-processed
first. The current champion, by Chen, Kanj and Xia, runs in time $O(1.2738^k + k\abs{G})$.
Under the Exponential Time Hypothesis ($n$-variable 3SAT cannot be solved in time
$2^{o(n)}$), there is an $\varepsilon > 0$ such that $k$-Vertex Cover cannot be solved in time
$O^*((1 + \varepsilon)^k)$. This page states both without proof.
:::

- Downey–Fellows, Corollary 3.2.1 (searchtrees-downey p2): Log Vertex Cover, which asks for a
  vertex cover of size at most $\log \abs{G}$, is in P and solvable in time $O(\abs{G}^2)$.
- Grohe notes that his kernelizations can be combined with search trees in the same way
  (kernelization-grohe p4). With the $5^{k/4}$ tree on Buss's kernel, the same two-line proof
  gives time $O(n + m + 1.4954^k \cdot k^2)$.
- In practice, the search tree is combined with kernelization: re-kernelize at each node of the
  tree (searchtrees-downey p1).
