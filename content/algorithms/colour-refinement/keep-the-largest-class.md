---
title: "Keep the largest class"
course: algorithms
chapter: colour-refinement
order: 4
lectures: [a07]
goal: Run ColourRefinement2, where the largest part of a split class keeps its colour, and prove a vertex changes colour at most log n times.
needs: [algorithms/colour-refinement/colour-refinement, algorithms/colour-refinement/refinement-as-isomorphism-test, algorithms/colour-refinement/refinement-with-a-queue]
priority: nice
stage: taught
status: reviewed
---

On the path from the lecture, ColourRefinement1 splits the five inner vertices off the two ends
in its first iteration. It gives new colours to both parts and drops colour 1. Must it?

```graph id=a07-klc-opening widget=figure
caption: The path after iteration 1. The two ends a and g have a new colour 2. The five inner vertices could keep colour 1; ColourRefinement1 gives them colour 3.
intent: The path of gitables.pdf as on the earlier pages of this chapter; the colouring is row 1 of table 2 of that file.
layout: fixed
a @(0, 0); b @(1, 0); c @(2, 0); d @(3, 0); e @(4, 0); f @(5, 0); g @(6, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- g
class color2: a g
class color1: b c d e f
```

## Improvement I: keep the colour for the largest part

When [[alg:colour-refinement-cr1|ColourRefinement1]] splits a class $c$, it drops $c$ and
gives every part a new colour, and every new colour enters the queue. The lecture lets the
largest part keep $c$. It gets no new colour and does not enter the queue.

Why may we skip it? If $c$ is still in the queue, the refinement on $c$ happens later. If we
have already refined on $c$, we do not repeat it. The lecture says the rule is luckily
correct and gives no proof, and neither do we.

::: algorithm {#alg:colour-refinement-cr2 title="ColourRefinement2" source="algorithms/07 p41"}
**Input:** a graph $G = (V, E)$. **Output:** the stable colouring $C$.

```pseudo
InitializeCR(G)                                              // @init
while Q is not empty do
    q ← Dequeue(Q)
    foreach v ∈ V do d(v) ← |N(v) ∩ D(q)|                    // @dequeue
    Z ← PairPartition(V, C, d)
    X ← the inverse of Z
    for c = 1 to cmax do    // {z1, …, zk} = {Z(v) | v ∈ V and C(v) = c}, z1 < … < zk  @refine
        if k > 1 then
            i* ← arg max_{1 ≤ i ≤ k} |X(zi)|
            for i = 1 to k do                                // recolouring class c
                if i ≠ i* then
                    cmax ← cmax + 1
                    D(cmax) ← X(zi)
                    foreach v ∈ D(cmax) do C(v) ← cmax
                    Enqueue(Q, cmax)
            D(c) ← X(zi*)
return C                                                     // @stable
```
:::

::: intuition
Same as ColourRefinement1, but the largest of the $k$ parts keeps colour $c$. Only the other
$k - 1$ parts get new colours and enter the queue.
:::

Step through the algorithm on the path.

```graph id=a07-klc-player widget=player
caption: ColourRefinement2 on the path. Four colours are taken from the queue, and cmax ends at 4.
intent: Run of slide 07 p41 on the path of gitables.pdf; the colours after each iteration are the rows of table 2 of that file.
algo: colour-refinement
params: variant=cr2
layout: fixed
a @(0, 0); b @(1, 0); c @(2, 0); d @(3, 0); e @(4, 0); f @(5, 0); g @(6, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- g
```

Table 2 of the lecture; row $i$ is after iteration $i$.

| Iteration | a | b | c | d | e | f | g | cmax | Q |
|---|---|---|---|---|---|---|---|---|---|
| 0 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | (1) |
| 1 | 2 | 1 | 1 | 1 | 1 | 1 | 2 | 2 | (2) |
| 2 | 2 | 3 | 1 | 1 | 1 | 3 | 2 | 3 | (3) |
| 3 | 2 | 3 | 1 | 4 | 1 | 3 | 2 | 4 | (4) |
| 4 | 2 | 3 | 1 | 4 | 1 | 3 | 2 | 4 | () |

ColourRefinement1 needed seven iterations and seven colours. Now four of each are enough. In
iteration 1 the five inner vertices are the largest part, so they keep colour 1. In iteration 3
colour 1 splits into $d$ and the larger part $c$, $e$. 

## How much have we saved?

The work spent on a vertex $v$ is the number of queued classes that contain $v$. In the run
above, $d$ lies in $D(1)$ and $D(4)$, which have 7 and 1 vertices. The lemma below allows
at most 3 such classes on a graph with 7 vertices.

::: lemma {#lem:cr2-colour-changes title="A vertex lies in few queued classes" source="algorithms/07 p43"}
Let $v \in V$. Let $q_1 < \dots < q_r$ be the colours $q$ such that $v \in D(q)$ at the moment
$q$ is added to $Q$ in ColourRefinement2, and let $D_i$ be this set $D(q_i)$. Then $r \le \log n + 1$, where $n = |V|$.
:::

<!-- REVIEW: the lecture (07 p43) writes r <= log n. The proof only gives |D_r| >= 1 and |D_r| <= n / 2^(r-1), i.e. r <= log n + 1; for the path on 3 vertices the middle vertex has r = 2 > log 3. -->

::: intuition
Each new colour of $v$ at least halves its class.
:::

Each new class is at most half of the old one. Here we use the rule of improvement I: the
new class is never larger than the part that keeps its colour.

::::: walkthrough {for=lem:cr2-colour-changes}
```graph id=a07-klc-proof widget=stepper
caption: The vertex d on the path. Its new class has 1 vertex, the kept part has 2, and the old class has 3 of the 7 vertices.
intent: Proof of Lemma A on the path of gitables.pdf (table 2, iteration 3, vertex d); the figure is new.
layout: fixed
a @(0, 0); b @(1, 0); c @(2, 0); d @(3, 0); e @(4, 0); f @(5, 0); g @(6, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- g
class color1: a b c d e f g
mark v: d
mark whole: a b c d e f g
mark cls: c d e
mark newpart: d
mark kept: c e
step: Colour 1 is the first colour of d, and its class is all of V.
class current: d
step: Earlier iterations split a, g and b, f off.
unclass color1: a b f g
class color2: a g
class color3: b f
step: The class of d lies inside the first class.
class highlight: c d e
step: Iteration 3 cuts this class into two parts.
unclass highlight: c d e
class color4: d
step: The part c, e is larger and keeps colour 1.
class bold: c e
step: The new class is at most half of the old one.
unclass bold: c e
class path: d
```

::: step
We fix a vertex [[fig:a07-klc-proof#v|$v$]] and list its colours. The first is colour 1, because every vertex starts with colour 1. So the first class is all of $V$, with $n$ vertices. Here $v$ is $d$ and $n = 7$.
:::

::: step
Look at the iteration that adds the next colour to the queue (line 15). Before it, $v$ has colour $c$. Here the colour classes of $a$, $g$ and $b$, $f$ are already split off.
:::

::: step
Colour classes only get finer, because a colour is never merged with another. So the class of $c$, here [[fig:a07-klc-proof#cls|$\{c, d, e\}$]], lies inside the earlier class of $v$. Here 3 of 7 vertices.
:::

::: step
In this iteration colour $c$ splits into $k \ge 2$ parts. The new class $D_{j+1}$ is one of them. Here [[fig:a07-klc-proof#newpart|it]] is just $d$, with two parts in total.
:::

::: step
Only parts other than the kept part $X(z_{i^*})$ get new colours. This part is largest, so the new class is not larger. Here [[fig:a07-klc-proof#kept|the kept part]] is $\{c, e\}$: 1 against 2.
:::

::: step
Two different parts are disjoint, and both lie in $D_j$. Both have at least as many vertices as the new class, so the new class is at most half of the old one. Halving $r - 1$ times from $n$ leaves at least 1 vertex, so $r \le \log n + 1$. Here $1 \le 7/2$.
:::
:::::

::: proof
Fix $v$. Since $q_1 = 1$, we have $D_1 = V$, so $|D_1| = n$. We show that $|D_{j+1}| \le |D_j|/2$ for all $j < r$. Consider the iteration in which $q_{j+1}$ is added to $Q$ (line 15). Then $D_{j+1} = X(z_i)$ for some $1 \le i \le k$, and $C(v) = c$ at the beginning of this iteration. Since colour classes can only get finer, $C^{-1}(c) \subseteq D_j$. Also $X(z_{i'}) \subseteq D_j$ for all $1 \le i' \le k$, and $k \ge 2$. Note that $|D_{j+1}| = |X(z_i)| \le |X(z_{i^*})|$ and $X(z_i) \cap X(z_{i^*}) = \emptyset$. Therefore $|D_{j+1}| \le |D_j|/2$. Hence $1 \le |D_r| \le n/2^{r-1}$, so $r \le \log n + 1$.
:::

## Check yourself

:::: quiz {#q:a07-klc-keep}
In ColourRefinement2 a class $c$ splits into three parts with 4, 1 and 2 vertices. Which statements are true?

- [x] The part with 4 vertices keeps colour $c$.
- [x] The other two parts get new colours and enter the queue.
- [ ] All three parts get new colours, as in ColourRefinement1.
- [ ] The part with 1 vertex keeps colour $c$, because it is the first one.

::: explanation
Line 9 picks $i^*$ with the largest $|X(z_i)|$, which is the part with 4 vertices. Lines 11 to 15
recolour only $i \ne i^*$ and enqueue the new colours. Line 16 gives $c$ to the kept part. In
ColourRefinement1 all parts are recoloured, and the order of the parts does not decide.
:::
::::

## More

The lecture shows the same path again in the next implementation, ColourRefinement, and in
table 3 of `gitables.pdf`. Slide 07 p42 is a blackboard demonstration without text. Slide 07 p43
says that the lemma bounds the work: $v$ is in $D(q)$ when the counts $d$ are computed at most $r$ times.
