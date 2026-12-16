---
title: Buss's kernel for vertex cover
course: algorithms
chapter: parameterized
order: 2
lectures: [a06]
goal: Shrink a vertex cover instance with three safe rules to at most k² edges and k² + k vertices, and prove the bound.
needs: [algorithms/parameterized/kernels]
stage: taught
priority: must
long: true # three rules with their safeness, the counting lemma, the kernel theorem and Buss's algorithm: one exam question (sample exam Q6) needs all of them together
status: reviewed
---

Five vertices form a cycle, and the budget $k$ is 2. No vertex is isolated, and no vertex
has more than 2 neighbours. So neither rule of the
[[algorithms/parameterized/kernels|previous page]] applies. Is there a vertex cover with at most
2 vertices?

```graph id=a06-vc-opening widget=figure
caption: A cycle on 5 vertices with budget $k = 2$. Every vertex has degree 2, and there are 5 edges.
intent: New example (the readings have no drawing). Neither VC.1 nor VC.2 applies, but the graph has more than k² = 4 edges, so VC.3 answers no. The same graph and positions are used in a06-vc-kernel.
layout: fixed
a @(0, 0.65); b @(0.8, 1.3); c @(1.8, 1.3); d @(1.8, 0); e @(0.8, 0)
a -- b; b -- c; c -- d; d -- e; e -- a
```

Count instead of searching. Each vertex touches only 2 edges, so 2 vertices touch at most 4
edges, and the cycle has 5. The answer is no. The same count works for every budget $k$. Once
the two rules have stopped, every vertex covers at most $k$ edges, so $k$ vertices cover at
most $k^2$ edges. More edges: the answer is no. Fewer: the graph is small, and that small graph
is the kernel.

## Vertex cover

::: definition {#def:vertex-cover title="Vertex cover" aka="Vertex Cover problem" defines="vertex cover, Vertex Cover" source="algorithms/supplementary/kernelization-cygan p5"}
Let $G$ be a graph and $S \subseteq V(G)$. The set $S$ is called a **vertex cover** if for
every edge of $G$ at least one of its endpoints is in $S$. In other words, the graph $G - S$
contains no edges and thus $V(G) \setminus S$ is an [[def:clique|independent set]]. In the
**Vertex Cover** problem, we are given a graph $G$ and a positive integer $k$ as input, and the
objective is to check whether there exists a vertex cover of size at most $k$.
:::

::: intuition
Put a guard on some vertices so that every edge has a guard at one of its ends. Then no edge
runs between two unguarded vertices. The question: do $k$ guards suffice?
:::

```graph id=a06-vc-definition widget=figure
caption: Left, the filled vertices $c$ and $x$ touch every edge, and no edge joins two unfilled vertices. Right, $c$ alone leaves the thick edge $xy$ uncovered.
intent: New example on the graph and positions of a06-opening (kernels page): {c, x} is a vertex cover of size 2, {c} is not.
layout: fixed
panel: a vertex cover
c @(1, 0.7); a @(0.2, 1.4); b @(1.8, 1.4); d @(0.2, 0); e @(1.8, 0)
x @(2.8, 1.4); y @(2.8, 0); z @(3.6, 0.7)
c -- a; c -- b; c -- d; c -- e; x -- y
class highlight: c x
panel: not a vertex cover
c @(1, 0.7); a @(0.2, 1.4); b @(1.8, 1.4); d @(0.2, 0); e @(1.8, 0)
x @(2.8, 1.4); y @(2.8, 0); z @(3.6, 0.7)
c -- a; c -- b; c -- d; c -- e; x -- y
class highlight: c
class bold: x--y
```

## Three reduction rules

::: definition {#def:vc-reductions title="Reductions VC.1, VC.2 and VC.3" aka="Buss's rules, Buss rules" defines="Reduction VC.1, Reduction VC.2, Reduction VC.3" source="algorithms/supplementary/kernelization-cygan p5–6"}
**Reduction VC.1.** If $G$ contains an isolated vertex $v$, delete $v$ from $G$. The new
instance is $(G - v, k)$.

**Reduction VC.2.** If there is a vertex $v$ of degree at least $k + 1$, then delete $v$ (and
its incident edges) from $G$ and decrement the parameter $k$ by 1. The new instance is
$(G - v, k - 1)$.

**Reduction VC.3.** Let $(G, k)$ be an input instance such that Reductions VC.1 and VC.2 are
not applicable to $(G, k)$. If $k < 0$, or $G$ has more than $k^2 + k$ vertices, or more than
$k^2$ edges, then conclude that we are dealing with a no-instance.
:::

<!-- REVIEW: the reading (kernelization-cygan p6) writes "If k < 0 and G has more than k² + k vertices, or more than k² edges"; "and" changed to "or": a negative budget alone gives a no-instance, and Lemma 2.3 justifies each size test on its own. -->

::: intuition
VC.1 throws away vertices that touch nothing. VC.2 takes a vertex that is too busy to leave
out, and pays one unit of budget for it. VC.3 answers no when what is left is too big for the
budget.
:::

We apply VC.1 and VC.2 as long as one of them applies (**exhaustive application**), then VC.3.
Each rule must be [[def:reduction-rule|safe]]: the new instance is a yes-instance exactly when
the old one is. VC.3 needs the lemma of the next section. For VC.1 and VC.2 we show both
directions on the graph of the [[def:kernel|kernels]] page.

:::: walkthrough
```graph id=a06-vc-rules widget=stepper
caption: VC.1 and VC.2 on the opening graph of the kernels page, budget $k = 2$.
intent: New example on the graph and positions of a06-opening (kernels page). Steps 1–2: VC.1 on z; steps 3–6: VC.2 on c with both directions of safeness (kernelization-cygan p5); step 7: VC.1 again, after which neither rule applies.
layout: fixed
c @(1, 0.7); a @(0.2, 1.4); b @(1.8, 1.4); d @(0.2, 0); e @(1.8, 0)
x @(2.8, 1.4); y @(2.8, 0); z @(3.6, 0.7)
c -- a; c -- b; c -- d; c -- e; x -- y
mark z: z
mark c: c
mark leaves: a b d e
mark S: c x
step: VC.1, before: $z$ is isolated.
class highlight: z
step: VC.1, after: $(G - z, 2)$.
remove z
step: VC.2, before: $c$ has degree 4, at least $k + 1 = 3$.
class highlight: c
class bold: c--a c--b c--d c--e
step: A cover without $c$ needs $a$, $b$, $d$, $e$.
unclass highlight: c
class highlight: a b d e
step: VC.2, after: $(G - c, 1)$; the cover $\set{c, x}$ becomes $\set{x}$.
remove c
unclass highlight: a b d e
class highlight: x
step: Back: a cover of $G - c$ plus $c$ covers $G$.
c @(1, 0.7)
c -- a; c -- b; c -- d; c -- e
class highlight: c
class bold: c--a c--b c--d c--e
step: VC.1 again on $a$, $b$, $d$, $e$; no rule applies any more.
remove c a b d e
unclass highlight: x
```

::: step
VC.1. The vertex [[fig:a06-vc-rules#z|$z$]] has no edge. Take a vertex cover $S$ of $G$ with
at most $k$ vertices. Without $z$, it still covers every edge of $G - z$.
:::

::: step
Conversely, a vertex cover of $G - z$ covers $G$ too, because $G$ has no edge at $z$. So VC.1
is safe, and the budget stays 2.
:::

::: step
VC.2. The vertex [[fig:a06-vc-rules#c|$c$]] has 4 neighbours, at least $k + 1$, which is 3. Suppose
a vertex cover $S$ with at most $k$ vertices leaves out $c$. Every edge at $c$ must then be
covered by its other end.
:::

::: step
So [[fig:a06-vc-rules#leaves|all four neighbours]] are in $S$: 4 vertices, more than 2. In
general that is $k + 1$ vertices, more than $k$. Here we use the hypothesis on the degree. So
every vertex cover with at most $k$ vertices contains $c$.
:::

::: step
First direction. Take a cover $S$ of $G$ with at most $k$ vertices; it contains $c$. The edges
of $G - c$ avoid $c$, so $S - c$ covers them, with at most $k - 1$ vertices. Here
[[fig:a06-vc-rules#S|the cover of $c$ and $x$]] keeps only $x$.
:::

::: step
Second direction. Take a cover $S'$ of $G - c$ with at most $k - 1$ vertices. Adding $c$ covers
the edges at $c$ as well, so $S' \cup \set{c}$ covers $G$ with at most $k$ vertices. Both
directions hold: VC.2 is safe.
:::

::: step
Deleting $c$ left $a$, $b$, $d$ and $e$ isolated, so VC.1 applies again. Now $x$ and $y$
have degree 1, which equals $k$: neither rule applies. One edge with budget 1 is left.
:::
::::

## How much is left

::: lemma {#lem:vc-kernel-bound title="Size after VC.1 and VC.2" aka="Lemma 2.3" source="algorithms/supplementary/kernelization-cygan p5–6"}
If $(G, k)$ is a yes-instance and none of the reduction rules VC.1, VC.2 is applicable to $G$,
then $\abs{V(G)} \le k^2 + k$ and $\abs{E(G)} \le k^2$.
:::

::: intuition
When the rules stop, each vertex has between 1 and $k$ edges. A cover of $k$ vertices then
touches at most $k^2$ edges. Every other vertex hangs on a cover vertex, at most $k$ per cover
vertex.
:::

## Why it is true

The proof is a **counting argument**: we count the vertices and the edges that a small vertex
cover can reach.

:::: walkthrough {for=lem:vc-kernel-bound}
```graph id=a06-vc-counting widget=stepper
caption: Budget $k = 2$, the vertex cover $S$ is $\set{s, t}$. The last step adds the edge $bc$.
intent: New example (the readings have no drawing) for the proof of Lemma 2.3 (kernelization-cygan p5–6): two stars with 2 leaves each, where both bounds hold with equality (6 = k² + k vertices, 4 = k² edges); the extra edge bc gives 5 > k² edges and a no-instance.
layout: fixed
a @(0, 0); s @(0.7, 1.3); b @(1.4, 0); c @(2.2, 0); t @(2.9, 1.3); d @(3.6, 0)
s -- a; s -- b; t -- c; t -- d
mark S: s t
mark out: a b c d
mark edges: s--a s--b t--c t--d
step: VC.1 does not apply: no vertex is isolated.
class bold: s--a s--b t--c t--d
step: Every vertex outside $S$ has a neighbour in $S$.
unclass bold: s--a s--b t--c t--d
class highlight: s t
step: VC.2 does not apply: every degree is at most $k$.
class path: s--a s--b
step: At most $k$ outside vertices per vertex of $S$.
unclass path: s--a s--b
class color1: a b
class color2: c d
step: Add $S$ itself: at most $(k + 1)\abs{S}$ vertices.
class bold: s t
step: A yes-instance has such an $S$ with $\abs{S} \le k$.
unclass color1: a b
unclass color2: c d
class muted: a b c d
step: Every edge has an end in $S$: at most $k\abs{S}$ edges.
unclass muted: a b c d
class path: s--a s--b t--c t--d
step: One more edge: 5 edges, more than $k^2 = 4$.
unclass path: s--a s--b t--c t--d
b -- c [class=highlight]
mark extra: b--c
```

::: step
We use the first hypothesis: VC.1 does not apply, so $G$ has no isolated vertex. Every vertex
has at least one edge. Here each of the 6 vertices has one.
:::

::: step
Take any vertex cover [[fig:a06-vc-counting#S|$S$]]. A vertex $v$ outside $S$ has an edge. The
edge is covered, and not by $v$, so its other end is in $S$. So every vertex of $G - S$ is
adjacent to some vertex of $S$.
:::

::: step
The second hypothesis: VC.2 does not apply, so no vertex has degree $k + 1$ or more. Every
vertex has degree at most $k$. Here [[fig:a06-vc-counting#S|$s$]] has its 2 edges, and every
degree is 1 or 2.
:::

::: step
Count [[fig:a06-vc-counting#out|the vertices outside $S$]] by a neighbour in $S$. Each vertex
of $S$ has at most $k$ neighbours, so $\abs{V(G - S)} \le k\abs{S}$. Here 4 against
$2 \cdot 2$.
:::

::: step
The vertices of $S$ are the rest of $G$. Adding them gives
$\abs{V(G)} \le k\abs{S} + \abs{S} = (k + 1)\abs{S}$. So far $S$ was any vertex cover.
:::

::: step
Only now we use that $(G, k)$ is a yes-instance: some vertex cover $S$ has at most $k$
vertices. For this $S$, $\abs{V(G)} \le (k + 1)k = k^2 + k$. Here 6 against 6.
:::

::: step
Now the edges. Every edge has an end in $S$, and each vertex of $S$ lies on at most $k$ edges.
So $\abs{E(G)} \le k\abs{S} \le k^2$. Here [[fig:a06-vc-counting#edges|the 4 edges]] against
4.
:::

::: step
Read backwards: more than $k^2$ edges means a no-instance. Add
[[fig:a06-vc-counting#extra|an edge from $b$ to $c$]]. No vertex is isolated and no degree exceeds 2,
but 5 edges are more than 4. So no 2 vertices cover this graph.
:::
::::

::: proof
Because we cannot apply Reduction VC.1 anymore on $G$, $G$ has no isolated vertices. Thus for
every vertex cover $S$ of $G$, every vertex of $G - S$ should be adjacent to some vertex from
$S$: it lies on an edge, and that edge has an endpoint in $S$. Since we cannot apply Reduction
VC.2, every vertex of $G$ has degree at most $k$. It follows that $\abs{V(G - S)} \le k\abs{S}$
and hence $\abs{V(G)} \le (k + 1)\abs{S}$. Since $(G, k)$ is a yes-instance, there is a vertex
cover $S$ of size at most $k$, so $\abs{V(G)} \le (k + 1)k$. Also every edge of $G$ is covered
by some vertex from a vertex cover and every vertex can cover at most $k$ edges, so
$\abs{E(G)} \le k\abs{S} \le k^2$. Hence if $G$ has more than $k^2$ edges, this is again a
no-instance.
:::

So VC.3 is safe: it is the lemma read backwards. A yes-instance cannot have more than
$k^2 + k$ vertices or more than $k^2$ edges once VC.1 and VC.2 have stopped. The budget becomes
negative when VC.2 fires with budget 0: a vertex with an edge has degree at least 1, which is
$k + 1$. The budget drops to $-1$. That is a no-instance, since no set has fewer than 0
vertices.

## The kernel

::: theorem {#thm:vc-quadratic-kernel title="Quadratic kernel for vertex cover" aka="Theorem 2.4, Buss's kernel" source="algorithms/supplementary/kernelization-cygan p6"}
Vertex Cover admits a kernel with $O(k^2)$ vertices and $O(k^2)$ edges.
:::

::: intuition
Run VC.1 and VC.2 until they stop, then VC.3. Either we know that the answer is no, or the
graph has a number of vertices and edges quadratic in $k$, for a budget that never grew.
:::

The proof **chains the rules**: each is safe and fast, and VC.3 bounds the rest.

:::: walkthrough {for=thm:vc-quadratic-kernel}
```graph id=a06-vc-kernel widget=stepper
caption: The kernelization on the opening cycle plus an isolated vertex $z$, budget $k = 2$. The last step uses budget 3.
intent: New example on the graph and positions of a06-vc-opening, with an extra isolated vertex z: VC.1 deletes z, then VC.3 answers no because 5 > k² = 4 edges (kernelization-cygan p6). The last step shows the yes branch: with k = 3 the cycle passes VC.3 (5 ≤ 12 vertices, 5 ≤ 9 edges) and is returned as the kernel.
layout: fixed
a @(0, 0.65); b @(0.8, 1.3); c @(1.8, 1.3); d @(1.8, 0); e @(0.8, 0); z @(2.8, 0.65)
a -- b; b -- c; c -- d; d -- e; e -- a
mark z: z
mark edges: a--b b--c c--d d--e e--a
step: Apply VC.1 and VC.2 while one applies: $z$ is isolated.
class highlight: z
step: VC.1 deletes $z$; now neither rule applies.
remove z
step: VC.3: 5 edges, more than $k^2 = 4$, so answer no.
class rejected: a--b b--c c--d d--e e--a
step: Otherwise the remaining instance is the kernel.
unclass rejected: a--b b--c c--d d--e e--a
class muted: a--b b--c c--d d--e e--a
step: Budget 3: VC.3 passes, the cycle is the kernel.
unclass muted: a--b b--c c--d d--e e--a
class highlight: a b c d e
```

::: step
The kernelization applies VC.1 and VC.2 while one of them applies. Each application deletes a
vertex, so there are at most $n$ of them, and each takes linear time. So this phase runs in
polynomial time. Here VC.1 applies to [[fig:a06-vc-kernel#z|$z$]].
:::

::: step
After deleting $z$ every degree is 2, which equals $k$, so neither rule applies. All rules are
safe, so the current instance $G'$ with budget $k'$ is equivalent to the input. Only VC.2
changes the budget, and it lowers it, so $k' \le k$. Here the budget is still 2.
:::

::: step
Now VC.3. If the budget is negative, or the graph is larger than [[lem:vc-kernel-bound|the
lemma]] allows, VC.3 answers no, and we return the constant-size trivial no-instance. Here
[[fig:a06-vc-kernel#edges|the 5 edges]] are more than $k'^2 = 4$.
:::

::: step
Otherwise the budget $k'$ is between 0 and $k$, and we return the instance itself. By the
lemma it has at most $k'^2 + k'$ vertices and at most $k'^2$ edges. Since $k'$ is at most $k$,
both numbers are at most quadratic in $k$: a kernel.
:::

::: step
With budget 3 the same cycle takes this branch. Every degree is 2, below 4, so VC.2 does not
apply. VC.3 passes: 5 vertices against 12, and 5 edges against 9. The cycle itself, with
budget 3, is the kernel.
:::
::::

::: proof
Given $(G, k)$, apply Reductions VC.1 and VC.2 exhaustively, and then Reduction VC.3. Each
application of VC.1 or VC.2 deletes a vertex, so there are at most $\abs{V(G)}$ applications,
and all reduction rules are applicable in linear time; hence the algorithm runs in polynomial
time. All rules are safe (VC.3 by [[lem:vc-kernel-bound]]), so the result is equivalent to
$(G, k)$. Let $(G', k')$ be the instance when VC.1 and VC.2 stop; VC.2 only decreases the
parameter, so $k' \le k$. If VC.3 concludes that this is a no-instance, return the trivial
no-instance, which has constant size. Otherwise $0 \le k' \le k$, and $G'$ has at most
$k'^2 + k' \le k^2 + k$ vertices and at most $k'^2 \le k^2$ edges. Thus Vertex Cover admits a
kernel with $O(k^2)$ vertices and $O(k^2)$ edges.
:::

## Buss's algorithm in linear time

Grohe writes the kernel as a recursive procedure. It returns the trivial instances $(G^+, 1)$ and
$(G^-, 1)$ of the previous page: one vertex, and two disjoint edges.

::: algorithm {#alg:buss-reduce title="Buss' kernelization (Reduce)" aka="Algorithm 9.1, Buss kernelization, Reduce" source="algorithms/supplementary/kernelization-grohe p3–4"}
**Input:** a graph $G$ and a nonnegative integer $k$. **Output:** an equivalent instance
$(G', k')$ with $k' \le \max(k, 1)$: for $k = 0$ the trivial instances have parameter 1.

```pseudo
Reduce(G, k):
if k = 0 then                                   // @zero
    if G has no edges then return (G⁺, 1)       // @yes
    else return (G⁻, 1)                         // @no-zero
else if G has a vertex v with deg(v) > k then   // @high
    return Reduce(G − v, k − 1)                 // @recurse
else if G has at most k² edges then             // @count
    return (G, k)                               // @kernel
else return (G⁻, 1)                             // @no
```

**Linear time.** Reduce first computes the degree of all vertices and creates a list $L_i$ for
every $i \in [0, \abs{V} - 1]$, which contains all vertices of degree $i$; this takes linear
time. Whenever a vertex $v$ of degree $> k$ is deleted, the lists are updated in time
$O(\deg(v))$. Since every vertex is deleted at most once, the update operations take time
$O(\abs{E})$ in total. So Reduce runs in time $O(k + \lVert G \rVert)$, where
$\lVert G \rVert = \abs{V} + \abs{E}$ is the size of $G$.
:::

::: intuition
Take every vertex of degree above $k$ into the cover, one at a time, each for one unit of
budget. When none is left, count the edges: more than $k^2$ means no.
:::

Reduce returns a trivial instance (the yes-instance has no edges) or a graph with at most
$(k')^2$ edges. Grohe states the vertex bound as $2(k')^2$, not as the lemma's bound. The two
bounds come from two versions of the problem: keep them apart.

- **Cygan: a cover of at most $k$ vertices.** VC.1 deletes every isolated vertex, and the
  counting of the lemma gives $k^2 + k$.
- **Grohe: a cover of exactly $k$ vertices.** Each edge has 2 ends, so at most $2(k')^2$
  vertices are not isolated. Isolated vertices may be needed to fill the cover. Example: one
  edge $uv$, an isolated vertex $z$, budget 3. The only cover of exactly 3 vertices is $u$,
  $v$, $z$; without $z$ there is none. So Grohe deletes at most $n - k'$ isolated vertices
  of the $n$ vertices of $G'$.

::: pitfall
Delete isolated vertices before you count vertices: the bound $k^2 + k$ needs them gone. One
edge plus a thousand isolated vertices passes the edge test with budget 1.
:::

::: pitfall
The bounds use the budget when the rules stop, not the input's budget. Each VC.2 lowers it by
one. If it drops below 0, the answer is no.
:::

## Check yourself

```graph id=a06-vc-select widget=exercise
task: select-vertices
prompt: Select a [[def:vertex-cover|vertex cover]] with at most 2 vertices.
check: is-vertex-cover k=2
hint: The vertex $c$ has degree 4, more than 2. Which rule tells you what to do with it?
solution: By VC.2, $c$ is in every cover with at most 2 vertices. Then one vertex is left for the edge $xy$: $\set{c, x}$ or $\set{c, y}$.
layout: fixed
c @(1, 0.7); a @(0.2, 1.4); b @(1.8, 1.4); d @(0.2, 0); e @(1.8, 0)
x @(2.8, 1.4); y @(2.8, 0); z @(3.6, 0.7)
c -- a; c -- b; c -- d; c -- e; x -- y
```

:::: quiz {#q:a06-vc3-either-test}
VC.1 and VC.2 have stopped. The budget $k$ is now 3, and the graph has 12 vertices and 11
edges. What does VC.3 do?

- [x] It answers no, because 11 edges are more than 9.
- [ ] Nothing: 12 vertices are at most $k^2 + k = 12$, so the graph is the kernel.
- [ ] It lowers the budget to 2.

::: explanation
VC.3 answers no if any one of its tests fails. The vertex test passes (12 against 12), but the
edge test fails: 11 edges are more than $3^2 = 9$. By [[lem:vc-kernel-bound]], a yes-instance
has at most 9 edges here.
:::
::::

:::: quiz {#q:a06-vc-edges-after-vc2}
The input has budget 5. VC.2 applies twice, then VC.1 several times, and then neither rule
applies. How many edges can the graph have at most, if the instance is a yes-instance?

answer: 9

::: explanation
Each application of VC.2 lowers the budget by one, so the budget is now $5 - 2 = 3$. VC.1 does
not change it. The lemma uses the current budget: at most $3^2 = 9$ edges.
:::
::::

## Exam answer

:::: exercise {#exr:a06-vc-kernel-next title="When VC.1 and VC.2 no longer apply" difficulty=2}
Vertex cover kernel rules for a graph $G$ and a budget $k$: VC.1, an isolated vertex $v$ is
removed and $k$ stays. VC.2, a vertex $v$ of degree above $k$ is removed and $k$ decreases by 1.
What happens when none of these two rules is applicable? State what we know at that moment and
what should be done next. (Sample exam, question 6, 10 points.)

::: solution
**What we know.** Let $(G, k)$ be the current instance; $k$ is at most the original budget,
since only VC.2 changes it and it lowers it. VC.1 does not apply, so $G$ has no isolated
vertex. VC.2 does not apply, so every vertex has degree at most $k$. If $k < 0$, the answer is
no.

**Both rules are safe.** VC.1: an isolated vertex $v$ covers no edge. So removing $v$ from a
cover of $G$ gives a cover of $G - v$ of at most the same size, and a cover of $G - v$ is also a
cover of $G$, since $G$ has no edge at $v$. VC.2: a vertex $v$ of degree at least $k + 1$ is in
every vertex cover of size at most $k$, since otherwise all its $k + 1$ neighbours are. Removing
$v$ from such a cover gives a cover of $G - v$ with at most $k - 1$ vertices. Conversely, adding
$v$ to a cover of $G - v$ with at most $k - 1$ vertices gives a cover of $G$ with at most $k$
vertices, because $v$ covers its own edges.

**Lemma (Cygan, Lemma 2.3).** If $(G, k)$ is a yes-instance, then $\abs{E(G)} \le k^2$ and
$\abs{V(G)} \le k^2 + k$.

*Proof.* Let $S$ be a vertex cover with $\abs{S} \le k$. Every edge has an endpoint in $S$, and
every vertex of $S$ lies on at most $k$ edges, so $\abs{E(G)} \le k\abs{S} \le k^2$. A vertex
outside $S$ is not isolated, and the other end of each of its edges is in $S$, so it is a
neighbour of a vertex of $S$. Every vertex of $S$ has at most $k$ neighbours, so
$\abs{V(G) \setminus S} \le k\abs{S}$ and $\abs{V(G)} \le (k + 1)\abs{S} \le k^2 + k$.
(Grohe's form of the vertex bound: no vertex is isolated, so every vertex is an end of some
edge, and $\abs{V(G)} \le 2\abs{E(G)} \le 2k^2$.)

**Next step: VC.3.** If $\abs{E(G)} > k^2$ or $\abs{V(G)} > k^2 + k$ (or $k < 0$), answer no:
return the trivial no-instance. This is safe by the lemma. Otherwise $(G, k)$ is the kernel: at
most $k^2 + k$ vertices and $k^2$ edges, so size $O(k^2)$ (Theorem 2.4).

**Running time.** Each application of VC.1 or VC.2 deletes a vertex, so there are at most $n$
of them. With lists of the vertices of each degree, updated in $O(\deg(v))$ per deleted vertex,
the whole kernelization runs in $O(n + m)$ time (Buss' Reduce).

**Then solve the kernel** with any exact algorithm. Brute force tries all sets of at most $k$
of its at most $k^2 + k$ vertices and checks each against at most $k^2$ edges: time
$O((k^2 + k)^k \cdot k^2)$, a function of $k$ alone. Faster is the bounded search tree (branch on an edge $uv$:
$u$ or $v$ is in the cover), which gives $O(n + m + 2^k \cdot k^2)$ in total (Grohe,
Corollary 9.6). So Vertex Cover is fixed-parameter tractable.
:::
::::

## More

::: remark {title="A kernel with 3k vertices" source="algorithms/supplementary/kernelization-cygan p13"}
Cygan et al. also prove a smaller kernel with crown decompositions (Theorem 2.15): Vertex Cover
admits a kernel with at most $3k$ vertices. This page states it without proof.
:::

- Grohe's Remark 9.5 (kernelization-grohe p4): the graph produced by Buss' kernelization is
  either a trivial instance or a subgraph of the input graph.
- Grohe's form of the edge bound (kernelization-grohe p3, observation (ii)): if every degree
  is at most $k$ and $G$ has a vertex cover of $k$ elements, then $G$ has at most $k^2$ edges.
- After the kernel, a bounded search tree solves the small instance; this is the next page of
  the chapter.
