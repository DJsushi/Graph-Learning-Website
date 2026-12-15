---
title: Augmenting paths and Berge's theorem
course: algorithms
chapter: matchings
order: 2
lectures: [a04]
goal: Recognise M-alternating and M-augmenting paths, prove Berge's theorem in both directions, and state the basic matching algorithm.
needs: [algorithms/matchings/matchings, algorithms/flows/augmenting-paths]
stage: taught
priority: must
long: true # Berge's proof has two directions, so two walkthroughs with 12 steps
status: reviewed
---

Here is the lecture's graph again, with the same four thick edges. We cannot add a fifth edge:
the two [[def:perfect-matching|exposed vertices]] $a$ and $i$ are not adjacent. Yet the graph has a matching with five
edges. How do we get there from the thick edges?

```graph id=a04-augment-opening widget=figure
caption: The lecture's matching (thick) and a path from $a$ to $i$ (marked). Along the path, edges outside and inside the matching take turns.
intent: Lecture graph and matching from algorithms/04 p3, as on the previous page. The path a d e f h i is new.
layout: fixed
a @(0, 3) [class=current]; d @(1.85, 3); g @(3.5, 3)
b @(0, 1.6); e @(1.8, 1.6); h @(3.6, 1.55); j @(5.4, 1.45)
c @(0, 0); f @(1.8, 0); i @(3.45, 0) [class=current]
a -- d [class=highlight]; a -- b; d -- g; b -- d; d -- e [class="matched highlight"]; d -- h; b -- e; b -- c [class=matched]
c -- e; e -- f [class=highlight]; e -- h; f -- h [class="matched highlight"]; g -- h; g -- j [class=matched]; h -- j; h -- i [class=highlight]; i -- j
mark M: b--c d--e f--h g--j
mark P: a--d d--e e--f f--h h--i
mark ends: a i
```

Walk along [[fig:a04-augment-opening#P|the marked path]] from $a$ to $i$. It uses an edge
outside the matching, then one inside, and so on. It starts and ends outside the matching, at
[[fig:a04-augment-opening#ends|the two exposed vertices]]. So it has one edge outside more than
inside: 3 against 2.

Swap the two kinds of edges along the path. The two matched edges leave, the three others come
in. We get a matching with five edges. Such a path is called augmenting. Berge's theorem says:
a matching is [[def:matching|maximum]] exactly when no augmenting path exists.

## Alternating and augmenting paths

::: definition {#def:alternating-path title="M-alternating and M-augmenting paths" defines="M-alternating, M-alternating path, M-augmenting, M-augmenting path" source="algorithms/04 p10"}
Given a matching $M$ of $G$, a path $P$ is **$M$-alternating** if its edges are alternately in
$M$ and not in $M$. If both ends of $P$ are distinct and $M$-exposed, we say that $P$ is
**$M$-augmenting**.
:::

::: intuition
On an alternating path, matched and unmatched edges take turns. An augmenting path is an
alternating path that starts and ends at two different exposed vertices. Its first and last
edges are unmatched.
:::

The lecture shows three paths. In each one, the thick edges form the matching $M$ and the graph
is only the path itself.

```graph id=a04-alternating-paths widget=figure
caption: Three M-alternating paths; thick edges are in M. Ringed ends are M-exposed. Only path 2 has both ends exposed, so only path 2 is M-augmenting.
intent: From the lecture (algorithms/04 p10), the three paths in the lecture's order; solid edges there are thick here. Vertex names and the rings on exposed ends are new.
layout: fixed
panel: path 1
1 @(0, 0); 2 @(1, 0); 3 @(2, 0); 4 @(3, 0); 5 @(4, 0); 6 @(5, 0); 7 @(6, 0) [class=current]
1 -- 2 [class=matched]; 2 -- 3; 3 -- 4 [class=matched]; 4 -- 5; 5 -- 6 [class=matched]; 6 -- 7
mark path1: 1--2 2--3 3--4 4--5 5--6 6--7
panel: path 2
1 @(0, 0) [class=current]; 2 @(1, 0); 3 @(2, 0); 4 @(3, 0); 5 @(4, 0); 6 @(5, 0) [class=current]
1 -- 2; 2 -- 3 [class=matched]; 3 -- 4; 4 -- 5 [class=matched]; 5 -- 6
panel: path 3
1 @(0, 0); 2 @(1, 0); 3 @(2, 0); 4 @(3, 0); 5 @(4, 0); 6 @(5, 0)
1 -- 2 [class=matched]; 2 -- 3; 3 -- 4 [class=matched]; 4 -- 5; 5 -- 6 [class=matched]
```

All three paths alternate. Path 1 has one end covered, path 3 has both ends covered. Both ends
of path 2 are exposed (ringed), so its first and last edges are unmatched. The lecture adds that
alternating paths play a similar role for matchings as
[[def:augmenting-path|augmenting paths]] do for maximum flows. There, too, we improve the
current solution along a path.

## Berge's theorem

::: theorem {#thm:berge title="Augmenting Path Theorem (Berge)" source="algorithms/04 p11"}
A matching $M$ in a graph $G$ is maximum iff there is no $M$-augmenting path.
:::

::: intuition
If an augmenting path exists, swapping along it gives a bigger matching. If a bigger matching
exists, comparing the two matchings reveals an augmenting path.
:::

## Why it is true

The direction ⇒ is shown in contrapositive form: we show that if an $M$-augmenting path exists,
then $M$ is not maximum. We take an $M$-augmenting path and **swap the
edges along it**: the result is a bigger matching, so $M$ was not maximum.

:::: walkthrough {for=thm:berge}
```graph id=a04-berge-flip widget=stepper
caption: Swapping a matching along an augmenting path, on the lecture's graph.
intent: Lecture graph and matching from algorithms/04 p3, drawn flatter than on the previous page to fit beside the steps. The path a d e f h i and the swap are new.
layout: fixed
a @(0.0, 1.8); d @(1.33, 1.8); g @(2.52, 1.8)
b @(0.0, 0.95); e @(1.3, 0.95); h @(2.59, 0.92); j @(3.89, 0.87)
c @(0.0, 0); f @(1.3, 0); i @(2.48, 0)
a -- d; a -- b; d -- g; b -- d; d -- e [class=matched]; d -- h; b -- e; b -- c [class=matched]
c -- e; e -- f; e -- h; f -- h [class=matched]; g -- h; g -- j [class=matched]; h -- j; h -- i; i -- j
mark M: b--c d--e f--h g--j
mark P: a--d d--e e--f f--h h--i
mark ends: a i
mark inner: d e f h
mark new: a--d e--f h--i
step: M is thick. P runs from a to i; both ends are exposed (ringed).
class highlight: a--d d--e e--f f--h h--i
class current: a i
step: P starts and ends outside M: 3 edges outside, 2 inside.
class muted: a--b d--g b--d d--h b--e b--c c--e e--h g--h g--j h--j i--j
step: Swap along P: the 2 matched edges leave, the 3 others come in.
unclass matched: d--e f--h
class matched: a--d e--f h--i
step: Each inner vertex still has exactly one thick edge.
class visited: d e f h
step: The new matching has 5 edges and covers all 10 vertices.
unclass muted: a--b d--g b--d d--h b--e b--c c--e e--h g--h g--j h--j i--j
unclass highlight: a--d d--e e--f f--h h--i
unclass current: a i
class visited: a b c g i j
```

::: step
Let [[fig:a04-berge-flip#P|$P$]] be an $M$-augmenting path. Its two ends are distinct and
[[fig:a04-berge-flip#ends|$M$-exposed]]. Here $P$ runs from $a$ to $i$.
:::

::: step
An exposed end lies on no edge of $M$. So the first and the last edge of $P$ are not in $M$.
The edges alternate, so $P$ has one edge outside $M$ more than inside. Here: 3 against 2.
:::

::: step
We invert membership of the edges of $P$ in $M$. The edges of $P$ that were in $M$ leave it.
The [[fig:a04-berge-flip#new|edges of $P$ outside $M$]] join it. Edges off $P$ stay as they
were.
:::

::: step
The result is still a matching. An [[fig:a04-berge-flip#inner|inner vertex]] of $P$ had its
one $M$-edge on $P$, so no $M$-edge off $P$. After the swap it has exactly one edge, the other
$P$-edge at it. The two ends were exposed and now get one edge each. No other vertex changes.
:::

::: step
The matching lost the $M$-edges of $P$ and gained one edge more than that. So it is bigger
than $M$ by one, and $M$ was not maximum. Here: $4 - 2 + 3 = 5$ edges, a perfect matching.
:::
::::

For ⇐ we take a bigger matching $N$ and look at the edges that are in exactly one of $M$ and
$N$. This is the **symmetric difference** $J = M \Delta N$. We show that it **splits into paths
and cycles**, and one of the paths is $M$-augmenting. The figure is the lecture's.

:::: walkthrough {for=thm:berge}
```graph id=a04-berge-symdiff widget=stepper
caption: The symmetric difference of two matchings M (thick) and N (dashed), on the lecture's example for this proof.
intent: From the lecture (algorithms/04 p12): same graph, M and N; the slide's column is turned on its side and the vertex names are new.
layout: fixed
1 @(0.0, 1.25); 3 @(0.97, 1.25); 5 @(1.94, 1.25); 9 @(3.88, 1.25)
7 @(2.42, 0.62); 8 @(3.4, 0.62)
2 @(0.0, 0); 4 @(0.97, 0); 6 @(1.94, 0); 10 @(3.88, 0)
1 -- 2; 1 -- 3 [class=matched]; 2 -- 4 [class=matched]; 3 -- 4; 3 -- 5; 4 -- 6; 5 -- 6
5 -- 7 [class=matched]; 6 -- 7; 7 -- 8; 5 -- 9; 6 -- 10; 8 -- 9; 8 -- 10; 9 -- 10 [class=matched]
mark M: 1--3 2--4 5--7 9--10
mark N: 1--2 3--4 5--6 7--8 9--10
mark J: 1--2 1--3 2--4 3--4 5--6 5--7 7--8
mark v: 5
mark cycle: 1--2 2--4 3--4 1--3
mark path: 6--5 5--7 7--8
mark ends: 6 8
step: M (thick, 4 edges) and a bigger matching N (dashed, 5 edges).
class dashed: 1--2 3--4 5--6 7--8 9--10
step: J keeps the edges in exactly one of M and N; the rest is muted.
class muted: 3--5 4--6 6--7 5--9 6--10 8--9 8--10 9--10
step: A vertex lies on at most one M-edge and one N-edge of J.
class current: 5
step: So J is made of paths and cycles.
unclass current: 5
class cycle: 1--2 2--4 3--4 1--3
class path: 5--6 5--7 7--8
step: Along a cycle, M and N alternate: the cycle is even.
class visited: 1 2 3 4
step: J has more N-edges than M-edges, so some path has more N-edges.
class highlight: 5--6 7--8
step: That path is M-augmenting: its ends are M-exposed.
class current: 6 8
```

::: step
Let $M$ be a matching which is not maximum. Then there is another matching
[[fig:a04-berge-symdiff#N|$N$]] with more edges. Here $M$ has 4 edges and $N$ has 5. The edge
$9\,10$ is in both.
:::

::: step
Let [[fig:a04-berge-symdiff#J|$J$]] be the set of edges that are in exactly one of $M$ and
$N$. Edges in both, like $9\,10$, are left out. Here $J$ has 7 edges.
:::

::: step
$M$ is a matching, so a vertex [[fig:a04-berge-symdiff#v|such as 5]] lies on at most one edge
of $M$. The same holds for $N$. So each vertex of $G$ is incident to at most two edges of $J$:
one from $M$ and one from $N$.
:::

::: step
In a graph where every vertex has degree at most two, each component is a path or a cycle
(possibly a single vertex). So $J$ is a collection of paths and cycles. Here: one cycle, one
path, and the isolated vertices 9 and 10.
:::

::: step
At each vertex of [[fig:a04-berge-symdiff#cycle|a cycle]], one edge is from $M$ and the other
from $N$. So edges of $M$ and $N$ alternate around the cycle. Then the cycle has as many
$M$-edges as $N$-edges, and its length is even. Here: 2 and 2.
:::

::: step
$J$ holds the $N$-edges outside $M$ and the $M$-edges outside $N$. Shared edges count on
neither side: $\abs{N \setminus M} = \abs{N} - \abs{M \cap N} > \abs{M} - \abs{M \cap N} = \abs{M \setminus N}$.
This uses $\abs{N} > \abs{M}$. Cycles are balanced (step 5), so some path has more $N$-edges
than $M$-edges. Here: 4 against 3.
:::

::: step
On [[fig:a04-berge-symdiff#path|that path]] the edges alternate, as at every vertex of $J$
(step 3). Having more $N$-edges, it starts and ends with one. An
[[fig:a04-berge-symdiff#ends|end]] has degree 1 in $J$. An $M$-edge at the end would lie
outside $J$, so in $N$ too: two $N$-edges at the end. So the end is $M$-exposed. Here: 6, 5,
7, 8.
:::
::::

::: proof {for=thm:berge}
⇒: Let $P$ be a $M$-augmenting path. By inverting membership of edges of $P$ in $M$ we obtain a
bigger matching.

⇐: Let $M$ be a matching which is not maximum, $N$ another matching such that
$\abs{N} > \abs{M}$ and consider $J = M \Delta N$.

- each vertex of $G$ is incident to at most two edges of $J$
- $J$ is a collection of paths and cycles
- all cycles in $J$ must be of even length (edges of $M$ and $N$ must alternate)
- since $\abs{N} > \abs{M}$, there must be at least one path with more edges from $N$ than
  from $M$
- this is an $M$ augmenting path
:::

The proof sorts the components of $J$. For any two matchings $M$ and $N$, a component of
$M \Delta N$ with at least one edge is of one of four kinds. Only the last kind is
$M$-augmenting.

```graph id=a04-symdiff-kinds widget=figure
caption: The four kinds of components of M Δ N with at least one edge. Thick edges are in M, dashed edges in N. Ringed vertices are M-exposed.
intent: New figure, not in the lecture. It sorts the cases of the proof of Berge's theorem (algorithms/04 p11).
layout: fixed
panel: even cycle
1 @(0, 1); 2 @(1, 1); 3 @(1, 0); 4 @(0, 0)
1 -- 2 [class=matched]; 2 -- 3 [class=dashed]; 3 -- 4 [class=matched]; 4 -- 1 [class=dashed]
panel: even path
1 @(0, 0); 2 @(1, 0); 3 @(2, 0); 4 @(3, 0); 5 @(4, 0)
1 -- 2 [class=matched]; 2 -- 3 [class=dashed]; 3 -- 4 [class=matched]; 4 -- 5 [class=dashed]
panel: more M-edges
1 @(0, 0); 2 @(1, 0); 3 @(2, 0); 4 @(3, 0)
1 -- 2 [class=matched]; 2 -- 3 [class=dashed]; 3 -- 4 [class=matched]
panel: more N-edges
1 @(0, 0) [class=current]; 2 @(1, 0); 3 @(2, 0); 4 @(3, 0) [class=current]
1 -- 2 [class=dashed]; 2 -- 3 [class=matched]; 3 -- 4 [class=dashed]
```

## The basic algorithm

Berge's theorem gives an algorithm at once: keep swapping along augmenting paths. When none is
left, the matching is maximum.

::: algorithm {#alg:matching-basic title="Basic algorithm for matchings" source="algorithms/04 p13"}
```pseudo
M ← ∅                                       // @init
while there is an M-augmenting path P do    // @loop
    extend M using P                        // @extend
return M                                    // @return
```
:::

::: intuition
"Extend $M$ using $P$" is the swap from the proof: the new matching is $M \Delta E(P)$. Each pass makes $M$ one edge larger. When
the loop stops, no augmenting path exists, so $M$ is maximum by Berge's theorem.
:::

The stepper runs the algorithm on the lecture's graph. The first four paths are single edges
between two exposed vertices. Then the only way on is a longer path.

```graph id=a04-basic-algorithm widget=stepper
caption: The basic algorithm on the lecture's graph: four short augmenting paths, one long one, then stop.
intent: New run on the lecture's graph (algorithms/04 p3). The choice of paths is ours; it passes through the lecture's matching bc de fh gj.
layout: fixed
a @(0, 3); d @(1.85, 3); g @(3.5, 3)
b @(0, 1.6); e @(1.8, 1.6); h @(3.6, 1.55); j @(5.4, 1.45)
c @(0, 0); f @(1.8, 0); i @(3.45, 0)
a -- d; a -- b; d -- g; b -- d; d -- e; d -- h; b -- e; b -- c
c -- e; e -- f; e -- h; f -- h; g -- h; g -- j; h -- j; h -- i; i -- j
mark long: a--d d--e e--f f--h h--i
step: M = ∅. Every vertex is exposed.
step: P = bc: one edge, both ends exposed. Extend: M = {bc}.
class matched: b--c
step: P = de. M has 2 edges.
class matched: d--e
step: P = fh. M has 3 edges.
class matched: f--h
step: P = gj. M has 4 edges: the lecture's matching. No single edge joins a and i.
class matched: g--j
class current: a i
step: A longer augmenting path from a to i (marked).
class highlight: a--d d--e e--f f--h h--i
step: Extend M using P: M has 5 edges.
unclass matched: d--e f--h
class matched: a--d e--f h--i
unclass highlight: a--d d--e e--f f--h h--i
unclass current: a i
step: No vertex is exposed, so no M-augmenting path exists. Return M.
class visited: a b c d e f g h i j
```

In step 6, [[fig:a04-basic-algorithm#long|the path from $a$ to $i$]] has 5 edges. The
lecture names two problems of this basic algorithm:

- how to efficiently find augmenting paths?
- how to efficiently recognize we already have a maximum matching?

Our remark, not on the slide: a matching has at most $\abs{V}/2$ edges, and each pass adds one.
So the loop runs at most $\abs{V}/2$ times. The running time is $\abs{V}/2$ times the cost of
finding one augmenting path.

::: pitfall
An alternating path is augmenting only if **both** ends are $M$-exposed and distinct. Swapping
along [[fig:a04-alternating-paths#path1|path 1]] of the lecture's picture keeps the size: it has 3 edges in $M$ and 3 outside.
Along path 3 the matching even shrinks, from 3 edges to 2.
:::

::: pitfall
A matching to which no edge can be added is called **maximal**. It need not be **maximum**
(largest). The lecture's matching $bc$,
$de$, $fh$, $gj$ admits no fifth edge, yet the path from $a$ to $i$ is augmenting.
:::

## Check yourself

```graph id=a04-ex-augmenting widget=exercise
task: select-edges
prompt: The thick edges form the lecture's matching $M$. Select an $M$-augmenting path.
check: is-augmenting-path
hint: Start at an exposed vertex. Leave it along an edge outside $M$, then take the thick edge at the next vertex.
solution: For example $a, d, e, f, h, i$. Another one is $a, b, c, e, d, g, j, i$.
layout: fixed
a @(0, 3); d @(1.85, 3); g @(3.5, 3)
b @(0, 1.6); e @(1.8, 1.6); h @(3.6, 1.55); j @(5.4, 1.45)
c @(0, 0); f @(1.8, 0); i @(3.45, 0)
a -- d; a -- b; d -- g; b -- d; d -- e [class=matched]; d -- h; b -- e; b -- c [class=matched]
c -- e; e -- f; e -- h; f -- h [class=matched]; g -- h; g -- j [class=matched]; h -- j; h -- i; i -- j
```

:::: quiz {#q:a04-augment-size}
An $M$-augmenting path contains 3 edges of $M$. How many edges does it have, and how large is
the matching after the swap?

- [ ] 6 edges; the matching keeps its size
- [x] 7 edges; the matching grows by one
- [ ] 7 edges; the matching grows by four

::: explanation
The path starts and ends outside $M$, so it has 4 edges outside $M$ and 3 inside: 7 in all.
The swap removes 3 edges and adds 4, so the matching grows by exactly one.
:::
::::

:::: quiz {#q:a04-symdiff-cycle}
$M$ and $N$ are matchings. A component of $M \Delta N$ is a cycle with 6 edges. How many of
its edges are in $M$?

- [ ] Any number from 1 to 5
- [x] Exactly 3
- [ ] Exactly 2

::: explanation
Each vertex of the cycle has one edge from $M$ and one from $N$, so the two kinds alternate
around the cycle. Half of the 6 edges are in $M$.
:::
::::

## More

In a graph that is not bipartite, an odd cycle can hide an augmenting path from a search, even
though a perfect matching exists. Below, $M = \set{ab}$ and $r, a, b, c$ is $M$-augmenting. A
search that goes $r, b, a$ around the triangle finds only neighbours of $a$ it has already seen;
the blossom pages handle this.

```graph id=a04-odd-cycle-block widget=figure
caption: A triangle r a b with a pendant c. M is the thick edge ab; r and c are exposed (ringed). The path r, a, b, c is M-augmenting, and ra, bc is a perfect matching.
intent: New figure, not in the lecture (forward pointer to algorithms/04 p22). A search entering the triangle as r, b, a misses the path r, a, b, c.
layout: fixed
r @(0, 0) [class=current]; a @(1, 0.6); b @(1, -0.6); c @(2, -0.6) [class=current]
r -- a; r -- b; a -- b [class=matched]; b -- c
```

The two problems at the end of the basic algorithm lead to the next pages: alternating trees
find augmenting paths, and the Tutte–Berge formula certifies that a matching is maximum.
