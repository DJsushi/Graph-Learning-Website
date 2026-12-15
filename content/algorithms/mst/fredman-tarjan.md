---
title: "The Fredman–Tarjan algorithm"
course: algorithms
chapter: mst
order: 13
lectures: [a01]
stage: split
priority: should
status: draft
---

### Going beyond Jarník: Fredman–Tarjan

Jarník's algorithm takes $\O(m \cdot t_{\text{DECREASE-KEY}} + n \cdot t_{\text{EXTRACT-MIN}})$; with Fibonacci heaps this is $\O(m + n \log n)$. Can we get rid of
the $n \log n$ term and reach $\O(m)$? The $\log n$ comes from `EXTRACT-MIN` on a heap that may accumulate $\Theta(n)$ neighbouring vertices. **If the heap
size never exceeded $k$, we would get $\O(m + n \log k)$.** So: limit the heap size, and never do `EXTRACT-MIN` on a large heap.

::: algorithm {#alg:fredman-tarjan title="Fredman–Tarjan algorithm (one phase)" source="algorithms/01 p28–29"}
```pseudo
fix the heap size limit k                                          // @limit
while some vertex is not in any tree of this phase do              // @loop
    start Jarník's algorithm from such a vertex, growing a tree T   // @start
    stop growing T as soon as                                      // @stop
        its heap holds more than k neighbours (overflow), or
        T reaches a vertex of an earlier tree T_i (T is attached to T_i), or
        T spans its whole component (T is finished)
contract every tree to a single vertex, obtaining G'               // @contract
```
The algorithm repeats such phases on $G'$, with an increasing limit $k$, until one vertex remains.
:::

::: intuition
Jarník with a Fibonacci heap pays $\log n$ only for `EXTRACT-MIN` on large heaps. So cap the heap at $k$: instead of one big tree we get many
small ones, each a correct piece of the [[def:mst|MST]] (blue rule), and contracting them leaves a much smaller graph, on which the cap can be raised
exponentially. Example: for $m = 2n$ the first limit is $k_1 = 2^{4} = 16$; at most $2m/16 = n/4$ vertices remain, so $k_2 \ge 2^{16} = 65536$,
then $k_3 \ge 2^{65536}$, far more than any real $n$. Three phases suffice in practice.
:::

```graph id=a01-fredman-tarjan-phase widget=stepper
caption: One phase of Fredman–Tarjan with the small limit $k = 2$. Vertices in the current heap are marked as the frontier; each tree has its own colour.
intent: New figure (the lecture, algorithms/01 p28–29, has no picture). A made-up graph with distinct weights, small enough to follow by hand. The limit k = 2 is chosen for the example, not by the rule k_i = 2^(2m/n_i). T1 overflows, T2 is attached to T1, T3 overflows, T4 is attached to T3; contracting gives two vertices with parallel edges be (9) and bh (10), the lighter one stays, and the next phase joins them. The chosen edges are the MST, weight 33.
layout: fixed
a @(0, 1); b @(1.2, 1); c @(0, -0.3); d @(1.2, -0.3); e @(2.6, 0.8); f @(2.6, -0.3); g @(4.4, 0.4); h @(3.9, 1.9)
a -- b [w=1]; a -- c [w=4]; b -- d [w=2]; c -- d [w=3]; b -- e [id=be w=9]; b -- h [id=bh w=10]
e -- f [w=5]; f -- g [w=7]; f -- h [w=8]; g -- h [w=6]
step: One phase with the limit $k = 2$. Jarník's algorithm grows one tree at a time from a vertex that is in no tree yet.
step: $T_1$ starts at $a$. Its heap holds $b$ ($1$) and $c$ ($4$): two neighbours, not more than $k$.
class color1: a
class frontier: b c
step: Extract $b$: the edge $ab$ joins $T_1$. Now the heap holds $c$ ($4$), $d$ ($2$), $e$ ($9$) and $h$ ($10$), more than $k$: overflow, $T_1$ stops.
unclass frontier: b
class color1: b a--b
class frontier: d e h
step: $T_2$ starts at $c$, with $a$ ($4$) and $d$ ($3$) in its heap. Extract $d$: the edge $cd$ joins $T_2$, and the heap holds $a$ ($4$) and $b$ ($2$).
unclass frontier: c d e h
class color2: c d c--d
class frontier: a b
step: Extract $b$ ($2$). It is in $T_1$, an earlier tree: $T_2$ stops and is attached to $T_1$ by the edge $db$.
unclass frontier: a b
unclass color2: c d c--d
class color1: c d c--d b--d
step: $T_3$ starts at $e$, with $b$ ($9$) and $f$ ($5$) in its heap. Extract $f$: the edge $ef$ joins, and the heap holds $b$ ($9$), $g$ ($7$) and $h$ ($8$): overflow.
class color3: e f e--f
class frontier: b g h
step: $T_4$ starts at $g$, with $f$ ($7$) and $h$ ($6$) in its heap. Extract $h$: the edge $gh$ joins, and the heap holds $f$ ($7$) and $b$ ($10$).
unclass frontier: g h
class color4: g h g--h
class frontier: f
step: Extract $f$ ($7$). It is in $T_3$: $T_4$ is attached to $T_3$ by the edge $gf$. Every vertex is in a tree, so the phase ends with two components.
unclass frontier: b f
unclass color4: g h g--h
class color3: g h g--h f--g
step: Contract each component to one vertex. Its edges $ab$, $cd$, $db$ and $ef$, $gh$, $gf$ are in the MST. The edges $be$ ($9$) and $bh$ ($10$) become parallel.
merge a b c d -> TA [label="$T_1$" class=color1]
merge e f g h -> TB [label="$T_3$" class=color3]
step: Keep the lighter one. In $G'$ the next phase, with a much larger limit, builds one tree: the edge $be$. The MST has weight $1 + 2 + 3 + 5 + 6 + 7 + 9 = 33$.
remove @bh
class tree: @be
```

So the trees $T_1, T_2, \dots$ of a phase grow by Jarník's algorithm until their heap overflows; a tree that runs into an earlier tree is attached to it
(and also stops). Then all trees are contracted (Borůvka-like phases), and the next phase works on a smaller graph. All added edges are correct by the
blue rule: each is the lightest edge leaving the current tree. The insight is that after each phase the graph gets smaller, which allows a larger $k$:
even a small reduction of $n$ allows an exponential increase of $k$, which gives even fewer trees in the next phase.

**A single phase.** Let $n_i$ be the number of vertices before phase $i$ and set the limit $k_i = 2^{2m/n_i}$. The phase takes
$$\O(m + n_i \log k_i) = \O(m + n_i \cdot 2m/n_i) = \O(m).$$
**How many trees are produced?** When a tree stops because of an overflow, it "touches" more than $k_i$ edges (it contains at least one endpoint of each of
the more than $k_i$ edges to its heap neighbours); a tree that is attached to an earlier tree contributes to that tree, and the touched edges only grow. Each
edge touches at most two trees, so at most $2m/k_i$ trees remain: $n_{i+1} \le 2m/k_i$, and therefore
$$k_{i+1} = 2^{2m/n_{i+1}} \ \ge\ 2^{k_i}.$$
Once $k_i \ge n_i$, the heap cannot overflow, a single tree is built, and the algorithm ends.

**Counting the phases.** Write $\log^{(i)} n = \log(\log(\cdots \log(n) \cdots))$ ($i$ times). Starting with $k_1 = 2^{2m/n}$ and $k_{i+1} \ge 2^{k_i}$, after $j$
phases $k_j$ is at least a tower of $j$ twos topped by $2m/n$, so $\log^{(j)} k_j \ge 2m/n$. Hence $k_j \ge n \ge n_j$, and phase $j$ is the last one, as soon as
$\log^{(j)} n \le 2m/n$, which certainly holds for
<!-- REVIEW: "we stop as soon as" read as an equivalence; it is only a sufficient condition (k_j >= n implies k_j >= n_j). Spelled out the step. -->
$$j = \beta(m, n) := \min\set{j \mid \log^{(j)} n \le m/n}.$$
So there are at most $\beta(m, n)$ phases, each taking $\O(m)$ ([[def:edge-contraction|contraction]] can be done in time $\O(m)$ per phase). **Overall complexity:
$\O(m \cdot \beta(m, n))$.**

::: remark
$\log^* n$ is the number of times one has to apply $\log$ to get to at most $1$. Since $\beta(m, n) \le \log^* n$ for $m \ge n$ (and
$\beta(m, n) \le \log^* n + 1$ always, as one more $\log$ gives a value $\le 0$), Fredman–Tarjan
<!-- REVIEW: beta(m,n) <= log* n needs m/n >= 1; a tree has m/n < 1, then the bound is log* n + 1. Slide p32 is garbled here ("β(m/n) ⩽ log*(m/n)"). --> runs in $\O(m \log^* n)$, which is
clearly better than Jarník on [[def:dense-sparse|sparse graphs]]. On dense graphs $\beta(m, n)$ gets smaller; for $m = \Theta(n^2)$ we have $\beta(m, n) = 1$. One can prove that
$m \cdot \beta(m, n) \le m + n \log n$ for $n \ge 16$, so Fredman–Tarjan is at least as good as Jarník everywhere.
:::
