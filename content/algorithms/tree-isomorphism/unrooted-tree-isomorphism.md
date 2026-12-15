---
title: "Isomorphism of unrooted trees"
course: algorithms
chapter: tree-isomorphism
order: 5
lectures: [a07]
goal: Decide whether two unrooted trees are isomorphic by rooting both at their centres and running AHU, in linear time.
needs: [algorithms/tree-isomorphism/centre, algorithms/tree-isomorphism/ahu]
stage: taught
priority: nice
long: true # the algorithm, a hand run with both calls of the two-vertex case, why it is correct and the linear-time proof on one page
status: reviewed
---

Two trees with 9 vertices each, and neither has a root. Are they isomorphic?

```graph id=a07-ti-trees widget=figure
caption: Two unrooted trees with 9 vertices. In both, the longest path has 5 edges.
intent: New figure, the running example of this page (the slides draw no example for TreeIsomorphism). T_1 is a07-centre-tree with one more vertex i.
layout: fixed
panel: $T_1$
a @(0, 0.8); b @(1, 0.8); c @(2, 0.8); d @(3, 0.8); e @(4, 0.8); f @(5, 0.8); g @(2, 0); h @(3, 0); i @(4, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; c -- g; d -- h; h -- i
panel: $T_2$
q @(0, 0.8); p @(1, 0.8); s @(2, 0.8); t @(3, 0.8); u @(4, 0.8); v @(5, 0.8); x @(1, 0); r @(2, 0); w @(3, 0)
q -- p; p -- s; s -- t; t -- u; u -- v; s -- r; r -- x; t -- w
```

[[alg:ahu|AHU]] compares rooted trees. So we need a root in each tree, and the roots must
match. The lecture's choice is the [[def:graph-centre|centre]]: an isomorphism keeps distances,
so it maps the centre of one tree onto the centre of the other.

## The algorithm

[[thm:jordan-centre|Jordan's theorem]] leaves two cases: the centre is one vertex, or two
vertices joined by an edge.

::: algorithm {#alg:tree-isomorphism title="TreeIsomorphism" source="algorithms/07 p24"}
```pseudo
TreeIsomorphism(T_1, T_2)
W_1 ← FindCentre(T_1)
W_2 ← FindCentre(T_2)
if |W_1| ≠ |W_2| then
    return FALSE                                       // @sizes
else if W_1 = {c}, W_2 = {d} then
    return RootedTreeIso(T_1, c, T_2, d)               // @one
else  // W_1 = {c_1, c_2}, W_2 = {d_1, d_2}
    return RootedTreeIso(T_1, c_1, T_2, d_1) or RootedTreeIso(T_1, c_1, T_2, d_2)   // @two
```
:::

::: intuition
Find the centre of both trees. Different sizes: not isomorphic. One vertex each: root both
trees there and compare. Two vertices each: keep one root in the first tree, and try both
centre vertices of the second tree as its partner.
:::

RootedTreeIso is a test for rooted trees. For linear time, it is AHU.

## The example by hand

First FindCentre on both trees. Each round removes the leaves present at its start.

```graph id=a07-ti-centre-player widget=player
caption: FindCentre on $T_1$. Round 1 removes $a$, $f$, $g$, $i$; round 2 removes $b$, $e$, $h$; the centre $c$, $d$ is left.
intent: The find-centre player on T_1 of a07-ti-trees.
algo: find-centre
show: state
layout: fixed
a @(0, 0.8); b @(1, 0.8); c @(2, 0.8); d @(3, 0.8); e @(4, 0.8); f @(5, 0.8); g @(2, 0); h @(3, 0); i @(4, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; c -- g; d -- h; h -- i
```

| tree | round 1 removes | round 2 removes | centre |
|---|---|---|---|
| first | a, f, g, i | b, e, h | c, d |
| second | q, v, w, x | p, r, u | s, t |

Both centres have two vertices, so we are in the last case. Take $c_1 = c$, and $d_1 = s$,
$d_2 = t$ in alphabetical order. The first call roots $T_1$ at $c$ and $T_2$ at $s$.

```graph id=a07-ti-call1 widget=player
caption: AHU with the roots $c$ and $s$. On level 2 the sequences differ, so the first call answers "not isomorphic".
intent: The ahu player on the first call of the two-vertex case, trees of a07-ti-trees.
algo: ahu
params: r1=c r2=s
show: state
layout: fixed
a @(0, 0.8); b @(1, 0.8); c @(2, 0.8); d @(3, 0.8); e @(4, 0.8); f @(5, 0.8); g @(2, 0); h @(3, 0); i @(4, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; c -- g; d -- h; h -- i
q @(7, 0.8); p @(8, 0.8); s @(9, 0.8); t @(10, 0.8); u @(11, 0.8); v @(12, 0.8); x @(8, 0); r @(9, 0); w @(10, 0)
q -- p; p -- s; s -- t; t -- u; u -- v; s -- r; r -- x; t -- w
```

| level | first tree, root c | second tree, root s | S₁ | S₂ |
|---|---|---|---|---|
| 3 | f, i: leaves | v: leaf | empty | empty |
| 2 | e (0), h (0), a leaf | u (0), w, q, x leaves | (0) (0) | (0) |

The sequences differ, so this call returns FALSE. That does not mean the trees differ: $s$
may be the wrong partner for $c$. The second call roots $T_2$ at $t$.

```graph id=a07-ti-call2 widget=player
caption: AHU with the roots $c$ and $t$. On every level the sequences agree, and both roots get 1: the trees are isomorphic.
intent: The ahu player on the second call of the two-vertex case, trees of a07-ti-trees.
algo: ahu
params: r1=c r2=t
show: state
layout: fixed
a @(0, 0.8); b @(1, 0.8); c @(2, 0.8); d @(3, 0.8); e @(4, 0.8); f @(5, 0.8); g @(2, 0); h @(3, 0); i @(4, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; c -- g; d -- h; h -- i
q @(7, 0.8); p @(8, 0.8); s @(9, 0.8); t @(10, 0.8); u @(11, 0.8); v @(12, 0.8); x @(8, 0); r @(9, 0); w @(10, 0)
q -- p; p -- s; s -- t; t -- u; u -- v; s -- r; r -- x; t -- w
```

| level | first tree, root c | second tree, root t | S₁ and S₂ | numbers |
|---|---|---|---|---|
| 3 | f, i: leaves | q, x: leaves | both empty | 0 |
| 2 | e (0), h (0), a leaf | p (0), r (0), v leaf | both (0) (0) | e, h, p, r get 1 |
| 1 | b (0), d (1, 1), g leaf | u (0), s (1, 1), w leaf | both (0) (1,1) | b, u get 1; d, s get 2 |
| 0 | c (0, 1, 2) | t (0, 1, 2) | both (0,1,2) | c, t get 1 |

Both roots get 1, so the second call returns TRUE, and so does TreeIsomorphism. The
isomorphism maps $c$ to $t$ and $d$ to $s$.

## Why it is correct

Our remark: the slides give no proof. An isomorphism keeps distances, so it keeps
eccentricities, and it maps the centre of $T_1$ onto the centre of $T_2$.

- **Different sizes.** No bijection maps one centre onto the other, so the answer FALSE is right.
- **One vertex each.** Every isomorphism maps $c$ to $d$. So it is a rooted isomorphism with
  the roots $c$ and $d$, and one call decides.
- **Two vertices each.** Every isomorphism maps $c_1$ to $d_1$ or to $d_2$. So the trees are
  isomorphic exactly when one of the two calls returns TRUE.

## Running time

::: theorem {#thm:tree-isomorphism-linear title="TreeIsomorphism runs in linear time" source="algorithms/07 p27"}
With FindCentre maintaining the list of leaves and AHU as RootedTreeIso, TreeIsomorphism runs
in time $O(n)$, where $n$ is the number of vertices of the two trees.
:::

::: intuition
The algorithm makes a fixed number of calls: two to FindCentre and at most two to AHU. Each call
is linear, so the whole algorithm is linear.
:::

The proof counts the calls and multiplies by the cost of one call.

:::: walkthrough {for=thm:tree-isomorphism-linear}
```graph id=a07-ti-cost widget=stepper
caption: The costs of TreeIsomorphism on two paths with 4 vertices.
intent: New figure: two small trees with a two-vertex centre, so that every line of the algorithm is reached.
layout: fixed
a @(0, 0.8); b @(1, 0.8); c @(2, 0.8); d @(3, 0.8)
p @(0, 0); q @(1, 0); r @(2, 0); s @(3, 0)
a -- b; b -- c; c -- d; p -- q; q -- r; r -- s
mark W1: b c
mark W2: q r
step: FindCentre on the first tree finds b, c.
class muted: a d a--b c--d
class highlight: b c
step: FindCentre on the second tree finds q, r.
class muted: p s p--q r--s
class highlight: q r
step: Both centres have 2 vertices.
class bold: b--c q--r
step: First call: AHU with the roots b and q.
unclass muted: a d a--b c--d p s p--q r--s
class source: b q
step: At worst a second call, with the roots b and r.
unclass source: q
class dashed: q
class source: r
```

::: step
We find [[fig:a07-ti-cost#W1|the centre $W_1$]] of $T_1$. With the list of leaves,
[[alg:find-centre|FindCentre]] takes time linear in the size of $T_1$: each vertex enters the
list once and is removed once. Here $a$ and $d$ go in one round.
:::

::: step
The same for [[fig:a07-ti-cost#W2|the centre $W_2$]] of $T_2$, again in linear time. Here
it is $q$, $r$.
:::

::: step
We compare the sizes of the two centres. By Jordan's theorem each is 1 or 2, so this takes
constant time. Here both are 2, and we go on to the last case.
:::

::: step
We call RootedTreeIso once. With AHU this takes time $O(n)$ by
[[thm:ahu-linear|the linear-time theorem for AHU]]. Here the roots are $b$ and $q$, and the
call answers TRUE.
:::

::: step
In the last case there is at most one more call, again $O(n)$. In total: two calls of
FindCentre, one comparison and at most two calls of AHU. A constant number of linear steps
is linear.
:::
::::

::: proof
Each call to FindCentre takes time $O(n)$, by maintaining the list of leaves. There are two
such calls. Comparing the sizes of the two centres takes constant time, because each centre
has one or two vertices.

In each case of the algorithm there are at most two calls to RootedTreeIso. With AHU, each
call takes time $O(n)$ (AHU runs in linear time). So the total time is $O(n)$.
:::

::: pitfall
In the two-vertex case one call is not enough. In the example, the call with $c$ and $s$
answers FALSE, but the trees are isomorphic. Return FALSE only when both calls fail.
:::

::: pitfall
Keep $c_1$ fixed and try both $d_1$ and $d_2$. Pairing $c_2$ with $d_2$ as the second call
tests the same thing as the first: an isomorphism that maps $c_1$ to $d_1$ maps $c_2$ to $d_2$.
:::

## Check yourself

:::: quiz {#q:a07-ti-path-star}
TreeIsomorphism runs on the path with 4 vertices and the star with 4 vertices. How many times
does it call RootedTreeIso?

- [x] 0 times.
- [ ] Once.
- [ ] Twice.

::: explanation
The centre of the path is its two middle vertices. The centre of the star is its middle
vertex, with eccentricity 1. The sizes 2 and 1 differ, so the algorithm returns FALSE right
after the two calls of FindCentre.
:::
::::

:::: quiz {#q:a07-ti-calls}
In the example, suppose FindCentre returns the centre of $T_2$ in the order $d_1 = t$,
$d_2 = s$. What happens?

- [x] The first call returns TRUE, and the second is not needed.
- [ ] Both calls return FALSE.
- [ ] The first call returns FALSE, the second TRUE.

::: explanation
The first call now roots $T_1$ at $c$ and $T_2$ at $t$. This is the call that succeeded in the
example, so it returns TRUE. The `or` needs only one TRUE.
:::
::::

## More

TreeIsomorphism works because trees have a small centre that every isomorphism respects. For
general graphs no such canonical root exists; the next part of the lecture compares graphs by
colour refinement instead.
