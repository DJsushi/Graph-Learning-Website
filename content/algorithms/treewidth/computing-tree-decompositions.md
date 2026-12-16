---
title: Computing tree decompositions
course: algorithms
chapter: treewidth
order: 7
lectures: [a05]
goal: Say why the dynamic programs need a decomposition as input, and state what is known about computing one.
needs: [algorithms/treewidth/tree-decompositions, algorithms/treewidth/tree-width, algorithms/treewidth/separation, algorithms/treewidth/independent-set-on-tree-decompositions, algorithms/treewidth/nice-tree-decompositions]
stage: taught
priority: should
status: reviewed
---

The dynamic program [[alg:td-max-independent-set|TD-MAX-INDEPENDENT-SET]] needs a [[def:tree-decomposition|tree decomposition]] of
small width. Where does it come from? Here is the catch: in all our algorithms so far, the
decomposition is part of the input.

```graph id=a05-ctd-input widget=figure
caption: The a–h graph is given together with a tree decomposition whose bags have at most 3 vertices, so the width is 2. The dynamic program runs along the tree, and it also needs the edges and weights of the graph.
intent: New figure on the graph and decomposition of algorithms/05 p29, same names and positions as a05-sep-opening. The lecture has no figure on p49-51.
layout: fixed
panel: graph G
a @(0.5, 1.4); b @(0, 0.7); c @(1, 0.7); d @(2, 0.7)
e @(0, 0); f @(1, 0); g @(2, 0); h @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
panel: tree T
t1 [bag="c d f" label="cdf"] @(1.5, 1.4); t2 [bag="b c f" label="bcf"] @(0.75, 0.7)
t3 [bag="d f g" label="dfg"] @(2.25, 0.7); t4 [bag="a b c" label="abc"] @(0, 0)
t5 [bag="b e f" label="bef"] @(1.5, 0); t6 [bag="g h" label="gh"] @(2.5, 0)
t1 -- t2; t1 -- t3; t2 -- t4; t2 -- t5; t3 -- t6
```

What if the decomposition we are given is not nice? The lecture says a decomposition of width $k$ with $O(n)$ nodes can be turned into a nice one of width $k$ with $O(k \cdot n)$ nodes in time $O(k^2 \cdot n)$ ([[lem:nice-td-conversion|the conversion lemma]]). We do not prove this here.

What if no decomposition is given at all? We must find one ourselves. That is hard in general.

::: theorem {#thm:tw-np-hard title="Deciding tree-width is NP-hard" source="algorithms/05 p49, p51"}
Given a graph $G$ and an integer $k$, it is NP-hard to decide whether the tree-width of $G$ is at
most $k$.
:::

The lecture states this without proof.

::: intuition
If $k$ is part of the input, we cannot hope for a polynomial-time exact method, unless P = NP. But in practice we expect $k$
to be small, and then the next result helps.
:::

## Fixed width

For a fixed $k$ the problem becomes easy: the running time is linear in $n$. The price is a huge
dependence on $k$.

<!-- REVIEW: the slide says "width k"; "at most k" is meant, since a graph with at most k vertices has no bag of k + 1 vertices. -->
::: theorem {#thm:bodlaender title="Bodlaender" source="algorithms/05 p51"}
For every fixed $k$, there exists a linear-time algorithm that finds a tree decomposition of $G$
of width at most $k$ (if such a decomposition exists). The running time is $2^{O(k^3)} \cdot n$.
:::

The lecture states this without proof.

::: intuition
For a fixed width the search is linear in the size of the graph, but the constant is huge.
:::

That factor is useless already for small $k$, so one more result trades width for speed.

<!-- REVIEW: the slide says "width 4k + 1"; "at most 4k + 1" is meant, as a small graph has no bag of 4k + 2 vertices. The uniformity of the bound O(3^{3k}·k·n) in k is stated as on the slide. -->
::: theorem {#thm:tw-approximation title="Approximating tree-width" source="algorithms/05 p51"}
For every fixed $k$, there exists an algorithm that finds a tree decomposition of $G$ of width
at most $4k + 1$ (if the tree-width of $G$ is at most $k$), running in time $O(3^{3k} \cdot k \cdot n)$.
:::

The lecture states this without proof.

::: intuition
We accept a wider decomposition and get a much smaller factor in $k$. The whole pipeline stays
linear in $n$ for fixed $k$.
:::

Here are the factors in front of $n$ in the two bounds, with every hidden constant set to 1.

| k | Bodlaender | approximation |
|---|---|---|
| 2 | 256 | 1458 |
| 3 | 134 217 728 | 59 049 |
| 4 | about 18 000 000 000 000 000 000 | 2 125 764 |

From $k = 3$ on, the approximation has the smaller factor. The price is the width: for $k = 3$ it
promises at most 13 instead of 3.

In the example the tree-width is at most 2. Given $k = 2$, the approximation returns a
decomposition of width at most 9.

```graph id=a05-ctd-width widget=stepper
caption: Reading the width off the decomposition of the a-h graph. The filled vertices form the bag of the node named in the step.
intent: New stepper on the graph of algorithms/05 p29, for the definition of width.
layout: fixed
a @(0.5, 1.4); b @(0, 0.7); c @(1, 0.7); d @(2, 0.7)
e @(0, 0); f @(1, 0); g @(2, 0); h @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
step: The bag of the node bcf has 3 vertices.
class highlight: b c f
step: The bag of the node gh has only 2 vertices.
unclass highlight: b c f
class highlight: g h
step: No bag has more than 3 vertices, so the width is 3 minus 1, that is 2.
unclass highlight: g h
class highlight: c d f
```

:::: quiz {#q:a05-ctd-which}
Which statements follow from the results above?

- [x] For every fixed $k$, we can decide $\operatorname{tw}(G) \le k$ in time linear in $n$.
- [ ] We can decide in polynomial time whether $\operatorname{tw}(G) \le k$ when $k$ is part of the input.
- [x] If $\operatorname{tw}(G) \le k$, the approximation returns a decomposition of width at most $4k + 1$.

::: explanation
Bodlaender's algorithm finds a decomposition of width at most $k$ if one exists, so it decides the
question in time $2^{O(k^3)} \cdot n$, linear in $n$ for fixed $k$. With $k$ in the input the
problem is NP-hard. The approximation gives width at most $4k + 1$ whenever the tree-width is at most $k$.
:::
::::
