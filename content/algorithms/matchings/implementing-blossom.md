---
title: Implementing the blossom algorithm
course: algorithms
chapter: matchings
order: 9
lectures: [a04]
goal: Describe the union-find representation of contracted graphs and prove that Edmonds' algorithm runs in time O(nm log n).
needs: [algorithms/matchings/maximum-matchings, algorithms/mst/union-find]
stage: taught
priority: must
long: true # one theorem whose time proof has two parts (growing a tree; augmenting, undoing, counting trees), each with a walkthrough
status: reviewed
---

Edmonds' algorithm has just contracted the cycle $a, d, e, c, b$ of the lecture's graph. It goes on
in the smaller graph. Four edges now start at the new vertex $C$ instead of $d$ or $e$. Do we have to
rewrite them?

```graph id=a04-ib-opening widget=figure
caption: Panel "G": the filled vertices are the contracted cycle, and the highlighted edges $dg$, $dh$, $eh$, $ef$ leave it. Panel "G/C": the same four edges start at $C$; two of them are now parallel.
intent: New figure on the lecture's graph (algorithms/04 p3) for the question of algorithms/04 p36. The cycle is the first contraction of a04-eb-player.
layout: fixed
panel: G
a @(0, 3) [class=color1]; d @(1.85, 3) [class=color1]; g @(3.5, 3)
b @(0, 1.6) [class=color1]; e @(1.8, 1.6) [class=color1]; h @(3.6, 1.55); j @(5.4, 1.45)
c @(0, 0) [class=color1]; f @(1.8, 0); i @(3.45, 0)
a -- d; a -- b; d -- g [class=highlight]; b -- d; d -- e; d -- h [class=highlight]; b -- e; b -- c
c -- e; e -- f [class=highlight]; e -- h [class=highlight]; f -- h; g -- h; g -- j; h -- j; h -- i; i -- j
mark S: a b c d e
mark out: d--g d--h e--h e--f
panel: G/C
C @(0.9, 1.6) [class=color1]; g @(3.5, 3)
h @(3.6, 1.55); j @(5.4, 1.45); f @(1.8, 0); i @(3.45, 0)
C -- g [class=highlight]; C -- h [class=highlight]; C -- h [class=highlight]; C -- f [class=highlight]
f -- h; g -- h; g -- j; h -- j; h -- i; i -- j
```

No. We keep the graph $G$ as it is. We only remember that [[fig:a04-ib-opening#S|these five
vertices]] now belong together. When we look at the edge *dh*, we ask: which group contains $d$, and
which contains $h$? The answers are $C$ and $h$. So *dh* is an edge from $C$ to $h$.

## Remembering the contracted graph

A contraction creates a new graph, and we need to remember it. There are two ways.

1. **Compute *G*/*C* explicitly.** This is expensive in the worst case: one contraction can
   rewrite almost every edge, and one tree can contain many contractions.
2. **Remember it implicitly.** Keep $G$, and keep track of the sets *S*(*v*) of
   [[def:derived-graph|the derived graph]]. For each vertex $v$ of the small graph, *S*(*v*)
   contains the vertices of $G$ that were shrunk to $v$.

The sets *S*(*v*) are a partition of the vertices of $G$, and they only grow together. This is the
job of [[algorithms/mst/union-find|union-find]]:

- **New tree:** `MAKE-SET` for each vertex of $G$.
- **Contraction:** the union of the sets *S*(*v*) on the cycle. A cycle of $k$ vertices needs
  $k - 1$ calls of `UNION`.
- **Edge check:** for an edge of $G$, two calls of `FIND-SET` give the sets *S*(*v*) and *S*(*w*)
  of its ends. Then the edge is *vw* in the small graph. If both answers are equal, the edge lies
  inside a blossom, and we ignore it.

Here is the run of the page on Edmonds' algorithm. Nothing in $G$ changes; only the sets grow.

```graph id=a04-ib-sets widget=stepper
caption: The three contractions of the run on the lecture's graph, as sets. The filled vertices form the largest set; every other vertex is a set on its own. Muted edges lie inside the set.
intent: New figure for the implicit representation of algorithms/04 p36, on the lecture's graph (04 p3) with the contractions of a04-eb-player.
layout: fixed
a @(0, 3); d @(1.85, 3); g @(3.5, 3)
b @(0, 1.6); e @(1.8, 1.6); h @(3.6, 1.55); j @(5.4, 1.45)
c @(0, 0); f @(1.8, 0); i @(3.45, 0)
a -- d; a -- b; d -- g; b -- d; d -- e; d -- h; b -- e; b -- c
c -- e; e -- f; e -- h; f -- h; g -- h; g -- j; h -- j; h -- i; i -- j
step: 10 sets of one vertex each. The edge ec closes the cycle a, d, e, c, b.
class cycle: a--d d--e c--e b--c a--b
step: 4 unions: S(C1) = {a, b, c, d, e}. 6 sets remain.
unclass cycle: a--d d--e c--e b--c a--b
class color1: a b c d e
class muted: a--d a--b b--d d--e b--e b--c c--e
step: Check ef: FIND-SET(e) gives S(C1), FIND-SET(f) gives {f}. The cycle is C1, h, f.
class highlight: e--f
step: 2 unions: S(C2) = S(C1) ∪ {h} ∪ {f}. 4 sets remain.
unclass highlight: e--f
class color1: f h
class muted: e--f e--h d--h f--h
step: Check hj: the sets S(C2) and {j}. The cycle is C2, g, j.
class highlight: h--j
step: 2 unions: S(C3) has 9 vertices. 2 sets remain.
unclass highlight: h--j
class color1: g j
class muted: h--j g--j g--h d--g
step: Check hi: the sets S(C3) and {i}. So hi is the edge from C3 to the exposed i.
class highlight: h--i
```

::: pitfall
The sets do not tell how to undo a contraction. $S(C)$ forgets the cycle: which vertices it had, and
in which order. So we also keep a record of each contraction.
:::

## The running time

<!-- REVIEW: slide 04 p37 says "a maximal matching"; "maximum" is meant (largest size), see the pitfall on berge.md -->

::: theorem {#thm:blossom-time title="Running time of Edmonds' blossom algorithm" source="algorithms/04 p37"}
The Edmonds' Blossom Algorithm for finding a maximum matching can be implemented in time
$\O(nm \log n)$.
:::

::: intuition
There are at most $n$ trees. Growing one tree looks at each edge a constant number of times, and
each look costs two searches in union-find. A search takes logarithmic time.
:::

## Why it is true

The proof **counts the union-find calls for one tree, then multiplies by the number of trees**. First
we grow one tree.

:::: walkthrough {for=thm:blossom-time}
```graph id=a04-ib-tree widget=stepper
caption: One tree from $r$, drawn in $G$ without contracting. Vertices in sets of A(T) and of B(T) have two different fills; unfilled vertices are outside T. Dashed edges are tree edges outside $M$, thick edges are in $M$ at the start, muted edges lie inside a set.
intent: New figure for the tree-building count of algorithms/04 p37. The graph of a04-eb-count with one more edge gj, so that there are two nested contractions.
layout: fixed
r @(0, 1.8) [class=color1]; a @(0, 0.3); b @(1.1, 0.3); g @(2.2, 0.3)
f @(1.65, 1.05); h @(1.65, 1.8); j @(2.7, 1.8); u @(3.75, 1.8)
r -- a; a -- b [class=matched]; b -- f; f -- g [class=matched]; b -- g; f -- h; h -- j [class=matched]; g -- j; j -- u
mark V: r a b f g h j u
mark cyc1: b--f f--g b--g
mark bg: b--g
mark gj: g--j
mark fh: f--h
mark ju: j--u
mark f: f
mark j: j
step: 8 calls of MAKE-SET. The list contains only r.
class current: r
step: Checks of ra and bf: two EXTENDs. The list has received b and g.
unclass current: r
class dashed: r--a b--f
class color2: a f
class color1: b g
step: Check of bg: two sets of B(T). Walk up from b and g: the cycle is b, f, g.
class highlight: b--g
class current: b f g
step: 2 unions: {b, f, g} is one set of B(T). Now f enters the list.
unclass highlight: b--g
unclass current: b g
unclass color2: f
class color1: f
class muted: b--f f--g b--g
step: gj extends T by j and h. fh closes the cycle C1, j, h: 2 unions, and j enters the list.
unclass current: f
class dashed: g--j
class color1: h j
class muted: f--h h--j g--j
class current: j
step: Check of ju: u is exposed, and the tree is finished. At most 2 · 9 = 18 checks.
class highlight: j--u
step: 8 sets became 4 with 4 unions. Every call costs O(log n).
unclass highlight: j--u
unclass current: j
class bold: r a b f g h j u
```

::: step
A new tree starts with one `MAKE-SET` per [[fig:a04-ib-tree#V|vertex]]. With each set we store its
place (in *A*(*T*), in *B*(*T*) or outside) and the edge to its parent in $T$. A list holds the
vertices of $G$ whose edges we must still check: first only $r$.
:::

::: step
We check an edge of $G$ with two `FIND-SET` calls. They give $v$ and $w$. If $w$ is outside $T$ and
covered, [[alg:extend|EXTEND]] adds $w$ and its partner in constant time. The partner joins
*B*(*T*), so it enters the list. Here: the partners $b$ and $g$.
:::

::: step
If $w$ is another vertex of *B*(*T*), the edge closes a blossom; here [[fig:a04-ib-tree#bg|*bg*]].
We walk from $v$ and $w$ towards the root, in turns, until the walks meet. A cycle of $k$ vertices
needs $\O(k)$ steps with one `FIND-SET` each.
:::

::: step
Then $k - 1$ unions join [[fig:a04-ib-tree#cyc1|the cycle]]. Its vertices of *A*(*T*) are now in a
set of *B*(*T*), by [[lem:matching-lemma-b|Lemma B]]. So they enter the list; here
[[fig:a04-ib-tree#f|$f$]]. A vertex in a set of *B*(*T*) stays in one, so it enters the list only
once.
:::

::: step
May we skip an edge into *A*(*T*) for good? Yes. If its other end later gets into *B*(*T*), that end
enters the list and checks the edge again. Here [[fig:a04-ib-tree#gj|*gj*]] put
[[fig:a04-ib-tree#j|$j$]] into *A*(*T*), and [[fig:a04-ib-tree#fh|*fh*]] closes a cycle through $j$.
:::

::: step
So each edge is checked at most once from each end. That gives $\O(m)$ finds. An edge to an exposed
$w$ outside $T$ ends the tree; here [[fig:a04-ib-tree#ju|*ju*]]. If the list gets empty, every edge at *B*(*T*)
ends in *A*(*T*) or inside its own set: the tree is frustrated.
:::

::: step
Each union lowers the number of sets by one, so $n$ sets allow fewer than $n$ unions. The walks need
a constant number of finds per union. With union by rank every call costs $\O(\log n)$. We set
isolated vertices aside first, so $n$ is at most twice $m$. One tree costs $\O(m \log n)$.
:::
::::

Now we finish the tree: augment, undo the contractions, and count the trees.

:::: walkthrough {for=thm:blossom-time}
```graph id=a04-ib-undo widget=stepper
caption: The same tree from the augmentation to the end. Thick edges are in $M$; the pseudovertices C2 and C1 are filled.
intent: New figure for the rest of the count of algorithms/04 p37 (augmentation, extending the matching back, number of augmentations). It continues a04-ib-tree in the contracted graph.
layout: fixed
r @(0, 1.8) [class=current]; a @(0, 0.3); C2 @(2, 1.1) [class=color1]; u @(3.75, 1.8) [class=current]
r -- a [class=dashed]; a -- C2 [class=matched]; C2 -- u
mark P: r--a a--C2 C2--u
mark C2: C2
step: AUGMENT follows the tree path from u back to r: 3 edges.
class path: r--a a--C2 C2--u
step: After the swap, M = {ra, C2u}. The record of C2 is the cycle C1, j, h.
unclass path: r--a a--C2 C2--u
unclass dashed: r--a
unclass matched: a--C2
class matched: r--a C2--u
unclass current: r u
step: Undo C2: C2u is the edge ju of G, so j is covered. C1h joins M.
remove C2
C1 @(1.65, 0.5) [class=color1]; h @(1.65, 1.8); j @(2.7, 1.8)
a -- C1; C1 -- h [class=matched]; h -- j; C1 -- j; j -- u [class=matched]
mark C1h: C1--h
mark C1: C1
mark ju: j--u
step: C1h is the edge fh of G. So it ends at f in the cycle b, f, g of C1.
class highlight: C1--h
step: Undo C1: C1h is the edge fh of G, so f is covered. bg joins M.
remove C1
b @(1.1, 0.3); g @(2.2, 0.3); f @(1.65, 1.05)
a -- b; b -- f; f -- g; b -- g [class=matched]; f -- h [class=matched]; g -- j
mark bg: b--g
step: This tree covered two more vertices. All 8 are covered now.
class visited: r a b f g h j u
```

::: step
The augmenting path has at most $n$ vertices, so [[alg:matching-augment|AUGMENT]] costs $\O(n)$. To
read [[fig:a04-ib-undo#P|the path]] without more finds, we first write the name of its set at each
vertex of $G$, in one pass over all sets.
:::

::: step
Now we extend $M$ back to $G$. For each contraction the record keeps the cycle and its edges in $G$.
We undo the last one first. After AUGMENT every vertex of $T$ is covered. So one edge of $M$ ends at
[[fig:a04-ib-undo#C2|$C$]].
:::

::: step
This edge ends at one vertex $c$ of the cycle; here [[fig:a04-ib-undo#ju|*ju*]] at $j$. The others
form a path with an even number of vertices. We add its first, third, ..., last edge to $M$, as in
[[lem:matching-lemma-a|Lemma A]]; here [[fig:a04-ib-undo#C1h|$C_1$ to $h$]]. If we know $c$, a cycle
of $k$ vertices costs $\O(k)$.
:::

::: step
How do we find $c$? In $G$ the edge ends at some $z$ in *S*(*C*). We go up through the records from
$z$ once and note at each pseudovertex which cycle vertex contains $z$. Each pseudovertex is on only
one of these walks, so all walks cost $\O(n)$. Here the edge at [[fig:a04-ib-undo#C1|$C_1$]] is *fh*,
so $c$ is $f$.
:::

::: step
The next record works in the same way; here it adds [[fig:a04-ib-undo#bg|*bg*]]. After a frustrated
tree, the root can be an exposed pseudovertex. Then any $z$ in its set works. All cycles together have
fewer than 2*n* vertices, so undoing costs $\O(n)$. The time for one tree stays $\O(m \log n)$.
:::

::: step
A tree ends with an augmentation, which covers two exposed vertices, or it is frustrated. Then
[[alg:maximum-matching|the maximum matching algorithm]] sets it aside with exactly one exposed
vertex. No step exposes a vertex. We start with at most $n$ exposed vertices, so there are at most $n$
trees. Multiply: $\O(nm \log n)$.
:::
::::

::: proof {for=thm:blossom-time}
<!-- REVIEW: slide 04 p37 gives only the counts; the list, the walk that finds the cycle, the search in the record, isolated vertices and frustrated trees are filled in here. The slide says "each edge is checked at most once"; it is at most once from each end -->
We use the algorithm for maximum matching, which starts with $M = \emptyset$ and calls PERFECTBLOSSOM.
First we set aside all vertices without an edge, in time $\O(n + m)$; they are exposed in every
matching. So from now on $n \le 2m$. The rest of a graph after a tree is set aside has at most $n$
vertices and $m$ edges. For $M$ we store the neighbour in $M$ of each vertex and a list of the exposed
vertices, as for PERFECTBIPARTITE.

*Building one tree: $\O(m \log n)$.* We keep the input graph $G$ of the tree and remember the current
derived graph $G'$ by the sets $S(v)$ in a union-find structure. With each set we store whether $v$ is in
$A(T)$, in $B(T)$ or outside $T$, and the edge of $G$ that leads to the parent of $v$ in $T$. A list
contains the vertices $z$ of $G$ with $z \in S(v)$, $v \in B(T)$, whose edges are not checked yet. The
start costs $n$ calls of `MAKE-SET`.

- *Edge checks.* For each $z$ from the list and each edge $zz'$ of $G$ we find the sets $S(v) \ni z$ and
  $S(w) \ni z'$, with two finds. If $v = w$ or $w \in A(T)$, we do nothing. If $w \notin V(T)$, we
  augment or extend; if $w \in B(T)$ and $w \ne v$, we contract.
- *Contractions.* Let the cycle have $k$ vertices. We find it by walking from $v$ and $w$ towards the
  root, one tree edge at a time in turns, until one walk reaches a vertex that the other has visited.
  This takes $\O(k)$ steps with one find each. We record the cycle, put its vertices of $A(T)$ on the
  list (they are ordinary vertices) and make $k - 1$ unions. The new pseudovertex is in $B(T)$ by
  Lemma B, and the other vertices do not change sides. So once $z$ is in a set $S(v)$ with $v \in B(T)$,
  it stays in such a set, and $z$ enters the list at most once.
- *No check is missing.* After the check of $zz'$ from $z$, the tree has ended, or $z$ and $z'$ are in
  the same set, or $z'$ is in a set $S(w)$ with $w \in A(T)$. In the last case, if $z'$ gets into a set
  of $B(T)$ later, then $z'$ enters the list and $zz'$ is checked again from $z'$. Hence each edge is
  checked at most once from each end: $\O(m)$ finds. When the list is empty, every edge of $G'$ with one
  end in $B(T)$ has the other end in $A(T)$, and $T$ is frustrated.
- *Unions and walks.* Each contraction decreases the number of sets $S(v)$ by $k - 1$. This number
  starts at no more than $n$ and stays at least 1, so there are at most $n - 1$ unions. Since $k \ge 3$
  gives $k \le \tfrac32(k - 1)$, the lengths of all cycles add up to at most $\tfrac32(n - 1)$. So the
  walks make $\O(n)$ further finds.

Altogether there are $\O(m + n) = \O(m)$ finds and $\O(n)$ unions. With union by rank each costs
$\O(\log n)$. The remaining work is $\O(m + n)$.

*Performing the augmentation: $\O(n)$.* One pass over the sets writes at each vertex of $G$ the name of
its set. Then we follow the path from the exposed vertex to $r$; it has at most $n$ vertices.

*Extending the matching back to $G$: $\O(n)$.* We undo the recorded contractions, the last one first.
Let $C$ be the pseudovertex of a cycle with $k$ vertices. After an augmentation all vertices of $T$ are
covered, so one edge of $M$ ends at $C$; in $G$ it ends at some $z \in S(C)$. Let $c$ be the vertex of the
cycle with $z \in S(c)$. The other $k - 1$ vertices of the cycle form a path with an even number of
vertices, and we add its first, third, ..., last edge to $M$, as in Lemma A. This costs $\O(k)$ if we
know $c$, so $\O(n)$ for all contractions. To find $c$, we go through the records from $z$ upwards to
$C$ once and note for every pseudovertex on the way the cycle vertex that contains $z$. Each
pseudovertex is covered by only one edge of $M$ when we undo it, so it is on only one of these walks:
$\O(n)$ for all walks. After a frustrated tree the root may be an exposed pseudovertex; then we choose
any $z$ in its set, and one vertex stays exposed.

*Number of trees.* The time for one tree is therefore $\O(m \log n)$. PERFECTBLOSSOM stops at the first
frustrated tree, so in one call this is also the time between two augmentations. The algorithm for
maximum matching can build several frustrated trees between two augmentations, so we count all trees.
An augmentation covers 2 exposed vertices and increases the size of the matching by 1. Hence
there are at most $n/2 = \O(n)$ augmentations. A frustrated tree is set aside together with exactly one
exposed vertex, in time $\O(n + m)$. No step exposes a vertex. We start with at most $n$ exposed
vertices, so at most $n$ trees are built. The total time is $n \cdot \O(m \log n) = \O(nm \log n)$.
:::

## Many trees at once

We need not wait until one tree is finished. The lecture keeps a list of exposed vertices and starts
to build a tree for each of them, in parallel. It names one slight complication: two trees can get
"merged". The figure shows an edge that joins two trees.

```graph id=a04-ib-parallel widget=stepper
caption: Two trees grown at the same time. Vertices of $A(T_i)$ and of $B(T_i)$ have two different fills; the ringed roots $p$ and $q$ are exposed. Thick edges are in $M$.
intent: New figure for the remark on parallelization of algorithms/04 p36; the lecture has no picture.
layout: fixed
p @(0, 0) [class="current color1"]; a @(1, 0); b @(2, 0); d @(3, 0); c @(4, 0); q @(5, 0) [class="current color1"]
p -- a; a -- b [class=matched]; b -- d; d -- c [class=matched]; c -- q
mark bd: b--d
step: The exposed vertices p and q are the roots of two trees.
step: Each tree makes one EXTEND: T1 has the vertices p, a, b, and T2 has q, c, d.
class color2: a c
class color1: b d
class dashed: p--a c--q
step: The edge bd joins B(T1) and B(T2). The path from p to q is augmenting.
class highlight: b--d
class path: p--a a--b c--d c--q
```

## Check yourself

:::: quiz {#q:a04-ib-unions}
$G$ has 20 vertices. The first three contractions of a tree shrink cycles with 3, 5 and 3 vertices of
the current graph. How many sets *S*(*v*) are left?

answer: 12

::: explanation
A cycle of $k$ vertices needs $k - 1$ unions, also when some of them are pseudovertices. So there are
$2 + 4 + 2 = 8$ unions, and each lowers the number of sets by one: $20 - 8 = 12$.
:::
::::

:::: quiz {#q:a04-ib-same-set}
We check an edge of $G$, and both `FIND-SET` calls give the same set. What do we do?

- [ ] Contract, because both ends are in *B*(*T*)
- [x] Nothing: the edge lies inside a pseudovertex
- [ ] Extend the tree

::: explanation
Both ends were already shrunk to the same vertex of the small graph. The contraction removed this edge,
so it does not exist there. We contract only when the two sets are different and both in *B*(*T*).
:::
::::

:::: quiz {#q:a04-ib-bottleneck}
Which work for one tree gives the term $m \log n$?

- [x] The `FIND-SET` calls of the edge checks
- [ ] The `UNION` calls of the contractions
- [ ] Undoing the contractions

::: explanation
There are $\O(m)$ finds, each in time $\O(\log n)$. The fewer than $n$ unions cost only
$\O(n \log n)$, and undoing the contractions costs $\O(n)$.
:::
::::

## More

Sample exam question 4 also asks for the complexity of the modified algorithm. The short answer for
PERFECTBLOSSOM has three numbers: $\O(n)$ augmentations, and between two of them $\O(m)$ finds and $\O(n)$ unions.
