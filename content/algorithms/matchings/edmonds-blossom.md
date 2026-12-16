---
title: Edmonds' blossom algorithm
course: algorithms
chapter: matchings
order: 7
lectures: [a04]
goal: Write PERFECTBLOSSOM from memory, prove it correct from Lemmas A, B and C, and count its augmentation, contraction and extension steps.
needs: [algorithms/matchings/blossoms]
priority: must
stage: taught
long: true # an algorithm with a player, a definition, a lemma and a two-part proof with three walkthroughs
status: reviewed
---

The two graphs below differ in one edge. The same alternating tree from $r$ is stuck in both: no
edge leaves *B*(*T*) to a vertex outside the tree. Which graph has a perfect matching?

```graph id=a04-eb-opening widget=figure
caption: Thick edges are in $M$, dashed edges are tree edges outside $M$. The vertices of B(T) = {r, b, g} and of A(T) = {a, f} have two different fills; the ringed vertices $r$ and $u$ are exposed. Panel "graph 1" has the edge $fu$, panel "graph 2" has $au$ instead.
intent: New figure, not in the lecture: two contrasting inputs for PERFECTBLOSSOM (algorithms/04 p30), one for line 8 and one for line 16. They are small versions of the lecture's tree on p28, with the names r, a, b, f, u of the odd-cycles page.
layout: fixed
panel: graph 1
r @(0, 0.5) [class="color1 current"]; a @(0.95, 0.5) [class=color2]; b @(1.9, 0.5) [class=color1]
f @(2.8, 1) [class=color2]; g @(2.8, 0) [class=color1]; u @(3.75, 1) [class=current]
r -- a [class=dashed]; a -- b [class=matched]; b -- f [class=dashed]; f -- g [class=matched]; b -- g
f -- u
mark bg: b--g
mark out: f--u
mark P: r--a a--b b--g f--g f--u
panel: graph 2
r @(0, 0.5) [class="color1 current"]; a @(0.95, 0.5) [class=color2]; b @(1.9, 0.5) [class=color1]
f @(2.8, 1) [class=color2]; g @(2.8, 0) [class=color1]; u @(1.9, 1.2) [class=current]
r -- a [class=dashed]; a -- b [class=matched]; b -- f [class=dashed]; f -- g [class=matched]; b -- g
a -- u
```

Only graph 1 has one: *ra*, *bg*, *fu*. In both graphs the edge *bg* closes
[[def:blossom|a blossom]]. Shrink it to one vertex $C$, which lies in *B*(*T*). In graph 1 the
edge to $u$ now starts at $C$, and we can augment. In graph 2 it still starts at $a$, and the
tree stays stuck.

Edmonds' algorithm does this shrinking inside the tree search. It adds one case to
[[alg:perfect-bipartite|the bipartite algorithm]]: an edge between two vertices of *B*(*T*).

## The algorithm

::: algorithm {#alg:perfect-blossom title="PERFECTBLOSSOM (Edmonds' blossom algorithm)" source="algorithms/04 p30"}
PERFECTBLOSSOM($G, M$)

**Input:** graph $G$ and a matching $M$ of $G$

```pseudo
G_init ← G
T ← ({r}, ∅)                  // where r is M-exposed @init
while there exists vw ∈ E s.t. v ∈ B(T) and w ∉ A(T) do
    if w is M-exposed in G (and w ≠ r) then
        M ← AUGMENT(vw)                              // @augment
        M ← M extended to G_init,  G ← G_init        // @expand
        if there is no M-exposed vertex in G then
            return M                                 // @perfect
        else
            T ← ({r}, ∅)      // where r is M-exposed @restart
    else // w is M-covered in G (or w = r)
        if w ∉ V(T) then
            T ← EXTEND(vw)                           // @extend
        else // w ∈ B(T)
            (G, M, T) ← CONTRACT(vw)                 // @contract
error no perfect matching     // T is frustrated @frustrated
```
:::

::: intuition
Grow a tree from an exposed root. An edge from *B*(*T*) to an exposed vertex: augment, undo all
contractions, start a new tree. To a covered vertex outside: extend. To another vertex of *B*(*T*):
shrink the blossom. Only edges into *A*(*T*) left: give up.
:::

What is new compared with the bipartite algorithm:

- **Line 1** stores the input graph, because CONTRACT changes $G$.
- **Line 3** also accepts an edge with both ends in *B*(*T*). It skips only edges into *A*(*T*).
- **Line 6** brings the matching back to the input graph. We undo the contractions, the last one
  first. Each time [[lem:matching-lemma-a|Lemma A]] adds edges of the cycle to $M$.
- **Lines 11–15.** "Or $w = r$" matters: the root is exposed, but it is in the tree. An edge to
  it closes a blossom, so line 15 calls [[alg:contract-blossom|CONTRACT]]. Then $C$ is the new
  root.

Our remark: line 2 needs an exposed vertex. If the input $M$ is already perfect, return it.

Here are lines 5 and 6 on the lecture's tree, right after its blossom was contracted.

```graph id=a04-eb-expand widget=stepper
caption: The lecture's tree after CONTRACT($vw$). AUGMENT swaps along [[fig:a04-eb-expand#P|the path r, a, C, u]], then line 6 undoes the contraction. Thick edges are in $M$, dashed edges are tree edges outside $M$, ringed vertices are exposed.
intent: Continues the lecture's example (algorithms/04 p28, "u can now be used for augmentation") with lines 5 and 6 of p30. Same vertex names and positions as a04-contract-run.
layout: fixed
r @(0, 2) [class="color1 current"]
a @(1, 2.5) [class=color2]; c @(1, 1.5) [class=color2]; d @(2, 1.5) [class=color1]
C @(3.2, 2.5) [class=color1]
g @(5, 3) [class=color2]; h @(6, 3) [class=color1]
i @(5, 2.5) [class=color2]; j @(6, 2.5) [class=color1]; k @(5, 2) [class=color2]; l @(6, 2) [class=color1]; m @(5, 1.5) [class=color2]; n @(6, 1.5) [class=color1]
u @(3, 1) [class=current]
r -- a [class=dashed]; a -- C [class=matched]; r -- c [class=dashed]; c -- d [class=matched]
C -- g [class=dashed]; g -- h [class=matched]
C -- i [class=dashed]; i -- j [class=matched]; C -- k [class=dashed]; k -- l [class=matched]; C -- m [class=dashed]; m -- n [class=matched]
C -- u [class=muted]
mark P: r--a a--C C--u
step: The edge Cu leads from B(T) to the exposed u. M has 6 edges.
unclass muted: C--u
class highlight: C--u
step: Line 5, AUGMENT(Cu): ra and Cu join M, aC leaves it. M has 7 edges.
unclass highlight: C--u
unclass dashed: r--a C--g C--i C--k C--m r--c
unclass matched: a--C
class matched: r--a C--u
unclass current: r u
unclass color1: r C d h j l n
unclass color2: a c g i k m
step: Line 6: undo the contraction. Cu becomes fu, and be and vw join M. M has 9 edges and covers all 18 vertices.
remove C
b @(2, 2.5); e @(3, 3); v @(4, 3); f @(3, 2); w @(4, 2)
a -- b; b -- e [class=matched]; e -- v; v -- w [class=matched]; b -- f; f -- w
v -- g; w -- i; w -- k; w -- m; f -- u [class=matched]
```

## A full run

The player runs the algorithm on the lecture's graph and matching. The run contracts three times,
and each blossom contains the one before.

```graph id=a04-eb-player widget=player
caption: PERFECTBLOSSOM on the lecture's graph and matching of four edges. One tree with root $a$, three nested contractions, one augmentation.
intent: New run on the lecture's graph and matching (algorithms/04 p3) with the algorithm of algorithms/04 p30. The vertex and edge order fix the choices.
algo: perfect-blossom
layout: fixed
a @(0, 3); d @(1.85, 3); g @(3.5, 3)
b @(0, 1.6); e @(1.8, 1.6); h @(3.6, 1.55); j @(5.4, 1.45)
c @(0, 0); f @(1.8, 0); i @(3.45, 0)
a -- d; a -- b; d -- g; b -- d; d -- e [class=matched]; d -- h; b -- e; b -- c [class=matched]
c -- e; e -- f; e -- h; f -- h [class=matched]; g -- h; g -- j [class=matched]; h -- j; h -- i; i -- j
```

1. EXTEND adds $d$, $e$ and then $b$, $c$. The edge *ec* joins two vertices of *B*(*T*):
   contract $a, d, e, c, b$ to $C_1$. It contains the root, so $C_1$ is the new root.
2. EXTEND adds $g$, $j$ and $h$, $f$. The edge from $C_1$ to $f$ closes a blossom with $h$:
   contract to $C_2$. The edge from $C_2$ to $j$ closes one with $g$: contract to $C_3$.
3. The exposed $i$ is a neighbour of $C_3$: AUGMENT. Line 6 undoes $C_3$, $C_2$, $C_1$.
   $M$ has 5 edges and covers all 10 vertices: line 8.

## Derived graphs

Inside the loop, $G$ is the input graph with some cycles shrunk. The lecture gives names to such
graphs and their vertices.

::: definition {#def:derived-graph title="Derived graphs and pseudovertices" defines="derived graph, ordinary vertex, pseudovertex, S(v)" source="algorithms/04 p31"}
Take $G'$ obtained from $G$ by contracting some odd cycles. We call $G'$ a **derived graph**.
There are two possible types of a vertex $v \in V(G')$:

1. $v \in V(G)$ – **ordinary vertex**
2. $v$ is obtained by contracting a cycle – **pseudovertex**

Each pseudovertex $v$ has an associated set $S(v) \subseteq V(G)$: those vertices of $G$ which
were (possibly recursively) shrunk to $v$. For ordinary vertices of $G$ we put $S(v) = \set{v}$.

Observation: each $S(v)$ is of an odd size.
:::

::: intuition
*S*(*v*) lists the original vertices hidden inside $v$. A contracted cycle may contain
pseudovertices; then we collect everything inside them. An odd number of odd sizes adds up to an
odd size.
:::

```graph id=a04-derived-graph widget=stepper
caption: The first two contractions of the run above. In step 3 the pseudovertex C2 hides 7 vertices of $G$, and $g$, $j$, $i$ are ordinary.
intent: New figure on the lecture's graph (algorithms/04 p3) for the definition of algorithms/04 p31. The cycles are those of the player run.
layout: fixed
a @(0, 3); d @(1.85, 3); g @(3.5, 3)
b @(0, 1.6); e @(1.8, 1.6); h @(3.6, 1.55); j @(5.4, 1.45)
c @(0, 0); f @(1.8, 0); i @(3.45, 0)
a -- d; a -- b; d -- g; b -- d; d -- e; d -- h; b -- e; b -- c
c -- e; e -- f; e -- h; f -- h; g -- h; g -- j; h -- j; h -- i; i -- j
step: G has 10 ordinary vertices. The marked cycle a, d, e, c, b has 5 vertices.
class cycle: a--d d--e c--e b--c a--b
step: Contract it to C1: S(C1) = {a, b, c, d, e}, size 5. The next cycle is C1, h, f.
merge a b c d e -> C1 [class=highlight]
class cycle: C1--h f--h C1--f
step: Contract it to C2: S(C2) = {a, b, c, d, e, f, h}, size 5 + 1 + 1 = 7.
merge C1 f h -> C2 [class=highlight]
```

## Lemma C: when giving up is right

::: lemma {#lem:matching-lemma-c title="Lemma C" source="algorithms/04 p31"}
Let $G'$ be a derived graph of $G$, $M'$ a matching of $G'$, and $T$ an $M'$-alternating tree of
$G'$ s.t. no element of $A(T)$ is a pseudovertex. If $T$ is frustrated, then $G$ has no perfect
matching.
:::

::: intuition
A frustrated tree in the small graph is evidence about the original graph, under one condition:
every vertex of *A*(*T*) is an original vertex, not a shrunk cycle.
:::

The lecture states this without proof. The figure shows that the condition on *A*(*T*) is needed.

```graph id=a04-lemma-c widget=figure
caption: Panel "lemma applies": graph 2 after its contraction, T is frustrated and A(T) = {a} is ordinary; graph 2 has no perfect matching. Panel "C in A(T)": again a frustrated tree, but A(T) = {C} is a pseudovertex. Panel "same graph, C expanded": it has the perfect matching ad, be, cf.
intent: New figure for Lemma C (algorithms/04 p31). The third panel is the lecture's triangle with three pendant vertices (04 p25) with the names and positions of a04-tight-cycle.
layout: fixed
panel: lemma applies
r @(0, 0) [class="color1 current"]; a @(1, 0) [class=color2]; C @(2, 0) [class=color1]; u @(1, 1) [class=current]
r -- a [class=dashed]; a -- C [class=matched]; a -- u
panel: C in A(T)
d @(1, 2.5) [class="color1 current"]; C @(1, 1) [class=color2]; e @(-0.4, 0) [class=color1]; f @(2.4, 0) [class=current]
d -- C [class=dashed]; C -- e [class=matched]; C -- f
panel: same graph, C expanded
a @(1, 1.5); b @(0.4, 0.5); c @(1.6, 0.5); d @(1, 2.5); e @(-0.4, 0); f @(2.4, 0)
a -- b [class=cycle]; b -- c [class=cycle]; c -- a [class=cycle]
a -- d [class=matched]; b -- e [class=matched]; c -- f [class=matched]
```

## Correctness and step count

::: proposition {#prop:perfect-blossom title="Correctness and step count of PERFECTBLOSSOM" source="algorithms/04 p32; algorithms/04 p33"}
<!-- REVIEW: slide 04 p32 writes "if the algorithm halts, then G has no perfect matching"; the algorithm also halts at line 8, so line 16 is named here -->
**Correctness.**

- Invariant: $M$ is a matching.
- If the algorithm halts at line 16, then $G$ has no perfect matching.

**Counting the steps.** PERFECTBLOSSOM on a graph with $n$ vertices makes

- $\O(n)$ augmentation steps,
- $\O(n^2)$ contraction steps,
- $\O(n^2)$ tree-extension steps.
:::

::: intuition
Both answers are right: what line 8 returns is a perfect matching, and the error in line 16 is
true. There are few augmentations, and between two of them the graph shrinks, or the tree grows,
only linearly often.
:::

## Why it is correct

First the matching: we **maintain an invariant** over the lines that change $G$, $M$ or $T$.

:::: walkthrough {for=prop:perfect-blossom}
```graph id=a04-eb-invariant widget=stepper
caption: The run on graph 1. Thick edges are in $M$, dashed edges are tree edges outside $M$. The vertices of A(T) and of B(T) have two different fills; ringed vertices are exposed.
intent: New figure for the correctness argument of algorithms/04 p32, on graph 1 of the opening.
layout: fixed
r @(0, 0.5) [class="color1 current"]; a @(0.95, 0.5); b @(1.9, 0.5)
f @(2.8, 1); g @(2.8, 0); u @(3.75, 1) [class=current]
r -- a; a -- b [class=matched]; b -- f; f -- g [class=matched]; b -- g; f -- u
mark M: a--b f--g
mark tree: r--a a--b b--f f--g
mark cyc: b--f f--g b--g
step: Lines 1–2: M is the input matching, T is only the root r.
step: Line 13, twice: EXTEND(ra), EXTEND(bf). M does not change.
class dashed: r--a b--f
class color2: a f
class color1: b g
step: Line 15: CONTRACT(bg). fg leaves M.
merge b f g -> C [class=color1]
mark P: r--a a--C C--u
step: Line 5: AUGMENT(Cu). aC leaves M, ra and Cu join it.
unclass dashed: r--a
unclass matched: a--C
class matched: r--a C--u
unclass current: r u
unclass color1: r C
unclass color2: a
step: Line 6: undo the contraction. Cu becomes fu, and bg joins M.
remove C
b @(1.9, 0.5); f @(2.8, 1); g @(2.8, 0)
a -- b; b -- f; f -- g; b -- g [class=matched]; f -- u [class=matched]
step: Lines 7–8: no vertex is exposed. Return M.
class visited: r a b f g u
```

::: step
We show: $M$ is always a matching of the current graph $G$, and $T$ is an $M$-alternating tree of
$G$ whenever line 3 is tested. At the first test [[fig:a04-eb-invariant#M|$M$]] is the input, a
matching by assumption. $T$ is a single exposed vertex $r$.
:::

::: step
Line 13 does not change $M$. [[alg:extend|EXTEND]] hangs *vw* and the edge of $M$ at $w$ below
$v$, so [[fig:a04-eb-invariant#tree|$T$]] stays $M$-alternating. This is what the lecture calls
"by construction".
:::

::: step
Line 15 changes all three. By [[lem:matching-lemma-b|Lemma B]], the new $M$ is a matching of the
new $G$, and the new $T$ is an $M$-alternating tree of it. Here *bg* closes the blossom
$b, f, g$.
:::

::: step
Line 5 swaps $M$ along [[fig:a04-eb-invariant#P|the path]] from $r$ to the exposed $w$. $T$ was
$M$-alternating at line 3, so the path is augmenting. As in [[thm:berge|Berge's theorem]], the
swap gives a matching of $G$ with one edge more. Here 2 after 1. Now $r$ is covered: the old $T$
is no longer $M$-alternating.
:::

::: step
Line 6 undoes the contractions, the last one first. Each time Lemma A turns the matching of *G*/*C*
into a matching of $G$ with the same number of exposed vertices. At the end $M$ is a matching
of $G_{\rm init}$. Before line 3 is tested again, line 10 replaces $T$ by a single exposed vertex.
:::

::: step
So $M$ is always a matching. Line 8 runs directly after line 6, so there $G$ is
$G_{\rm init}$. Line 7 found no exposed vertex. So the returned $M$ is a perfect matching of
the input graph. Here $M$ is *ra*, *bg*, *fu*.
:::
::::

Then the error message: we **check the hypotheses of Lemma C** at line 16.

:::: walkthrough {for=prop:perfect-blossom}
```graph id=a04-eb-error widget=stepper
caption: The run on graph 2, which ends at line 16. The vertices of A(T) and of B(T) have two different fills; $r$ and $u$ are exposed (ringed at the start).
intent: New figure for the second half of the correctness argument of algorithms/04 p32, on graph 2 of the opening.
layout: fixed
r @(0, 0.5) [class="color1 current"]; a @(0.95, 0.5) [class=color2]; b @(1.9, 0.5) [class=color1]
f @(2.8, 1) [class=color2]; g @(2.8, 0) [class=color1]; u @(1.9, 1.2) [class=current]
r -- a [class=dashed]; a -- b [class=matched]; b -- f [class=dashed]; f -- g [class=matched]; b -- g; a -- u
mark cyc: b--f f--g b--g
step: The input graph and the last contraction before line 16.
class cycle: b--f f--g b--g
step: Line 16: every edge at B(T) = {r, C} ends in A(T) = {a}.
merge b f g -> C [class=color1]
mark atB: r--a a--C
class highlight: r--a a--C
step: The only pseudovertex C is in B(T). The vertex a is ordinary.
unclass highlight: r--a a--C
mark A: a
unclass current: r u
class current: C
step: C is at distance 2 from r, as b was. The vertex a keeps its side.
class highlight: r--a a--C
step: Lemma C: r, S(C) = {b, f, g} and u would each need a as a partner. Graph 2 has no perfect matching.
unclass current: C
unclass highlight: r--a a--C
class muted: a
class rejected: r--a a--C a--u
```

::: step
Suppose the algorithm halts at line 16. Since the last time $G$ was $G_{\rm init}$, only CONTRACT
changed it. So $G$ is a derived graph of $G_{\rm init}$; our remark: possibly with no contraction
at all. Here one contraction, of [[fig:a04-eb-error#cyc|the cycle $b, f, g$]].
:::

::: step
The loop has ended, so the condition of line 3 fails: no edge leads from *B*(*T*) to a vertex
outside *A*(*T*). So [[fig:a04-eb-error#atB|every edge at *B*(*T*)]] has its other end in
*A*(*T*). That is the definition of [[def:frustrated-tree|a frustrated tree]].
:::

::: step
No vertex of [[fig:a04-eb-error#A|*A*(*T*)]] is a pseudovertex. Line 6 removes all pseudovertices
before a new tree starts. By Lemma B each new one is in *B*(*T*). EXTEND adds only vertices
from outside $T$, and these are ordinary. Here $a$ is ordinary.
:::

::: step
CONTRACT moves no other vertex to the other side. The only child of a vertex of *A*(*T*) is its
partner in $M$. On the cycle, this partner is on the cycle too. So what hangs below the cycle
hangs from vertices of *B*(*T*), at even distance from $r$ like $C$. All distances change by an
even number.
:::

::: step
Line 3 was just tested, so by the invariant $M$ is a matching of $G$ and $T$ an $M$-alternating
tree. With steps 1 to 4, all
hypotheses of [[lem:matching-lemma-c|Lemma C]] hold. So $G_{\rm init}$ has no perfect matching,
and the error message is right.
:::
::::

::: proof {title="Proof of correctness" for=prop:perfect-blossom}
<!-- REVIEW: slide 04 p32 states the invariant for M only; the part about T is added because Lemma B, AUGMENT and Lemma C need it. It holds at line 3, not between lines 5 and 10 -->
*Invariant: $M$ is always a matching of the current graph $G$, and whenever line 3 is tested, $T$
is an $M$-alternating tree of $G$.* By Lemma B and construction:

- Lines 1–2: $M$ is the input matching and $T = (\set{r}, \emptyset)$ with $r$ $M$-exposed.
- Line 13: EXTEND does not change $M$, and $T$ stays $M$-alternating by construction.
- Line 15: Lemma B.
- Lines 5–6, 10: $T$ was $M$-alternating at line 3, so AUGMENT swaps $M$ along an $M$-augmenting
  path of $G$, and $M$ stays a matching of $G$. The old $T$ is no longer $M$-alternating, since
  $r$ is covered, and it is not used again. By Lemma A, applied to the contracted cycles from the last to the first, $M$ extends
  to a matching of $G_{\text{init}}$ with the same number of exposed vertices. If
  the loop goes on, line 10 sets $T = (\set{r}, \emptyset)$ with $r$ $M$-exposed before line 3 is
  tested again.

Line 8 is reached with $G = G_{\text{init}}$ and no $M$-exposed vertex, so the returned $M$ is a
perfect matching.

*If the algorithm halts at line 16, then $G_{\text{init}}$ has no perfect matching.* Line 3
was just tested, so $M$ is a matching of $G$ and $T$ is an $M$-alternating tree of $G$. The current
graph $G$ is a derived graph of $G_{\text{init}}$. The condition of line 3 fails, so every edge
having one end in $B(T)$ has the other end in $A(T)$: $T$ is frustrated. No element of $A(T)$ is
a pseudovertex:

- each tree starts in $G_{\text{init}}$, which has no pseudovertices;
- CONTRACT puts its new pseudovertex into $B(T)$ by Lemma B, so all vertices outside $T$ are
  ordinary, and EXTEND adds only such vertices;
- CONTRACT moves no other vertex between $A(T)$ and $B(T)$: the only child of a vertex of $A(T)$
  is its partner in $M$, and for a vertex of the cycle this partner is on the cycle too. So the
  tree below the cycle hangs from vertices of the cycle that are in $B(T)$, at even distance from
  $r$ like $C$, and all distances change by an even number.

By Lemma C, $G_{\text{init}}$ has no perfect matching.
:::

## Why the steps are few

The proof **finds a number that each step decreases**: exposed vertices for AUGMENT, vertices of
$G$ for CONTRACT, vertices outside $T$ for EXTEND.

:::: walkthrough {for=prop:perfect-blossom}
```graph id=a04-eb-count widget=stepper
caption: One round of PERFECTBLOSSOM on a graph with 8 vertices. Thick edges are in $M$, dashed edges are tree edges outside $M$. The vertices of A(T) and of B(T) get two different fills.
intent: New figure for the step count of algorithms/04 p33, a graph whose only tree from r needs EXTEND, CONTRACT, EXTEND and AUGMENT.
layout: fixed
r @(0, 1.8); a @(0, 0.3); b @(1.1, 0.3); g @(2.2, 0.3)
f @(1.65, 1.05); h @(1.65, 1.8); j @(2.7, 1.8); u @(3.75, 1.8)
r -- a; a -- b [class=matched]; b -- f; f -- g [class=matched]; b -- g; f -- h; h -- j [class=matched]; j -- u
mark exp: r u
mark cyc: b--f f--g b--g
step: r and u are exposed. The augmentation of this round covers both.
class current: r u
step: The tree after EXTEND(ra) and EXTEND(bf). The edge bg closes a blossom. G has 8 vertices.
class dashed: r--a b--f
class color1: r b g
class color2: a f
class highlight: b--g
step: CONTRACT(bg): G has 6 vertices. Still 3 vertices are outside T.
merge b f g -> C [class=color1]
mark out: h j u
step: EXTEND(Ch): h and j join T. Only u is outside T.
class dashed: C--h
class color2: h
class color1: j
mark out: u
step: AUGMENT(ju) and line 6: M covers all 8 vertices. The next tree would start again with all of G.
remove C
unclass current: r u
unclass dashed: r--a
unclass color1: r j
unclass color2: a h
b @(1.1, 0.3); f @(1.65, 1.05); g @(2.2, 0.3)
unclass matched: h--j
class matched: r--a j--u
a -- b; b -- f; f -- g; b -- g [class=matched]; f -- h [class=matched]
class visited: r a b f g h j u
```

::: step
AUGMENT covers [[fig:a04-eb-count#exp|two exposed vertices]], $r$ and $w$. No other line changes
their number. Line 6: Lemma A. CONTRACT: $M$ covers all but one vertex of the cycle inside it,
and $C$ is exposed exactly when that vertex was. So there are at most $n/2$ augmentations.
:::

::: step
Now look at the steps between two augmentations. One tree grows, and at its start $G$ is
$G_{\rm init}$ with $n$ vertices. CONTRACT shrinks [[fig:a04-eb-count#cyc|an odd cycle]], which
has at least 3 vertices, to one vertex. So $G$ loses at least 2 vertices.
:::

::: step
No other step before the next line 6 changes $G$, and at least one vertex remains. So one tree
has at most $(n-1)/2$ contractions: $\O(n)$. Here 8 vertices became 6.
:::

::: step
EXTEND takes 2 vertices from outside $T$ into $T$. CONTRACT merges only vertices of $T$, so
[[fig:a04-eb-count#out|the number outside]] never grows. It starts at $n - 1$. So one tree has at
most $(n-1)/2$ extensions: $\O(n)$. Here 7, 5, 3, then 1.
:::

::: step
Each tree ends with an augmentation or at line 16, so the number of trees is at
most $n/2 + 1$. Multiply by the bound for one tree: $\O(n^2)$ contraction steps, and as many
extension steps. So the loop also ends.
:::
::::

::: proof {title="Proof of the step count" for=prop:perfect-blossom}
- $\O(n)$ augmentation steps: each augmentation decreases the number of exposed vertices by 2.
  EXTEND, CONTRACT and line 6 do not change this number, so there are at most $n/2$
  augmentations, and at most $n/2 + 1$ trees.
- $\O(n^2)$ contraction steps: each contraction step decreases the number of vertices of $G$, by
  at least 2. Only line 6 increases it, so there are at most $(n-1)/2 = \O(n)$ contraction
  steps between two augmentations.
- $\O(n^2)$ tree-extension steps: each extension step decreases the number of vertices not in
  $T$, by 2. CONTRACT does not change this number, so there are at most $(n-1)/2 = \O(n)$
  extension steps between two augmentations.
:::

::: pitfall
These are numbers of steps, not a running time. One contraction changes $G$, $M$ and $T$, and
its cost depends on the data structures.
:::

## Check yourself

:::: quiz {#q:a04-eb-edge-to-root}
In the first tree, $v$ is in *B*(*T*) and *vr* is an edge of $G$ outside the tree. The root $r$ is
$M$-exposed. What does PERFECTBLOSSOM do with *vr*?

- [ ] AUGMENT(*vr*), because $r$ is exposed
- [ ] Nothing, because $r$ is in the tree
- [x] CONTRACT(*vr*), because $r$ is in *B*(*T*)

::: explanation
Line 4 asks for an exposed $w$ with $w \neq r$. The root is in *B*(*T*) at distance 0, so *vr*
closes an odd cycle, and line 15 contracts it. The new vertex $C$ is the new, exposed root.
:::
::::

:::: quiz {#q:a04-eb-pseudo-size}
CONTRACT shrinks a cycle with 5 vertices: two pseudovertices with $\abs{S(v)} = 3$ and three
ordinary vertices. How large is $S(C)$?

- [ ] 5
- [ ] 7
- [x] 9

::: explanation
$S(C)$ collects the original vertices inside: $3 + 3 + 1 + 1 + 1 = 9$, again an odd number.
:::
::::

:::: quiz {#q:a04-eb-lemma-c-where}
Why may we apply Lemma C at line 16?

- [x] Every pseudovertex of the current graph is in *B*(*T*)
- [ ] The current graph has no pseudovertices
- [ ] The current graph is bipartite

::: explanation
Lemma C allows pseudovertices, but not in *A*(*T*). CONTRACT always puts the new pseudovertex into
*B*(*T*), and it never moves to *A*(*T*).
:::
::::

## More

Sample exam question 4 asks for this page: change PERFECTBIPARTITE so that it works for general
graphs, with all auxiliary functions. The auxiliary functions are EXTEND, AUGMENT and CONTRACT.
