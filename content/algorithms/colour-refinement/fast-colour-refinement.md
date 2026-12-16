---
title: "Fast colour refinement"
course: algorithms
chapter: colour-refinement
order: 5
lectures: [a07]
goal: Run ColourRefinement, which looks only at the neighbours of the taken class, and prove its running time O((n + m) log n).
priority: nice
needs: [algorithms/colour-refinement/colour-refinement, algorithms/colour-refinement/refinement-as-isomorphism-test, algorithms/colour-refinement/refinement-with-a-queue, algorithms/colour-refinement/keep-the-largest-class]
stage: taught
status: reviewed
---

On the lecture's path, the last iteration of
[[alg:colour-refinement-cr2|ColourRefinement2]] takes colour 4, which only $d$ has. It counts
at all seven vertices. Where is the count not 0?

```graph id=a07-fcr-opening widget=figure
caption: The path when colour 4 is taken from the queue. Only d has colour 4. Only its neighbours c and e, along the two thick edges, have a neighbour of colour 4.
intent: The path of gitables.pdf as on the earlier pages of this chapter; the colouring, D(q) and W are the row after iteration 3 of table 3 of that file.
layout: fixed
a @(0, 0); b @(1, 0); c @(2, 0); d @(3, 0); e @(4, 0); f @(5, 0); g @(6, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- g
class color1: c e
class color2: a g
class color3: b f
class color4: d
class bold: c--d d--e
mark D: d
mark W: c e
```

## Improvement II: count only at the neighbours

Let $q$ be the colour taken from the queue, and let $W$ be the set of neighbours of the vertices
in `D(q)`. Here $W$ is [[fig:a07-fcr-opening#W|$c$ and $e$]]. We count only at $W$, because every
other vertex has count 0.

<!-- REVIEW: slide 07 p44 says "only neighbours of vertices in D(q) can change their colour in this iteration". Taken literally this fails when Y(0) is not the largest part: in iteration 3 of table 3 vertex d is not in W and gets colour 4. The page says "every other vertex has count 0" and the pitfall gives the example. -->

But a class $c$ can contain vertices outside $W$, and they lie in no part $X(z_i)$. So
we form new parts:

- `Y(0)`: the vertices of `D(c)` with no neighbour in `D(q)`;
- `Y(1)` to `Y(k)`: copies of the parts $X(z_1)$ to $X(z_k)$.

We remove the other parts from `D(c)`, and `Y(0)` remains.

```graph id=a07-fcr-parts widget=figure
caption: Iteration 3 takes colour 3, so D(q) consists of b and f. The class of colour 1 is c, d, e. The vertices c and e (filled) have one neighbour in D(q) and form Y(1). The vertex d (dashed) has none and forms Y(0).
intent: The sets Y(0) and Y(1) of slide 07 p44 on the path of gitables.pdf, iteration 3 of table 3; the drawing is new.
layout: fixed
a @(0, 0); b @(1, 0); c @(2, 0); d @(3, 0); e @(4, 0); f @(5, 0); g @(6, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- g
class muted: a g
class source: b f
class color1: c e
class dashed: d
class bold: b--c e--f
mark Y0: d
mark Y1: c e
```

::: algorithm {#alg:colour-refinement title="ColourRefinement" source="algorithms/07 p45"}
**Input:** a graph $G = (V, E)$. **Output:** the stable colouring $C$.

<!-- REVIEW: two small changes to slide 07 p45. (1) The comment of line 8 has v ∈ V; Z is defined only on W, so it is v ∈ W here. (2) Line 14 has only "i ≠ i*"; then an empty Y(0) would get a new colour and enter the queue (iteration 1 on the path would give a, g colour 3). Table 3 of gitables.pdf skips the empty set, so the test Y(i) ≠ ∅ is added. -->

```pseudo
InitializeCR(G)                                              // @init
while Q is not empty do
    q ← Dequeue(Q)
    W ← N(D(q))
    foreach w ∈ W do d(w) ← |N(w) ∩ D(q)|                    // @dequeue
    Z ← PairPartition(W, C, d)
    X ← the inverse of Z
    foreach c ∈ C(W) do  // {z1, …, zk} = {Z(v) | v ∈ W and C(v) = c}, z1 < … < zk  @refine
        if |D(c)| − (|X(z1)| + … + |X(zk)|) > 0 or k > 1 then
            foreach 1 ≤ i ≤ k do Y(i) ← X(zi)
            D(c) ← D(c) \ (X(z1) ∪ … ∪ X(zk)); Y(0) ← D(c)
            i* ← arg max |Y(i)| over 0 ≤ i ≤ k
            for i = 0 to k do                                // recolouring class c
                if i ≠ i* and Y(i) ≠ ∅ then
                    cmax ← cmax + 1
                    D(cmax) ← Y(i)
                    foreach v ∈ D(cmax) do C(v) ← cmax
                    Enqueue(Q, cmax)
            D(c) ← Y(i*)
return C                                                     // @stable
```
:::

::: intuition
Same as ColourRefinement2, but we count only at the neighbours of the taken class. The
vertices without such a neighbour form one more part, `Y(0)`. The largest part keeps its colour.
:::

```graph id=a07-fcr-player widget=player
caption: ColourRefinement on the path. It takes the same four colours as ColourRefinement2, but the set W shrinks to two vertices in iterations 2 and 4.
intent: Run of slide 07 p45 on the path of gitables.pdf; the colours, the queue, q, D(q) and W are the rows of table 3 of that file.
algo: colour-refinement
params: variant=cr
layout: fixed
a @(0, 0); b @(1, 0); c @(2, 0); d @(3, 0); e @(4, 0); f @(5, 0); g @(6, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- g
```

Table 3 of the lecture repeats table 2 and adds, for each iteration:

| q | D(q) | W |
|---|---|---|
| 1 | a, …, g | a, …, g |
| 2 | a, g | b, f |
| 3 | b, f | a, c, e, g |
| 4 | d | c, e |

ColourRefinement2 counts at all 7 vertices in each of the 4 iterations, 28 times in total. Here we
count only at $W$: 7, 2, 4 and 2 vertices, 15 in total.

::: pitfall
A vertex outside $W$ can still get a new colour. In iteration 3, $d$ alone forms `Y(0)`. It is
smaller than `Y(1)`, so $d$ gets colour 4.
:::

Now a graph that is not a path: a 4-cycle with three leaves. The first iteration splits
the only class into four parts, one for each degree. Before each further step, find $W$ yourself.

```graph id=a07-fcr-second-player widget=player
caption: ColourRefinement on a 4-cycle with three leaves. Six colours are taken from the queue. At the end only e and f share a colour.
intent: New example, not in the lecture: a graph with a cycle, where one iteration splits a class into four parts and the next one splits two classes at once.
algo: colour-refinement
params: variant=cr
layout: fixed
a @(1, 1); b @(2.2, 1); c @(2.2, 0); d @(1, 0); e @(0, 1.5); f @(0, 0.5); g @(3.2, 1)
a -- b; b -- c; c -- d; d -- a; a -- e; a -- f; b -- g
```

The player numbers new parts by their first vertex. So iteration 2 takes the class of $a$ alone, and $W$ is $b$, $d$, $e$, $f$. It splits two classes. The leaves $e$ and $f$
are in $W$ and $g$ is not, so $g$ gets a new colour. And $d$ separates from $c$.

## Running time

::: theorem {#thm:colour-refinement-time title="Running time of ColourRefinement" source="algorithms/07 p47"}
Let $G = (V, E)$ be a graph with $n$ vertices and $m$ edges. One iteration of the while loop of
ColourRefinement takes time
$$O\Bigl(|D(q)| + \sum_{v \in D(q)} \deg(v)\Bigr),$$
and the total running time is $O((n + m) \log n)$.
:::

::: intuition
An iteration pays only for the taken class and the edges at it. Each vertex is in a taken class
only a logarithmic number of times.
:::

Part 1, one iteration: **bound each line**.

:::: walkthrough {for=thm:colour-refinement-time}
```graph id=a07-fcr-iteration widget=stepper
caption: The cost of iteration 3 on the path, where colour 3 is taken from the queue.
intent: Proof walkthrough, cost of one iteration (slide 07 p47) on iteration 3 of table 3 of gitables.pdf. New drawing; the path is folded into a zigzag to fit the figure box.
layout: fixed
a @(0, 0); b @(0.65, 0.8); c @(1.3, 0); d @(1.95, 0.8); e @(2.6, 0); f @(3.25, 0.8); g @(3.9, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- g
mark Dq: b f
mark W: a c e g
mark cls: c d e
mark Y0: d
mark Y1: c e
class source: b f
step: Walk along the edges at b and f.
class bold: a--b b--c e--f f--g
step: The four neighbours form W and are grouped.
class color2: a g
class color1: c e
step: Remove c and e from the class c, d, e; d remains.
unclass bold: a--b b--c e--f f--g
class muted: a b f g a--b b--c e--f f--g
class dashed: d
step: Y(0) is the smaller part, so d is recoloured.
unclass dashed: d
class color4: d
```

::: step
Lines 4 and 5: we go through the neighbours of every vertex of
[[fig:a07-fcr-iteration#Dq|the taken class `D(q)`]]. At each neighbour $w$ we add 1 to `d(w)`, and
the first time (`d(w)` is still 0) we put $w$ into $W$. We pay one unit per vertex and per edge
end. Here: 2 and 4.
:::

::: step
Lines 6 and 7 take time $O(|W|)$ by [[lem:pair-partition|the PairPartition lemma]], stated
for every $W$, even a small one. We met all of
[[fig:a07-fcr-iteration#W|$W$]] at edge ends, so $W$ has at most that many vertices. Here: 4.
:::

::: step
Lines 8 to 11: we store all class sizes, so line 9 only compares numbers. Each class is a
doubly linked list, and each vertex has a pointer to its place. So deleting
[[fig:a07-fcr-iteration#Y1|`Y(1)`]] takes constant time per vertex.
[[fig:a07-fcr-iteration#Y0|`Y(0)`]] remains.
:::

::: step
Lines 12 to 19 recolour all parts but the largest. The parts from `Y(1)` on lie in $W$. If we
recolour [[fig:a07-fcr-iteration#Y0|`Y(0)`]], the kept part lies in $W$ and is at least as large.
Here: 2 against 1. So this work is $O(|W|)$. Then we reset `d(w)` to 0.
:::
::::

Part 2, all iterations: **charge the vertices**.

:::: walkthrough {for=thm:colour-refinement-time}
```graph id=a07-fcr-total widget=stepper
caption: The classes taken from the queue that contain d, and what d pays in each of them.
intent: Proof walkthrough, the sum over all iterations (slide 07 p47), for vertex d in the run of table 3 of gitables.pdf. New drawing; the path is folded into a zigzag to fit the figure box.
layout: fixed
a @(0, 0); b @(0.65, 0.8); c @(1.3, 0); d @(1.95, 0.8); e @(2.6, 0); f @(3.25, 0.8); g @(3.9, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- g
mark v: d
mark first: a b c d e f g
step: The first taken class with d has all 7 vertices.
class color1: a b c d e f g
step: The next taken class with d has 1 vertex.
unclass color1: a b c d e f g
class color4: d
class muted: a b c e f g
step: Each time, d pays for itself and its two edges.
class bold: c--d d--e
```

::: step
Each colour enters $Q$ once, when it is created. Later its class only loses vertices. So if
[[fig:a07-fcr-total#v|$v$]] is in the taken class, it was there when $q$ entered $Q$. Here $v$ is
$d$, and [[fig:a07-fcr-total#first|its first class]] has 7 vertices.
:::

::: step
By [[lem:cr2-colour-changes|Lemma A]], a new class is no larger than the kept part, and both lie
in the old class. So it has at most half of the vertices. Classes only get finer, so the old class
lies in the previous queued class of $v$. From $n$ we can halve only $O(\log n)$ times. Here:
queued with 7, then 1.
:::

::: step
Each time, [[fig:a07-fcr-total#v|$v$]] pays 1 plus its degree. Here: 3, twice. Each edge has two
ends, so one payment by all vertices costs $n + 2m$. Logarithmically many payments give the
bound. A taken class is never empty, so this covers the constant work per iteration. Line 1
adds $O(n)$.
:::
::::

::: proof
Let $n \ge 2$.

**One iteration.** Consider the iteration that takes $q$ from the queue. For each $v \in D(q)$ we
go through the neighbours $w$ of $v$ and add 1 to $d(w)$; when we meet $w$ for the first time, we
put it into $W$. So lines 4 and 5 take time $O(|D(q)| + \sum_{v \in D(q)} \deg(v))$, and
$|W| \le \sum_{v \in D(q)} \deg(v)$. Lines 6 and 7 take time $O(|W|)$ by the PairPartition lemma.

We show that lines 8 to 19 also take time $O(|W|)$. Let $c \in C(W)$, and let $W_c$ be the set of
vertices of $W$ that have colour $c$ at line 8. We keep the number $|D(c)|$ for every colour $c$, so
line 9 takes time $O(|W_c|)$. We store each set $D(c)$ as a doubly linked list, and each vertex
has a pointer to its place in its list. So one deletion takes constant time, and lines 10 and 11
take time $O(|W_c|)$; the set $Y(0)$ is what remains of the list $D(c)$ and is not copied. Since
$k \le |W_c|$, it remains to bound the number of vertices recoloured on line 17. The sets
$Y(1), \dots, Y(k)$ are disjoint subsets of $W_c$. If $Y(0)$ is recoloured, then $i^* \ne 0$ and
$|Y(0)| \le |Y(i^*)| \le |W_c|$. So at most $2|W_c|$ vertices are recoloured. The sets $W_c$ are
disjoint, so the sum over all $c \in C(W)$ is $O(|W|)$. Finally we set $d(w)$ back to 0 for all
$w \in W$.

**All iterations.** Line 1 takes time $O(n)$. Every colour enters $Q$ exactly once, when it is
created, and after that $D(q)$ only loses vertices. So if $v \in D(q)$ at line 3, then
$v \in D(q)$ when $q$ was added to $Q$. As in Lemma A, this happens for only $O(\log n)$ colours
$q$: a class $Y(i)$ added to $Q$ on line 18 has $|Y(i)| \le |Y(i^*)|$, the two sets are disjoint,
and both lie in the old class of colour $c$. So $Y(i)$ has at most half of the vertices of that
class. The colour classes only get finer, so every class with $v$ that enters $Q$ has at most half
of the vertices of the previous one. The first has $n$ vertices and the last at least one.

The sets $D(q)$ are never empty, so the bound for one iteration also covers its constant work.
The total time is
$$O(n) + \sum_{v \in V} O(\log n) \cdot (1 + \deg(v)) = O(\log n \cdot (n + 2m)) = O((n + m) \log n),$$
because the sum of all degrees is $2m$.
:::

## Check yourself

:::: quiz {#q:a07-fcr-parts}
A class $c$ has 10 vertices. Three of them have 1 neighbour in `D(q)`, two have 2, and five have
none. What happens?

- [x] The five vertices without a neighbour in `D(q)` keep colour $c$.
- [x] Two new colours enter the queue.
- [ ] The class does not split.

::: explanation
The parts are $Y(0)$ with 5 vertices, $Y(1)$ with 3 and $Y(2)$ with 2. The largest is $Y(0)$, so it
keeps $c$, and the other two get new colours and enter the queue. Of class $c$, only the 5 vertices
in $W$ are counted. The class splits, because $|D(c)| - |X(z_1)| - |X(z_2)| = 5 > 0$.
:::
::::

## More

The slide writes line 14 with the test $i \ne i^*$ only. In iteration 1 on the path every vertex
is in $W$, so $Y(0)$ is empty, and table 3 of the lecture gives it no colour. We added the test
$Y(i) \ne \emptyset$ so that the algorithm agrees with the table.

The lecture states the PairPartition lemma without proof. For a small $W$ the colours can be much
larger than $|W|$. The time $O(|W|)$ is still possible: we keep one array of buckets for the whole
run and clear only the buckets that we used.

Slide 07 p46 is a blackboard demonstration without text.
