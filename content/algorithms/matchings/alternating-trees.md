---
title: Alternating trees
course: algorithms
chapter: matchings
order: 3
lectures: [a04]
goal: Grow an M-alternating tree from an exposed vertex, tell A(T) from B(T), and say what EXTEND and AUGMENT do and cost.
needs: [algorithms/matchings/berge]
stage: taught
priority: must
long: true # two procedures, each with input, effect, cost and a stepper, plus the definition
status: reviewed
---

The basic algorithm needs an augmenting path, but it does not say how to find one. The
lecture's idea: start at one exposed vertex $r$ and keep all alternating paths from it in one
tree. Here is the lecture's picture. Thick edges are in the matching, dashed edges are not.

```graph id=a04-alt-tree-opening widget=figure
caption: The lecture's tree with root $r$. Thick edges are in $M$, dashed edges are not. On the way from $r$ to any vertex, dashed and thick edges take turns.
intent: From the lecture (algorithms/04 p14 and p15), same shape and the same solid (here thick) and dashed edges. The vertex numbers are new.
layout: fixed
r @(0, 1)
1 @(1, 2); 2 @(2, 2); 3 @(1, 0); 4 @(2, 0)
5 @(3, 3); 6 @(4, 3); 7 @(3, 1); 8 @(4, 1)
9 @(5, 3); 10 @(6, 3); 11 @(5, 2); 12 @(6, 2); 13 @(5, 1); 14 @(6, 1); 15 @(5, 0); 16 @(6, 0)
r -- 1 [class=dashed]; 1 -- 2 [class=matched]; r -- 3 [class=dashed]; 3 -- 4 [class=matched]
2 -- 5 [class=dashed]; 5 -- 6 [class=matched]; 2 -- 7 [class=dashed]; 7 -- 8 [class=matched]
6 -- 9 [class=dashed]; 9 -- 10 [class=matched]
8 -- 11 [class=dashed]; 11 -- 12 [class=matched]; 8 -- 13 [class=dashed]; 13 -- 14 [class=matched]; 8 -- 15 [class=dashed]; 15 -- 16 [class=matched]
mark path: r--1 1--2 2--7 7--8 8--15 15--16
```

Walk from $r$ to [[fig:a04-alt-tree-opening#path|vertex 16]]: dashed, thick, dashed, thick,
dashed, thick. Every vertex of the tree is reached this way.

Vertices like 2 and 8 are reached by a thick edge, so a path goes on from them along a dashed
edge. Below they are called *B*(*T*). If it leads to an exposed vertex outside the tree, we have an
[[def:alternating-path|augmenting path]]. If it leads to a covered vertex, the tree grows by
that vertex and its partner. The lecture calls these two moves AUGMENT and EXTEND.

## Alternating trees

::: definition {#def:alternating-tree title="M-alternating tree, A(T) and B(T)" defines="M-alternating tree, alternating tree, A(T), B(T)" source="algorithms/04 p14"}
Let $M$ be a matching. We call a rooted tree $T$ (with root $r$) **$M$-alternating** if $T$ is a
subgraph of $G$ and the following holds:

- (a) every vertex of $T$ other than $r$ is covered by an edge of $M \cap E(T)$
- (b) for every vertex $v \in V(T)$, the path from $r$ to $v$ is $M$-alternating

**$A(T)$** – vertices of $T$ at odd distance from $r$ (note: no branching in vertices of
$A(T)$!)

**$B(T)$** – vertices of $T$ at even distance from $r$ (note: $\abs{B(T)} = \abs{A(T)} + 1$)
:::

::: intuition
Every path down from $r$ alternates, and every vertex except $r$ has its partner in the tree.
*A*(*T*) holds the odd levels, *B*(*T*) the even levels with $r$. A vertex of *A*(*T*) has exactly
one child: its partner. So the vertices other than $r$ come in pairs.
:::

In the lecture's construction the root $r$ is always $M$-exposed (04 p16, p18), and the two
notes rely on this. If $r$ had a partner in the tree, that partner would sit at distance 1, in
*A*(*T*), and could have many children. Then *A*(*T*) branches and the count 9 = 8 + 1 below
breaks.

The lecture fills the two kinds of vertices differently. The second panel breaks rule (a).

```graph id=a04-alt-tree-ab widget=figure
caption: Panel "alternating tree": the vertices of A(T) (odd numbers) and of B(T) (r and the even numbers) have two different fills. Panel "not alternating": vertex 3 has no thick tree edge.
intent: First panel from the lecture (algorithms/04 p14), where A(T) and B(T) are filled in two colours. The second panel is a new non-example.
layout: fixed
panel: alternating tree
r @(0, 1) [class=color1]
1 @(1, 2) [class=color2]; 2 @(2, 2) [class=color1]; 3 @(1, 0) [class=color2]; 4 @(2, 0) [class=color1]
5 @(3, 3) [class=color2]; 6 @(4, 3) [class=color1]; 7 @(3, 1) [class=color2]; 8 @(4, 1) [class=color1]
9 @(5, 3) [class=color2]; 10 @(6, 3) [class=color1]; 11 @(5, 2) [class=color2]; 12 @(6, 2) [class=color1]; 13 @(5, 1) [class=color2]; 14 @(6, 1) [class=color1]; 15 @(5, 0) [class=color2]; 16 @(6, 0) [class=color1]
r -- 1 [class=dashed]; 1 -- 2 [class=matched]; r -- 3 [class=dashed]; 3 -- 4 [class=matched]
2 -- 5 [class=dashed]; 5 -- 6 [class=matched]; 2 -- 7 [class=dashed]; 7 -- 8 [class=matched]
6 -- 9 [class=dashed]; 9 -- 10 [class=matched]
8 -- 11 [class=dashed]; 11 -- 12 [class=matched]; 8 -- 13 [class=dashed]; 13 -- 14 [class=matched]; 8 -- 15 [class=dashed]; 15 -- 16 [class=matched]
mark A: 1 3 5 7 9 11 13 15
mark B: r 2 4 6 8 10 12 14 16
panel: not alternating
r @(0, 0); 1 @(1, 0); 2 @(2, 0); 3 @(3, 0) [class=current]
r -- 1 [class=dashed]; 1 -- 2 [class=matched]; 2 -- 3 [class=dashed]
```

In the first panel, the [[fig:a04-alt-tree-ab#A|odd vertices]] form *A*(*T*). Each has one
child, its partner. The [[fig:a04-alt-tree-ab#B|other 9 vertices]] form *B*(*T*): $r$ and 8
partners, so 9 = 8 + 1. The tree branches only in *B*(*T*), as at vertex 8. In the second
panel, vertex 3 has no partner in the tree: rule (a) fails.

## Two cases for an edge that leaves the tree

The lecture's construction starts with an exposed root $r$. It must be exposed: an augmenting
path needs both ends exposed, and the tree path starts at $r$. Take an edge *vw* with $v$ in
*B*(*T*) and $w$ outside $T$. There are two cases.

1. $w$ is $M$-covered. Then we can extend $T$ by *vw* and the edge covering $w$.
2. $w$ is $M$-exposed. Then the unique alternating path from $r$ to $v$, together with *vw*,
   forms an $M$-augmenting path.

```graph id=a04-alt-tree-cases widget=figure
caption: The lecture's graph with a tree grown from the exposed vertex $a$. The vertices of [[fig:a04-alt-tree-cases#A|A(T)]] and of [[fig:a04-alt-tree-cases#B|B(T)]] have two different fills. Tree edges outside $M$ are dashed, edges outside the tree are muted. The edge $hg$ is case 1 and the edge $hi$ is case 2.
intent: New figure on the lecture's graph and matching (algorithms/04 p3), illustrating the two cases of algorithms/04 p15. The tree is the one grown in the run at the end of this page.
layout: fixed
a @(0, 3) [class="color1 current"]; d @(1.85, 3) [class=color2]; g @(3.5, 3)
b @(0, 1.6) [class=color2]; e @(1.8, 1.6) [class=color1]; h @(3.6, 1.55) [class=color1]; j @(5.4, 1.45)
c @(0, 0) [class=color1]; f @(1.8, 0) [class=color2]; i @(3.45, 0) [class=current]
a -- d [class=dashed]; a -- b [class=dashed]; d -- g [class=muted]; b -- d [class=muted]; d -- e [class=matched]; d -- h [class=muted]; b -- e [class=muted]; b -- c [class=matched]
c -- e [class=muted]; e -- f [class=dashed]; e -- h [class=muted]; f -- h [class=matched]; g -- h [class=highlight]; g -- j [class=matched]; h -- j [class=muted]; h -- i [class=highlight]; i -- j [class=muted]
mark T: a--b b--c a--d d--e e--f f--h
mark A: b d f
mark B: a c e h
mark case1: g--h g--j
mark case2: h--i
mark P: a--d d--e e--f f--h h--i
```

[[fig:a04-alt-tree-cases#T|The tree]] has $h$ in *B*(*T*).
[[fig:a04-alt-tree-cases#case1|The edge from $h$ to $g$]] is case 1: $g$ is covered by *gj*.
[[fig:a04-alt-tree-cases#case2|The edge from $h$ to $i$]] is case 2: $i$ is exposed. The tree
path from $a$ to $h$ ends with the thick edge *fh*, and *hi* continues it. Both ends are
exposed, so [[fig:a04-alt-tree-cases#P|the path $a, d, e, f, h, i$]] is augmenting. It is the
path of [[algorithms/matchings/berge|the page on Berge's theorem]].

## EXTEND: grow the tree

The lecture starts with $T = (\set{r}, \emptyset)$, so *A*(*T*) is empty and *B*(*T*) holds only
$r$. Case 1 grows it.

::: algorithm {#alg:extend title="EXTEND" source="algorithms/04 p16"}
**Input:** $vw \in E$ s.t. $v \in B(T)$, $w \notin V(T)$, $w$ is $M$-covered. **Output:** a
bigger tree $T$.

```pseudo
EXTEND(vw):
    z ← vertex of G s.t. wz ∈ M                  // @mate
    T ← T ∪ {vw, wz}                              // @grow
    A(T) ← A(T) ∪ {w},  B(T) ← B(T) ∪ {z}         // @sides
    return T                                      // @return
```
:::

::: intuition
EXTEND hangs two edges below $v$: the dashed edge to $w$ and the thick edge from $w$ to its
partner $z$. Then $w$ sits at odd distance, in *A*(*T*), and $z$ at even distance, in *B*(*T*).
Every path down from $r$ still alternates.
:::

- **What it does:** it adds a covered neighbour of the tree and that neighbour's partner.
- **Input:** an edge *vw* from a vertex of *B*(*T*) to a covered vertex outside $T$.
- **Effect:** $T$ gains 2 vertices and 2 edges, one vertex in each of *A*(*T*) and *B*(*T*). $M$
  does not change.
- **Cost:** constant time. Our remark, not on the slide: the lecture stores each vertex's
  neighbour in $M$ (04 p20), so line 1 is one lookup. If $T$ is stored as a parent pointer and
  an A/B label per vertex, lines 2 and 3 set four entries.

```graph id=a04-extend-step widget=stepper
caption: One call EXTEND($ef$) on the lecture's graph, one step per line of the pseudocode. The vertices of [[fig:a04-extend-step#A|A(T)]] and of [[fig:a04-extend-step#B|B(T)]] have two different fills.
intent: New figure on the lecture's graph and matching (algorithms/04 p3). The tree before the call is the one after EXTEND(ab) and EXTEND(ad).
layout: fixed
a @(0, 3) [class="color1 current"]; d @(1.85, 3) [class=color2]; g @(3.5, 3)
b @(0, 1.6) [class=color2]; e @(1.8, 1.6) [class=color1]; h @(3.6, 1.55); j @(5.4, 1.45)
c @(0, 0) [class=color1]; f @(1.8, 0); i @(3.45, 0)
a -- d [class=dashed]; a -- b [class=dashed]; d -- g [class=muted]; b -- d [class=muted]; d -- e [class=matched]; d -- h [class=muted]; b -- e [class=muted]; b -- c [class=matched]
c -- e [class=muted]; e -- f [class=muted]; e -- h [class=muted]; f -- h [class="matched muted"]; g -- h [class=muted]; g -- j [class="matched muted"]; h -- j [class=muted]; h -- i [class=muted]; i -- j [class=muted]
mark A: b d f
mark B: a c e h
mark vw: e--f
mark wz: f--h
mark z: h
step: Before: A(T) = {b, d} and B(T) = {a, c, e}. The input is ef: e is in B(T), f is outside T and covered.
unclass muted: e--f
class highlight: e--f
step: Line 1: z = h, because fh is in M.
class current: h
step: Line 2: T gains the edges ef and fh.
unclass highlight: e--f
class dashed: e--f
unclass muted: f--h
step: Line 3: f joins A(T) and h joins B(T). Now 3 against 4 vertices.
unclass current: h
class color2: f
class color1: h
```

In step 1 the input is [[fig:a04-extend-step#vw|the edge $vw = ef$]]. Line 1 finds
[[fig:a04-extend-step#z|$z = h$]], and line 2 adds [[fig:a04-extend-step#wz|the edge $wz = fh$]].

## AUGMENT: enlarge the matching

Case 2 ends the search with a swap along the augmenting path.

::: algorithm {#alg:matching-augment title="AUGMENT (matchings)" source="algorithms/04 p16"}
**Input:** $vw \in E$ s.t. $v \in B(T)$, $w \notin V(T)$, $w$ is $M$-exposed. **Output:** a
bigger matching $M$ (and we have to start constructing $T$ from scratch).

```pseudo
AUGMENT(vw):
    P ← the path obtained by attaching vw to the path from r to v in T    // @path
    M ← M Δ E(P)                                                         // @swap
    return M                                                             // @return
```
:::

::: intuition
The tree path from $r$ to $v$ alternates and ends with a thick edge, or is empty when $v = r$.
The dashed edge *vw* continues it to the exposed $w$. So $P$ is augmenting, and the swap from
Berge's theorem adds one edge to $M$.
:::

- **What it does:** it swaps the matching along the tree path from $r$ to $v$ plus the edge *vw*.
  Line 2 keeps the edges that lie in exactly one of $M$ and $E(P)$: that is what Δ means.
- **Input:** an edge *vw* from a vertex of *B*(*T*) to an exposed vertex outside $T$.
- **Effect:** $M$ grows by one edge, and $r$ and $w$ become covered. The tree is thrown away;
  the next tree starts from scratch.
- **Cost:** $\O(n)$. The lecture bounds an augmentation by the length of the path (04 p20), and
  a path has at most $n - 1$ edges. Walking back from $v$ to $r$ follows the parent pointers.

The lecture adds the costs up (04 p20). Growing one tree considers each edge once: $\O(m)$.
Each augmentation removes two exposed vertices, so there are at most $n/2$ of them. In total
$\O(nm)$.

```graph id=a04-augment-step widget=stepper
caption: One call AUGMENT($hi$) on the lecture's graph, one step per line of the pseudocode. The ring on $a$ marks the root, the ring on $i$ the new neighbour: both are exposed.
intent: New figure on the lecture's graph and matching (algorithms/04 p3). The tree before the call is the one after EXTEND(ab), EXTEND(ad) and EXTEND(ef); P is the path of the Berge page.
layout: fixed
a @(0, 3) [class="color1 current"]; d @(1.85, 3) [class=color2]; g @(3.5, 3)
b @(0, 1.6) [class=color2]; e @(1.8, 1.6) [class=color1]; h @(3.6, 1.55) [class=color1]; j @(5.4, 1.45)
c @(0, 0) [class=color1]; f @(1.8, 0) [class=color2]; i @(3.45, 0)
a -- d [class=dashed]; a -- b [class=dashed]; d -- g [class=muted]; b -- d [class=muted]; d -- e [class=matched]; d -- h [class=muted]; b -- e [class=muted]; b -- c [class=matched]
c -- e [class=muted]; e -- f [class=dashed]; e -- h [class=muted]; f -- h [class=matched]; g -- h [class=muted]; g -- j [class="matched muted"]; h -- j [class=muted]; h -- i [class=muted]; i -- j [class=muted]
mark vw: h--i
mark P: a--d d--e e--f f--h h--i
mark ends: a i
step: Before: the input is hi. h is in B(T), i is outside T and exposed (ringed).
unclass muted: h--i
class highlight: h--i
class current: i
step: Line 1: P is the tree path a, d, e, f, h plus the edge hi.
unclass highlight: h--i
class path: a--d d--e e--f f--h h--i
step: Line 2: swap along P. de and fh leave M; ad, ef and hi join it.
unclass matched: d--e f--h
unclass dashed: a--d e--f
class matched: a--d e--f h--i
class dashed: d--e f--h
step: M has 5 edges and covers every vertex. The tree is dropped.
unclass path: a--d d--e e--f f--h h--i
unclass dashed: a--b d--e f--h
unclass color1: a c e h
unclass color2: b d f
unclass current: a i
unclass muted: d--g b--d d--h b--e c--e e--h g--h g--j h--j i--j
class visited: a b c d e f g h i j
```

In step 1 the input is [[fig:a04-augment-step#vw|the edge $vw = hi$]]. In step 2,
[[fig:a04-augment-step#P|the path $P$]] has 5 edges, 2 of them in $M$. Its
[[fig:a04-augment-step#ends|two ends]] are exposed. The swap gives $4 - 2 + 3 = 5$ edges.

## A whole tree, start to finish

Now both moves together, from $T = (\set{a}, \emptyset)$: EXTEND while the new neighbour is
covered, AUGMENT as soon as it is exposed.

```graph id=a04-alt-tree-run widget=stepper
caption: Growing an alternating tree from $a$ on the lecture's graph: three calls of EXTEND, then one AUGMENT. The vertices of [[fig:a04-alt-tree-run#A|A(T)]] and of [[fig:a04-alt-tree-run#B|B(T)]] have two different fills; the ring marks the root.
intent: New run on the lecture's graph and matching (algorithms/04 p3), with the start and the two procedures of algorithms/04 p16. The order of the edges is our choice.
layout: fixed
a @(0, 3); d @(1.85, 3); g @(3.5, 3)
b @(0, 1.6); e @(1.8, 1.6); h @(3.6, 1.55); j @(5.4, 1.45)
c @(0, 0); f @(1.8, 0); i @(3.45, 0)
a -- d; a -- b; d -- g; b -- d; d -- e [class=matched]; d -- h; b -- e; b -- c [class=matched]
c -- e; e -- f; e -- h; f -- h [class=matched]; g -- h; g -- j [class=matched]; h -- j; h -- i; i -- j
mark A: b d f
mark B: a c e h
step: Start: T = ({a}, ∅). A(T) is empty, B(T) = {a}.
class color1: a
class current: a
step: EXTEND(ab): b is covered by bc. b joins A(T), c joins B(T).
class dashed: a--b
class color2: b
class color1: c
step: EXTEND(ad): d is covered by de. d joins A(T), e joins B(T).
class dashed: a--d
class color2: d
class color1: e
step: EXTEND(ef): f is covered by fh. f joins A(T), h joins B(T).
class dashed: e--f
class color2: f
class color1: h
step: AUGMENT(hi): i is exposed. Swap along a, d, e, f, h, i: M has 5 edges.
unclass dashed: a--b a--d e--f
unclass matched: d--e f--h
class matched: a--d e--f h--i
unclass color1: a c e h
unclass color2: b d f
unclass current: a
class visited: a b c d e f g h i j
```

After step 4, [[fig:a04-alt-tree-run#A|3 vertices]] lie in *A*(*T*) and
[[fig:a04-alt-tree-run#B|4 vertices]] in *B*(*T*): 4 = 3 + 1. Another order of the edges, say
*hg* before *hi*, grows a different tree.

::: pitfall
EXTEND adds two vertices, not one. The new neighbour $w$ goes to *A*(*T*), its partner $z$ to
*B*(*T*). A tree grows only from *B*(*T*): a path enters a vertex of *A*(*T*) by a dashed edge,
so it must leave by its thick edge, and that edge is already in the tree.
:::

::: pitfall
After AUGMENT the old tree is not $M$-alternating any more. In the stepper above, $h$ is now
covered by *hi*, which is not a tree edge, so rule (a) fails. The root $a$ is covered too.
The next tree starts from scratch at an exposed vertex.
:::

## Check yourself

:::: quiz {#q:a04-which-procedure}
$v$ is in *B*(*T*), $w$ is not in $T$, and *wz* is an edge of $M$. Which call comes next?

- [x] EXTEND(*vw*)
- [ ] AUGMENT(*vw*)
- [ ] Neither: *vw* cannot be used

::: explanation
$w$ is covered by *wz*, so this is case 1. EXTEND adds *vw* and *wz* to $T$. AUGMENT needs
$w$ to be exposed.
:::
::::

:::: quiz {#q:a04-extend-count}
Before a call of EXTEND, *A*(*T*) has 3 vertices. How many vertices do *A*(*T*) and *B*(*T*) have
after the call?

- [ ] 4 and 4
- [x] 4 and 5
- [ ] 3 and 5

::: explanation
Before the call *B*(*T*) has one vertex more than *A*(*T*), so 4. EXTEND adds $w$ to *A*(*T*) and
$z$ to *B*(*T*): 4 and 5.
:::
::::

:::: quiz {#q:a04-augment-length}
AUGMENT(*vw*) is called and $v$ is at distance 4 from $r$ in $T$. How many edges does $P$ have,
and how does $M$ change?

- [ ] 4 edges; $M$ grows by one
- [x] 5 edges; $M$ grows by one
- [ ] 5 edges; $M$ grows by two

::: explanation
The tree path from $r$ to $v$ has 4 edges, 2 of them in $M$. With *vw*, $P$ has 5 edges, 3 of
them outside $M$. The swap removes 2 and adds 3.
:::
::::

## More

The next page puts the two procedures into a loop, PERFECTBIPARTITE (04 p18): it calls EXTEND
or AUGMENT while some edge leaves *B*(*T*), and it starts a new tree after each AUGMENT.

The two cases ignore an edge between two vertices of *B*(*T*). In the run above, $c$ and $e$ are
both in *B*(*T*), and the edge *ce* closes the odd cycle $a, b, c, e, d$ with the two tree paths.
In a bipartite graph such an edge cannot exist (04 p19). In general graphs the blossom pages
handle it.

```graph id=a04-bb-edge widget=figure
caption: The tree from $a$ after EXTEND($ab$) and EXTEND($ad$); $c$ and $e$ are in B(T). The edge $ce$ joins them and closes [[fig:a04-bb-edge#C|an odd cycle]] of 5 edges.
intent: New figure on the lecture's graph and matching (algorithms/04 p3); forward pointer to the odd cycles of algorithms/04 p22.
layout: fixed
a @(0, 3) [class="color1 current"]; d @(1.85, 3) [class=color2]; g @(3.5, 3)
b @(0, 1.6) [class=color2]; e @(1.8, 1.6) [class=color1]; h @(3.6, 1.55); j @(5.4, 1.45)
c @(0, 0) [class=color1]; f @(1.8, 0); i @(3.45, 0)
a -- d [class=dashed]; a -- b [class=dashed]; d -- g [class=muted]; b -- d [class=muted]; d -- e [class=matched]; d -- h [class=muted]; b -- e [class=muted]; b -- c [class=matched]
c -- e [class=highlight]; e -- f [class=muted]; e -- h [class=muted]; f -- h [class="matched muted"]; g -- h [class=muted]; g -- j [class="matched muted"]; h -- j [class=muted]; h -- i [class=muted]; i -- j [class=muted]
mark C: a--b b--c c--e d--e a--d
```

Such an edge can also stop the search too early. Below, the tree from $r$ grows by $a, b$ and
by $c, d$. Every edge at *B*(*T*) then ends in *A*(*T*) or is the edge *bd* inside *B*(*T*). No
edge leads out of the tree, so a search that knows only the two cases gives up. Yet $G$ has the
perfect matching *xa*, *bd*, *rc*. The tree is not frustrated in the sense of 04 p19, because
of the edge *bd*.

```graph id=a04-stuck-tree widget=figure
caption: M is $ab$, $cd$ (thick); $r$ and $x$ are exposed (ringed). The tree from $r$ has A(T) = {a, c} and B(T) = {r, b, d}. No edge joins B(T) to a vertex outside the tree, yet $xa$, $bd$, $rc$ is a perfect matching.
intent: New figure, not in the lecture: a general graph where the bipartite search stops although a perfect matching exists (the situation of sample exam Q4.3); the cause is the edge bd inside B(T).
layout: fixed
x @(0, 1) [class=current]; a @(1, 1) [class=color2]; b @(2, 1) [class=color1]
r @(0, 0) [class="color1 current"]; c @(1, 0) [class=color2]; d @(2, 0) [class=color1]
x -- a; r -- a [class=dashed]; a -- b [class=matched]; r -- c [class=dashed]; c -- d [class=matched]; b -- d [class=highlight]
```
