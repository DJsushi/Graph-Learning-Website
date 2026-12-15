---
title: Blossoms and CONTRACT
course: algorithms
chapter: matchings
order: 6
lectures: [a04]
goal: Recognise a blossom and its stem in an alternating tree, run CONTRACT on an edge vw, and state Lemma B.
needs: [algorithms/matchings/odd-cycles]
stage: taught
priority: must
status: reviewed
---

Here is the lecture's picture of what the alternating tree finds in a general graph. Thick edges
are in $M$, dashed edges are tree edges outside $M$. The root $r$ is exposed. One more edge, *45*,
joins two vertices of the tree.

```graph id=a04-blossom-opening widget=figure
caption: The lecture's blossom: [[fig:a04-blossom-opening#C|an odd cycle of 7 edges]] hangs on [[fig:a04-blossom-opening#stem|a stem from $r$]] of 4 edges. The edge [[fig:a04-blossom-opening#vw|*45*]] is not a tree edge; it joins two vertices of B(T).
intent: From the lecture (algorithms/04 p27), the same 7-cycle with a stem of 4 edges, and the same solid (here thick) and dashed edges. The vertex names other than r are new, and the lecture does not single out the edge vw.
layout: fixed
b @(2, 1); 1 @(1.62, 1.78); 2 @(0.78, 1.97); 3 @(0.1, 1.43); 4 @(0.1, 0.57); 5 @(0.78, 0.03); 6 @(1.62, 0.22)
s @(3, 1); q @(4, 1); p @(5, 1); r @(6, 1) [class=current]
r -- p [class=dashed]; p -- q [class=matched]; q -- s [class=dashed]; s -- b [class=matched]
b -- 1 [class=dashed]; 1 -- 2 [class=matched]; 2 -- 3 [class=dashed]; 3 -- 4 [class=matched]
b -- 6 [class=dashed]; 6 -- 5 [class=matched]; 4 -- 5 [class=highlight]
mark C: b--1 1--2 2--3 3--4 4--5 5--6 6--b
mark stem: r--p p--q q--s s--b
mark vw: 4--5
mark B: r q b 2 4 5
```

Count the distances from $r$. The vertices [[fig:a04-blossom-opening#B|$r$, $q$, $b$, 2, 4
and 5]] are at even distance, so they lie in *B*(*T*). The edge *45* joins two of them. With
the tree path 4, 3, 2, 1, $b$, 6, 5 it closes a cycle of 7 edges. Edmonds called such a cycle a
blossom, and the tree path from $r$ to it the stem.

## Blossoms and stems

::: definition {#def:blossom title="Blossom and stem" defines="blossom, stem" source="algorithms/04 p27"}
**blossom** – odd-length cycles, consisting of

- a path in $T$
- an edge $vw$ with $v, w \in B(T)$

connected to the root of $T$ by a **stem** (a path in $T$, starting in $r$)
:::

::: intuition
Two vertices of *B*(*T*) are joined by an edge outside the tree. The tree path between them plus
that edge is a cycle, and it is odd. The stem is the tree path from the root to this cycle.
:::

The cycle is odd because $v$ and $w$ both lie at even distance from $r$. Their two tree paths
meet at one vertex and then run apart; the two parts have the same parity. With *vw* the cycle
gets an odd number of edges. The second panel shows that both ends must be in *B*(*T*).

```graph id=a04-blossom-def widget=figure
caption: Panel "blossom": $d$ and $f$ are in B(T), and $df$ closes the cycle $b, c, d, f, e$ with 5 edges; the stem is $r, a, b$. Panel "not a blossom": $d$ is in B(T) but $e$ is in A(T), and $de$ closes the cycle $b, c, d, e$ with 4 edges.
intent: New example and non-example, not in the lecture. Vertices of B(T) and of A(T) have two different fills, as on the lecture's slides (algorithms/04 p14).
layout: fixed
panel: blossom
r @(0, 1) [class="color1 current"]; a @(1, 1) [class=color2]; b @(2, 1) [class=color1]
c @(3, 1.6) [class=color2]; d @(4, 1.6) [class=color1]; e @(3, 0.4) [class=color2]; f @(4, 0.4) [class=color1]
r -- a [class=dashed]; a -- b [class=matched]; b -- c [class=dashed]; c -- d [class=matched]; b -- e [class=dashed]; e -- f [class=matched]
d -- f [class=highlight]
panel: not a blossom
r @(0, 1) [class="color1 current"]; a @(1, 1) [class=color2]; b @(2, 1) [class=color1]
c @(3, 1.6) [class=color2]; d @(4, 1.6) [class=color1]; e @(3, 0.4) [class=color2]; f @(4, 0.4) [class=color1]
r -- a [class=dashed]; a -- b [class=matched]; b -- c [class=dashed]; c -- d [class=matched]; b -- e [class=dashed]; e -- f [class=matched]
d -- e [class=highlight]
```

## CONTRACT: shrink the blossom

The lecture's remedy from [[lem:matching-lemma-a|Lemma A]] is to contract the odd cycle. CONTRACT
does this for a blossom, and it changes the graph, the matching and the tree at once.

::: algorithm {#alg:contract-blossom title="CONTRACT" source="algorithms/04 p29"}
**Input:** edge $vw$ s.t. $v, w \in B(T)$

```pseudo
CONTRACT(vw):
    P ← the path between v and w in T                     // @path
    C ← P ∪ {vw}                  // the odd-length cycle  @cycle
    M ← M \ E(C)                                          // @match
    G ← G/C,  T ← T/C                                     // @contract
    return (G, M, T)          // all three are modified    @return
```
:::

::: intuition
Find the blossom's cycle, drop its matching edges, and shrink it to one vertex in both $G$ and
$T$. The matching edges of the stem stay, so the new vertex is covered as the old cycle was.
:::

- **What it does:** it replaces the blossom of *vw* by one vertex $C$, as in
  [[def:cycle-contraction|*G*/*C*]].
- **Input:** an edge *vw* outside the tree with both ends in *B*(*T*).
- **Effect:** $G$ loses $\abs{V(C)} - 1$ vertices. $M$ loses the edges inside $C$; every other
  edge of $M$ stays.

Here is the lecture's example. It is the tree of the
[[algorithms/matchings/odd-cycles|page on odd cycles]], and $u$ is exposed.

```graph id=a04-contract-run widget=stepper
caption: CONTRACT($vw$) on the lecture's tree, one step per line. Vertices of B(T) and of A(T) have two different fills; the ringed vertices $r$ and $u$ are exposed. Thick edges are in $M$, dashed edges are tree edges outside $M$, muted edges are not in the tree.
intent: From the lecture (algorithms/04 p28): the same tree before and after the contraction, with the same vertex names and positions as a04-odd-opening. The split into lines of CONTRACT (04 p29) is ours.
layout: fixed
r @(0, 2) [class="color1 current"]
a @(1, 2.5) [class=color2]; b @(2, 2.5) [class=color1]; c @(1, 1.5) [class=color2]; d @(2, 1.5) [class=color1]
e @(3, 3) [class=color2]; v @(4, 3) [class=color1]; g @(5, 3) [class=color2]; h @(6, 3) [class=color1]
f @(3, 2) [class=color2]; w @(4, 2) [class=color1]
i @(5, 2.5) [class=color2]; j @(6, 2.5) [class=color1]; k @(5, 2) [class=color2]; l @(6, 2) [class=color1]; m @(5, 1.5) [class=color2]; n @(6, 1.5) [class=color1]
u @(3, 1) [class=current]
r -- a [class=dashed]; a -- b [class=matched]; r -- c [class=dashed]; c -- d [class=matched]
b -- e [class=dashed]; e -- v [class=matched]; b -- f [class=dashed]; f -- w [class=matched]
v -- g [class=dashed]; g -- h [class=matched]
w -- i [class=dashed]; i -- j [class=matched]; w -- k [class=dashed]; k -- l [class=matched]; w -- m [class=dashed]; m -- n [class=matched]
v -- w [class=muted]; f -- u [class=muted]
mark vw: v--w
mark P: e--v b--e b--f f--w
mark C: b--e e--v v--w w--f f--b
mark stem: r--a a--b
step: Input: the edge vw. Both v and w are in B(T), at distance 4 from r.
unclass muted: v--w
class highlight: v--w
step: Line 1: P is the tree path v, e, b, f, w with 4 edges.
class path: e--v b--e b--f f--w
step: Line 2: C is P plus vw, an odd cycle of 5 edges. The stem is r, a, b.
unclass path: e--v b--e b--f f--w
unclass highlight: v--w
class cycle: b--e e--v v--w w--f b--f
step: Line 3: ev and fw leave M. M now has 6 edges, and ab is the only one at C.
unclass matched: e--v f--w
step: Line 4: contract C in G and in T. G has 14 vertices; C is in B(T) at distance 2 from r.
merge b e v w f -> C [class=color1]
```

In [[fig:a04-contract-run#P|step 2]], $P$ runs from $v$ up to $b$ and down to $w$. Together with
[[fig:a04-contract-run#vw|*vw*]] it gives [[fig:a04-contract-run#C|the cycle $C$]], and
[[fig:a04-contract-run#stem|the stem $r, a, b$]] connects it to the root. After line 4, the
edges from $v$ and $w$ to $g$, $i$, $k$, $m$ leave $C$, and the muted edge *fu* becomes an edge
from $C$ to $u$. The lecture's comment: $u$ can now be used for augmentation.

## Lemma B: the result is again a tree search

::: lemma {#lem:matching-lemma-b title="Lemma B" source="algorithms/04 p29"}
Let $(G', M', T') \gets \text{CONTRACT}(vw)$. Then the following is true:

- $M'$ is a matching of $G'$
- $T'$ is an $M'$-alternating tree of $G'$
- $C \in B(T')$
:::

::: intuition
After CONTRACT we are in the same situation as before, only in a smaller graph. The search can
go on with EXTEND and AUGMENT, and the new vertex $C$ may grow the tree.
:::

The lecture states this without proof. Check it on the last step of the stepper. $M'$ has 6
edges and no two share a vertex: only *aC* meets $C$. $T'$ has 13 vertices, 6 in *A*(*T'*)
and 7 in *B*(*T'*), and every path down from $r$ alternates. $C$ is at distance 2 from $r$, so
$C$ is in *B*(*T'*). Its neighbour $u$ is outside $T'$ and exposed, so
[[alg:matching-augment|AUGMENT]]($Cu$) applies.

::: pitfall
CONTRACT needs both ends of *vw* in *B*(*T*). An edge from *B*(*T*) to *A*(*T*) closes an even
cycle, as in the panel "not a blossom".
:::

## Check yourself

:::: quiz {#q:a04-blossom-which-edge}
In the stepper above, which edge is a valid input for CONTRACT?

- [ ] *fu*
- [x] *vw*
- [ ] *ab*

::: explanation
CONTRACT needs an edge with both ends in *B*(*T*). $v$ and $w$ are at distance 4 from $r$. The
edge *fu* starts at $f$, which is in *A*(*T*), and *ab* is a tree edge.
:::
::::

:::: quiz {#q:a04-blossom-size}
$G$ has 20 vertices, and CONTRACT($vw$) finds a blossom whose cycle has 7 vertices. How many
vertices does $G'$ have?

- [ ] 13
- [x] 14
- [ ] 19

::: explanation
The 7 vertices of $C$ become one vertex, so $G'$ has $20 - 7 + 1 = 14$ vertices.
:::
::::

:::: quiz {#q:a04-blossom-matched}
How many edges of $M$ does line 3 remove in the opening figure?

- [ ] 2
- [x] 3
- [ ] 4

::: explanation
The cycle has 7 edges: *12*, *34* and *56* are thick, the other 4 are not in $M$. Line 3 removes
the 3 thick ones. The edge *sb* of the stem stays and covers the new vertex.
:::
::::

## More

The name comes from J. Edmonds: "Paths, trees and flowers". Canad. J. Math. 17: 449–467, 1965.
The next page puts CONTRACT into PERFECTBLOSSOM, the algorithm for perfect matchings in
general graphs (04 p30–33).
