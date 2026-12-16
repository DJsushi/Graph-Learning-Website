---
title: "Colour refinement with a queue"
course: algorithms
chapter: colour-refinement
order: 3
lectures: [a07]
goal: Run ColourRefinement1, which refines one colour per iteration taken from a queue, and read its trace on the path.
needs: [algorithms/colour-refinement/colour-refinement, algorithms/colour-refinement/refinement-as-isomorphism-test]
priority: nice
stage: taught
status: reviewed
---

Can we refine one colour at a time, instead of recomputing every colour each round? On the path
from the lecture, all seven vertices start in colour 1.

```graph id=a07-crq-path widget=figure
caption: The path with seven vertices a to g; all of them have colour 1, and the queue holds only colour 1.
intent: The path of gitables.pdf, as on the earlier pages of this chapter; the start of table 1.
layout: fixed
a @(0, 0); b @(1, 0); c @(2, 0); d @(3, 0); e @(4, 0); f @(5, 0); g @(6, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- g
class color1: a b c d e f g
```

## The idea: a queue of colours

The algorithm keeps a queue of colours not yet used for refinement. Each iteration takes one
colour $q$ from the queue and counts, for every vertex, its neighbours of colour $q$. A colour
$c$ splits when two of its vertices have different counts. This is the
[[def:colour-refinement-relation|refinement of the earlier page]], one colour at a time. The data
structures are:

- $Q$, the queue of colours not yet used for refinement;
- $C$, the current colouring;
- `cmax`, the largest colour in use;
- $D$, the inverse of $C$: `D(c)` is the set of vertices of colour $c$.

::: algorithm {#alg:initialize-cr title="InitializeCR" source="algorithms/07 p36"}
**Input:** a graph $G = (V, E)$. **Output:** the initial values of $C$, $D$, $c_{\max}$ and $Q$.

```pseudo
foreach v ∈ V do C(v) ← 1          // @init
D(1) ← V
cmax ← 1
InitQueue(Q); Enqueue(Q, 1)
```
:::

::: intuition
All vertices get colour 1. The only colour in use is 1, so $D(1)$ is everything and the queue
holds colour 1.
:::

## Counting neighbours of one colour

Fix a colour $q$ and let `d(v)` be the number of neighbours of $v$ with colour $q$. Vertices stay
together exactly when colour and count are equal, so we must group them by these pairs quickly.

::: lemma {#lem:pair-partition title="PairPartition" source="algorithms/07 p37"}
<!-- REVIEW: slide 07 p37 has Y: W -> N+, but ColourRefinement1 calls PairPartition(V, C, d) and d(v) can be 0, so Y maps to N here. -->
There is an algorithm which, given a set $W$ and mappings $X \colon W \to \mathbb{N}^+$ and $Y \colon W \to \mathbb{N}$,
computes in time $O(|W|)$ a mapping $Z \colon W \to \mathbb{N}^+$ such that

- for all $u, v \in W$: $Z(u) = Z(v)$ if and only if $X(u) = X(v)$ and $Y(u) = Y(v)$;
- $\operatorname{im}(Z) = \{1, \dots, k\}$ for some $k \in \mathbb{N}$.

We call this algorithm $\textsf{PairPartition}(W, X, Y)$.
:::

::: intuition
$Z$ gives equal numbers to equal pairs, without gaps. The lecture says a modified bucket sort does
it, and states the lemma without proof. A bucket sort needs values of size about $|W|$; the call
below meets this.
:::

In the call, $W = V$ has $n$ vertices and the counts are below $n$. The colours stay below $2n$:
we start from one colour and one class, a split into $k \geq 2$ parts adds $k$ colours but only $k - 1$ classes, and there are at most
$n$ classes. On the path, after iteration 1, take $q = 2$. The pairs (colour, count) are (2, 0) for $a$ and
$g$, (3, 1) for $b$ and $f$, and (3, 0) for $c$, $d$ and $e$. So $k$ is 3.

::: algorithm {#alg:colour-refinement-cr1 title="ColourRefinement1" source="algorithms/07 p38"}
**Input:** a graph $G = (V, E)$. **Output:** the stable colouring $C$.

```pseudo
InitializeCR(G)                                              // @init
while Q is not empty do
    q ← Dequeue(Q)
    foreach v ∈ V do d(v) ← |N(v) ∩ D(q)|                    // @dequeue
    Z ← PairPartition(V, C, d)
    X ← the inverse of Z
    for c = 1 to cmax do                                     // @refine
        // {z1, …, zk} = {Z(v) | v ∈ V and C(v) = c}, z1 < … < zk
        if k > 1 then
            for i = 1 to k do                                // recolouring class c
                cmax ← cmax + 1
                D(cmax) ← X(zi)
                foreach v ∈ D(cmax) do C(v) ← cmax
                Enqueue(Q, cmax)
            D(c) ← ∅
return C                                                     // @stable
```
:::

::: intuition
Group the vertices of each colour $c$ by $d$. One group: $c$ stays. Several groups: each gets a
new colour and enters the queue, and $c$ is emptied.
:::

Step through the algorithm on the path.

```graph id=a07-crq-player widget=player
caption: ColourRefinement1 on the path. Seven colours are taken from the queue; the queue is then empty and the colouring is stable.
intent: Run of slide 07 p38 on the path of gitables.pdf; the colours after each iteration are the rows of table 1 of that file.
algo: colour-refinement
params: variant=cr1
layout: fixed
a @(0, 0); b @(1, 0); c @(2, 0); d @(3, 0); e @(4, 0); f @(5, 0); g @(6, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- g
```

Table 1 of the lecture: row $i$ is the state after iteration $i$.

| Iteration | a | b | c | d | e | f | g | cmax | Q |
|---|---|---|---|---|---|---|---|---|---|
| 0 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | (1) |
| 1 | 2 | 3 | 3 | 3 | 3 | 3 | 2 | 3 | (2, 3) |
| 2 | 2 | 4 | 5 | 5 | 5 | 4 | 2 | 5 | (3, 4, 5) |
| 3 | 2 | 4 | 5 | 5 | 5 | 4 | 2 | 5 | (4, 5) |
| 4 | 2 | 4 | 6 | 7 | 6 | 4 | 2 | 7 | (5, 6, 7) |
| 5 | 2 | 4 | 6 | 7 | 6 | 4 | 2 | 7 | (6, 7) |
| 6 | 2 | 4 | 6 | 7 | 6 | 4 | 2 | 7 | (7) |
| 7 | 2 | 4 | 6 | 7 | 6 | 4 | 2 | 7 | () |

Colours 1, 3 and 5 split in iterations 1, 2 and 4. The final classes are those of
[[alg:colour-refinement-naive|the naive algorithm]].

::: pitfall
The queue can hold an empty colour: colour 3 was emptied in iteration 2, so iteration 3 changes nothing.
:::

::: pitfall
Every part of a split class gets a new colour, so `cmax` reaches 7 on a path with 4 final classes.
:::

## Check yourself

:::: quiz {#q:a07-crq-queue}
In ColourRefinement1 we take colour $q$ from the queue. Which statements are true?

- [x] $d(v)$ counts the neighbours of $v$ that lie in $D(q)$.
- [ ] Only the vertices of colour $q$ can change colour.
- [x] If all vertices of a colour $c$ have the same $d$, colour $c$ stays unchanged.
- [ ] A colour that splits into $k$ parts keeps its number for one of the parts.

::: explanation
Line 4 sets $d(v) = |N(v) \cap D(q)|$ for all $v \in V$. The vertices that change are those
whose class $c$ has two different values of $d$; $c$ is any colour, not only $q$. If $k = 1$ the
condition $k > 1$ fails and nothing happens to $c$. If $k > 1$, all $k$ parts get new numbers
and $D(c)$ becomes empty.
:::
::::

:::: quiz {#q:a07-crq-trace}
In table 1, the colouring does not change in iterations 3, 5, 6 and 7. Why?

- [x] In iteration 3 the colour taken from the queue has an empty class.
- [x] In iterations 5 to 7 all vertices of every colour have the same number of neighbours in the taken class.
- [ ] The queue is empty at the start of these iterations.
- [ ] Colours 4 to 7 are not yet stable.

::: explanation
In iteration 3 we take colour 3, which was emptied in iteration 2, so every $d(v)$ is 0. In
iterations 5, 6 and 7 we take colours 5, 6 and 7. Colour 5 is empty. The classes of colours 6
and 7 are the final classes, and every class of the final colouring sees equally many
neighbours in each class. The queue is non-empty at the start of each of these iterations, and empty after colour 7 is taken in iteration 7.
:::
::::

## More

The tables of `gitables.pdf` also run ColourRefinement2 and ColourRefinement on the same path.
