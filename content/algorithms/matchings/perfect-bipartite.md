---
title: Perfect matchings in bipartite graphs
course: algorithms
chapter: matchings
order: 4
lectures: [a04]
goal: Write PERFECTBIPARTITE from memory, explain why a stuck tree proves that a bipartite graph has no perfect matching, and derive O(nm).
needs: [algorithms/matchings/alternating-trees, theory/bipartite/odd-cycles]
stage: taught
priority: must
long: true # an algorithm with a player, a lemma and a running-time theorem, each with a walkthrough
status: reviewed
---

Here is the lecture's graph with six edges removed, so that it is bipartite. The thick edges
form a matching, and a tree grows from the exposed vertex $c$. It got stuck: every edge at
$c$, $e$ or $a$ leads back into the tree. Does this graph have a perfect matching?

```graph id=a04-pb-opening widget=figure
caption: The lecture's graph without the edges bd, dg, ce, eh, hj and ef. The tree from $c$ has A(T) = {b, d} and B(T) = {c, e, a}, in two different fills. The ringed vertices $c$ and $f$ are exposed.
intent: New figure on the lecture's graph and matching names (algorithms/04 p3), made bipartite by removing edges. It is the state where the run of PERFECTBIPARTITE (04 p18) stops on this graph.
layout: fixed
a @(0, 3) [class=color1]; d @(1.85, 3) [class=color2]; g @(3.5, 3)
b @(0, 1.6) [class=color2]; e @(1.8, 1.6) [class=color1]; h @(3.6, 1.55); j @(5.4, 1.45)
c @(0, 0) [class="color1 current"]; f @(1.8, 0) [class=current]; i @(3.45, 0)
a -- d [class=matched]; a -- b; d -- e [class=dashed]; d -- h; b -- e [class=matched]; b -- c [class=dashed]
f -- h; g -- h [class=matched]; g -- j; h -- i; i -- j [class=matched]
mark B: c e a
mark A: b d
mark exposed: c f
```

The answer is no. Look at [[fig:a04-pb-opening#B|the three vertices $c$, $e$, $a$]]. All
their neighbours are among [[fig:a04-pb-opening#A|the two vertices $b$ and $d$]]. A perfect
matching would need three different partners for them, but only two exist.

This page turns that observation into an algorithm. Grow trees, augment when possible, and stop
when a tree gets stuck. In a bipartite graph, a stuck tree always looks like this one.

## The algorithm

::: algorithm {#alg:perfect-bipartite title="PERFECTBIPARTITE" source="algorithms/04 p18"}
**Input:** a bipartite graph $G$. **Output:** a perfect matching $M$, or the message that none
exists.

```pseudo
PERFECTBIPARTITE(G):
    M ← ∅
    T ← ({r}, ∅)                  // where r is M-exposed @init
    while there exists vw ∈ E s.t. v ∈ B(T) and w ∉ V(T) do
        if w is M-exposed then
            M ← AUGMENT(vw)                              // @augment
            if there is no M-exposed vertex in G then
                return M          // M is a perfect matching @perfect
            else
                T ← ({r}, ∅)      // where r is M-exposed @restart
        else // w is M-covered
            T ← EXTEND(vw)                               // @extend
    error no perfect matching     // T is frustrated @frustrated
```
:::

::: intuition
Grow a tree from an exposed root. A covered neighbour of *B*(*T*) extends the tree; an exposed one
gives an augmenting path. After each augmentation start a new tree. If no edge leaves *B*(*T*),
give up.
:::

Line by line:

- **Lines 1–2.** Start with the empty matching and a tree that is only an exposed root $r$.
- **Line 3.** Look for an edge from *B*(*T*) to a vertex outside the tree. These are the two cases of
  [[algorithms/matchings/alternating-trees|the page on alternating trees]].
- **Lines 4–9.** The neighbour $w$ is exposed: [[alg:matching-augment|AUGMENT]] adds one edge
  to $M$. If every vertex is now covered, return $M$. Otherwise throw the tree away and start a
  new one at an exposed vertex.
- **Lines 10–11.** The neighbour $w$ is covered: [[alg:extend|EXTEND]] adds $w$ and its partner.
- **Line 12.** No edge leaves *B*(*T*). The algorithm reports that no perfect matching exists.

## A full run

The player runs the algorithm on the bipartite graph of the opening, with the edge $ef$ put
back. It starts from $M = \emptyset$. The root is the first exposed vertex in the order
$a, d, g, b, e, h, j, c, f, i$.

```graph id=a04-pb-player widget=player
caption: PERFECTBIPARTITE on the lecture's graph without the edges bd, dg, ce, eh and hj. Five trees, five augmentations; the last tree needs two EXTEND steps.
intent: New run on the lecture's graph (algorithms/04 p3), made bipartite. It keeps the lecture's matching edges bc, de, fh, gj and the augmenting path a d e f h i. The vertex and edge order fix the choices.
algo: perfect-bipartite
layout: fixed
a @(0, 3); d @(1.85, 3); g @(3.5, 3)
b @(0, 1.6); e @(1.8, 1.6); h @(3.6, 1.55); j @(5.4, 1.45)
c @(0, 0); f @(1.8, 0); i @(3.45, 0)
a -- d; a -- b; d -- e; d -- h; b -- e; b -- c
e -- f; f -- h; g -- h; g -- j; h -- i; i -- j
```

What happens, tree by tree:

1. Root $a$. Its neighbour $d$ is exposed: AUGMENT($ad$).
2. Root $g$. AUGMENT($gh$).
3. Root $b$. EXTEND($ba$) adds $a$ and $d$. Then $e$, next to $b$, is exposed: AUGMENT($be$).
4. Root $j$. EXTEND($jg$) adds $g$ and $h$. Then AUGMENT($ji$).
5. Root $c$. EXTEND($cb$) adds $b$ and $e$, EXTEND($ed$) adds $d$ and $a$. Then $f$ is exposed:
   AUGMENT($ef$) swaps along $c, b, e, f$. Now $M$ has 5 edges and covers all 10 vertices: line 7.

Without the edge $ef$, the fifth tree is the tree of the opening. No edge leaves *B*(*T*), and the
run ends at line 12.

## Frustrated trees

::: definition {#def:frustrated-tree title="Frustrated tree" defines="frustrated, frustrated tree" source="algorithms/04 p19"}
$M$-alternating tree $T$ is **frustrated**, if every edge having one end in $B(T)$ has the
other end in $A(T)$.
:::

::: intuition
No vertex of *B*(*T*) has a neighbour outside *A*(*T*). Not outside the tree, and not in *B*(*T*)
either. Recall that *B*(*T*) has one vertex more than *A*(*T*).
:::

The lecture notes: if $T$ is frustrated, then $G$ has no perfect matching. It leaves the proof
as a question (04 p19). Our remark, the proof: a perfect matching would match each vertex of
*B*(*T*) to a neighbour, so into *A*(*T*), and to different ones. But *B*(*T*) has one vertex more than
*A*(*T*). So when line 12 meets a frustrated tree, the answer "no perfect matching" is right.

```graph id=a04-frustrated widget=figure
caption: Panel "frustrated": every edge at c, e or a ends in b or d. Panel "not frustrated": the same tree in the graph with the edge ef, which leads from B(T) out of the tree.
intent: New figure on the lecture's graph (algorithms/04 p3), made bipartite; the tree is the fifth tree of the run above, without and with the edge ef. Definition from algorithms/04 p19.
layout: fixed
panel: frustrated
a @(0, 1.8) [class=color1]; d @(1.33, 1.8) [class=color2]; g @(2.52, 1.8)
b @(0, 0.95) [class=color2]; e @(1.3, 0.95) [class=color1]; h @(2.59, 0.92); j @(3.89, 0.87)
c @(0, 0) [class="color1 current"]; f @(1.3, 0); i @(2.48, 0)
a -- d [class=matched]; a -- b [class=highlight]; d -- e [class="dashed highlight"]; d -- h [class=muted]; b -- e [class="matched highlight"]; b -- c [class="dashed highlight"]
f -- h [class=muted]; g -- h [class="matched muted"]; g -- j [class=muted]; h -- i [class=muted]; i -- j [class="matched muted"]
mark atB: a--b a--d d--e b--e b--c
panel: not frustrated
a @(0, 1.8) [class=color1]; d @(1.33, 1.8) [class=color2]; g @(2.52, 1.8)
b @(0, 0.95) [class=color2]; e @(1.3, 0.95) [class=color1]; h @(2.59, 0.92); j @(3.89, 0.87)
c @(0, 0) [class="color1 current"]; f @(1.3, 0) [class=current]; i @(2.48, 0)
a -- d [class=matched]; a -- b; d -- e [class=dashed]; d -- h [class=muted]; b -- e [class=matched]; b -- c [class=dashed]
e -- f [class=highlight]; f -- h [class=muted]; g -- h [class="matched muted"]; g -- j [class=muted]; h -- i [class=muted]; i -- j [class="matched muted"]
```

In the first panel, [[fig:a04-frustrated#atB|the 5 edges at *B*(*T*)]] all end in $b$ or $d$.
Three vertices of *B*(*T*) have only two possible partners. In the second panel, $ef$ leaves the
tree, so the tree is not frustrated, and line 3 finds an edge.

## Lemma X: a stuck tree is frustrated

Line 12 runs when no edge goes from *B*(*T*) to a vertex outside $T$. Frustrated asks for more:
also no edge between two vertices of *B*(*T*). Lemma X closes this gap. The lecture states it
for bipartite graphs, the setting of this page.

::: lemma {#lem:frustrated-bipartite title="Lemma X" source="algorithms/04 p19"}
<!-- REVIEW: slide 04 p19 omits "G bipartite"; the hypothesis comes from the slide title and the proof; false without it (see a04-pb-general) -->
Let $G$ be bipartite. If $T$ is an $M$-alternating tree such that no edge of $G$ connects a vertex in $B(T)$ to a
vertex not in $T$, then $T$ is frustrated.
:::

::: intuition
An edge at *B*(*T*) leads into *A*(*T*), into *B*(*T*), or out of the tree. Out of the tree is
excluded by assumption. An edge inside *B*(*T*) would close an odd cycle, and a bipartite graph has
none.
:::

## Why it is true

The proof **excludes the only exception**: an edge inside *B*(*T*) would close an odd cycle. Here
we use that $G$ is bipartite. We write $d(x)$ for the distance of $x$ from $r$ in $T$.

:::: walkthrough {for=lem:frustrated-bipartite}
```graph id=a04-lemma-x widget=stepper
caption: The proof of Lemma X on the stuck tree of the opening. The vertices of [[fig:a04-lemma-x#A|A(T)]] and of [[fig:a04-lemma-x#B|B(T)]] have two different fills.
intent: New figure on the lecture's graph (algorithms/04 p3), made bipartite. The hypothetical edge ce of step 3 is an edge of the lecture's graph that was removed to make it bipartite.
layout: fixed
a @(0, 1.8) [class=color1]; d @(1.33, 1.8) [class=color2]; g @(2.52, 1.8)
b @(0, 0.95) [class=color2]; e @(1.3, 0.95) [class=color1]; h @(2.59, 0.92); j @(3.89, 0.87)
c @(0, 0) [class=color1]; f @(1.3, 0); i @(2.48, 0)
a -- d [class=matched]; a -- b; d -- e [class=dashed]; d -- h [class=muted]; b -- e [class=matched]; b -- c [class=dashed]
f -- h [class=muted]; g -- h [class="matched muted"]; g -- j [class=muted]; h -- i [class=muted]; i -- j [class="matched muted"]
mark A: b d
mark B: c e a
mark atB: a--b a--d d--e b--e b--c
mark C: b--c b--e
step: T has root c. No edge joins B(T) = {c, e, a} to a vertex outside T.
class current: c
step: Every edge at B(T) ends in T: in A(T) or in B(T).
class highlight: a--b a--d d--e b--e b--c
step: The only possible exception: an edge vw inside B(T), here a made-up edge ce.
unclass highlight: a--b a--d d--e b--e b--c
c -- e [class=highlight]
step: With the tree paths it closes a cycle of odd length, here c, b, e.
class cycle: b--c b--e c--e
step: G is bipartite, so no odd cycle and no such edge. T is frustrated.
remove c--e
unclass cycle: b--c b--e
class highlight: a--b a--d d--e b--e b--c
```

::: step
Let $T$ be an $M$-alternating tree with root $r$. Assume that no edge connects a vertex in
*B*(*T*) to a vertex not in $T$. We have to show that each edge having one end in *B*(*T*) has
the other end in *A*(*T*). Here $r = c$ and [[fig:a04-lemma-x#B|*B*(*T*) is $c, e, a$]].
:::

::: step
Take an edge $vw$ with $v$ in *B*(*T*). By the assumption, $w$ lies in $T$. Every vertex of $T$
is at odd or at even distance from $r$, so $w$ is in [[fig:a04-lemma-x#A|*A*(*T*)]] or in
*B*(*T*). Here [[fig:a04-lemma-x#atB|all 5 edges at *B*(*T*)]] end in *A*(*T*).
:::

::: step
So the only possible exception is an edge joining two vertices $v$ and $w$ of *B*(*T*). Suppose
such an edge exists. It is not a tree edge: a tree edge joins a vertex at odd distance to one
at even distance. Here we try the edge $ce$.
:::

::: step
Let $u$ be the last common vertex of the tree paths from $r$ to $v$ and to $w$.
[[fig:a04-lemma-x#C|The tree paths]] from $u$ on, plus *vw*, form a cycle of length
$d(v) + d(w) - 2d(u) + 1$. Both distances are even, so it is odd. Here
$u$ is $c$: 0 + 2 − 0 + 1 = 3.
:::

::: step
Here we use that $G$ is bipartite: a bipartite graph has
[[thm:bipartite-odd-cycle|no cycle of odd length]]. So no edge joins two vertices of *B*(*T*),
and every edge at *B*(*T*) ends in *A*(*T*). By definition, $T$ is frustrated.
:::
::::

::: proof {for=lem:frustrated-bipartite}
- we have to show that each edge having one end in $B(T)$ has the other end in $A(T)$
- only possible exception – an edge joining two vertices in $B(T)$
- but this would create an odd-length cycle, which is impossible in a bipartite graph
:::

So when PERFECTBIPARTITE reaches line 12 on a bipartite graph, the tree is frustrated, and
the answer is right. Bipartiteness is used **only here**. EXTEND and AUGMENT work in every
graph; what fails elsewhere is line 12.

## Running time

::: theorem {#thm:perfect-bipartite-time title="Running time of PERFECTBIPARTITE" source="algorithms/04 p20"}
The algorithm PERFECTBIPARTITE runs in time $\O(n \cdot m)$.
:::

::: intuition
There are at most $n/2$ augmentations. Before each one, building the tree looks at every edge
once, and the augmentation itself walks one path.
:::

## Why it is true

The proof **counts the iterations and multiplies by the cost of one**: at most $n/2$
augmentations, and between two of them $\O(m)$ for the tree and $\O(n)$ for the path. The
figure shows the last tree of the run above.

:::: walkthrough {for=thm:perfect-bipartite-time}
```graph id=a04-pb-cost widget=stepper
caption: The last tree of the run of PERFECTBIPARTITE on the bipartite graph. The vertices of A(T) and of B(T) get two different fills as the tree grows.
intent: New figure on the lecture's graph (algorithms/04 p3), made bipartite: tree 5 of the player above, used to count the work of algorithms/04 p20.
layout: fixed
a @(0, 1.8); d @(1.33, 1.8); g @(2.52, 1.8)
b @(0, 0.95); e @(1.3, 0.95); h @(2.59, 0.92); j @(3.89, 0.87)
c @(0, 0); f @(1.3, 0); i @(2.48, 0)
a -- d [class=matched]; a -- b; d -- e; d -- h; b -- e [class=matched]; b -- c
e -- f; f -- h; g -- h [class=matched]; g -- j; h -- i; i -- j [class=matched]
mark M: a--d b--e g--h i--j
mark exposed: c f
mark T: b--c b--e d--e a--d
mark P: b--c b--e e--f
step: Data: each vertex knows its neighbour in M; c and f are on the list of exposed vertices.
class current: c f
step: 8 of 10 vertices are covered: this is the 5th and last augmentation.
class visited: a b d e g h i j
step: Growing T from c: each vertex joins once, each edge is looked at once.
unclass visited: a b d e g h i j
class color1: c e a
class color2: b d
class dashed: b--c d--e
step: AUGMENT walks back from f to c and swaps 3 edges.
class path: b--c b--e e--f
unclass matched: b--e
unclass dashed: b--c
class matched: b--c e--f
step: No vertex is exposed. At most n/2 trees end with an augmentation.
unclass path: b--c b--e e--f
unclass color1: c e a
unclass color2: b d
unclass dashed: d--e
unclass current: c f
class visited: a b c d e f g h i j
```

::: step
The data structures: for each vertex its neighbour in $M$ ([[fig:a04-pb-cost#M|thick here]]),
and a list of [[fig:a04-pb-cost#exposed|exposed vertices]]. So line 6 checks whether the list
is empty, and lines 2 and 9 take a root from it. Our remark: make it doubly linked, with a
pointer from each vertex to its node. AUGMENT then deletes $r$ and $w$ in O(1).
:::

::: step
Each augmentation decreases the number of exposed vertices. The ends $r$ and $w$ of the path
become covered, and the inner vertices stay covered, as in Berge's swap. A covered vertex
never becomes exposed again. So there are at most $n/2$ augmentation steps, which is
$\O(n)$. Here: 10 vertices, 5 augmentations.
:::

::: step
Between two augmentations we construct [[fig:a04-pb-cost#T|the tree $T$]] in $\O(m)$, as each
edge is considered once. Our remark: EXTEND adds only vertices outside $T$, so each vertex
joins $T$ at most once. Each vertex of *B*(*T*) scans its edges once, and EXTEND costs
constant time.
:::

::: step
Then we perform the augmentation in $\O(n)$. Its cost is limited by the length of
[[fig:a04-pb-cost#P|the path]], at most $n - 1$ edges. We follow the tree from $w$ back to $r$
and update the neighbour in $M$ of each vertex on the path. Here: 3 edges.
:::

::: step
Each tree ends with an augmentation or at line 12. At most $n/2$ trees augment, at most one
stops. Each costs steps 3 and 4: $\O(n \cdot m)$ in total. Our remark:
this uses that $n$ is at most twice $m$. So first check for an isolated vertex in linear time,
and stop if there is one.
:::
::::

::: proof {for=thm:perfect-bipartite-time}
- datastructures used:
  - the matching – each vertex and its neighbour in $M$
  - list of exposed vertices
- $\O(n)$ augmentation steps (each augmentation decreases the number of exposed vertices)
- between each two augmentations we have to do the following:
  - construct the tree $T$: $\O(m)$ (each edge is considered once)
  - perform the augmentation: $\O(n)$ (limited by the length of the path)
:::

::: pitfall
One frustrated tree is enough. The algorithm does not try the other exposed roots before
line 12: by the lecture's note, one frustrated tree already rules out every perfect matching.
:::

::: pitfall
"No edge leaves *B*(*T*)" is guaranteed to mean frustrated only in bipartite graphs. In a
general graph an edge may join two vertices of *B*(*T*). Then line 12 can fire although a perfect
matching exists. The section More at the end of this page shows an example.
:::

## Check yourself

:::: quiz {#q:a04-pb-augment-count}
PERFECTBIPARTITE runs on a bipartite graph with 12 vertices and returns a perfect matching. How
many times did it call AUGMENT?

- [ ] Exactly 12, one per vertex
- [x] Exactly 6
- [ ] It depends on the number of edges

::: explanation
Each AUGMENT adds one edge to $M$, starting from $M = \emptyset$. A perfect matching on 12
vertices has 6 edges, so there were exactly 6 calls. In general at most $n/2$.
:::
::::

:::: quiz {#q:a04-pb-line12}
On a bipartite graph the algorithm reaches line 12 with the first tree it grows from some root.
What follows?

- [ ] Only that this root cannot be covered; another root may still succeed
- [x] The tree is frustrated, so $G$ has no perfect matching
- [ ] $G$ has an odd cycle

::: explanation
At line 12 no edge joins *B*(*T*) to a vertex outside $T$. By Lemma X the tree is frustrated, and
by the lecture's note a frustrated tree rules out a perfect matching.
:::
::::

:::: quiz {#q:a04-lemma-x-where}
Which step of the proof of Lemma X needs that $G$ is bipartite?

- [ ] That every edge at *B*(*T*) ends inside $T$
- [x] That no edge joins two vertices of *B*(*T*)
- [ ] That *B*(*T*) has one vertex more than *A*(*T*)

::: explanation
An edge inside *B*(*T*) would close an odd cycle, and only bipartiteness excludes odd cycles. That
every edge ends inside $T$ is the assumption of the lemma.
:::
::::

## More

**The same algorithm on a general graph.** The lecture shows that in general graphs neither
EXTEND nor AUGMENT may apply although the graph has a perfect matching; the root of the problem
is odd-length cycles (04 p22). The smallest case: $M = \set{ab}$, and the tree from $r$ is $r, a, b$.
The edge $rb$ joins two vertices of *B*(*T*), and $au$ leaves the tree from *A*(*T*), but line 3 only
scans *B*(*T*). No edge leaves *B*(*T*), so PERFECTBIPARTITE stops at line 12. Yet $rb$, $au$ is a
perfect matching. The example needs the root $r$: from the root $u$ the algorithm finds the
augmenting path $u, a, b, r$ and succeeds.

Sample exam question 4 asks for a frustrated tree in a graph with a perfect matching. It applies
the label "frustrated" to a stuck tree in a general graph: the search cannot go on. (In a
bipartite graph the comment on line 12 is literally true, by Lemma X.) A tree that is
frustrated in the sense of 04 p19 rules out a perfect matching in every graph, by the counting
remark above. This tree is stuck but not frustrated, because of the edge $rb$.

```graph id=a04-pb-general widget=figure
caption: M = {ab} (thick); r and u are exposed (ringed). The tree from $r$ has A(T) = {a} and B(T) = {r, b}. The edge $rb$ lies inside B(T) and closes the odd cycle r, a, b. The perfect matching $rb$, $au$ exists.
intent: New figure, not in the lecture: the smallest general graph where PERFECTBIPARTITE stops at line 12 although a perfect matching exists (the situation of algorithms/04 p22 and sample exam Q4.3).
layout: fixed
r @(0, 0) [class="color1 current"]; a @(1, 0.8) [class=color2]; b @(2, 0) [class=color1]; u @(2, 0.8) [class=current]
r -- a [class=dashed]; a -- b [class=matched]; r -- b [class=highlight]; a -- u
```

The [[algorithms/matchings/alternating-trees|previous page]] shows a larger example of the same
kind on its last figure.
