---
title: Parameterized algorithms
course: algorithms
lecture: 6
slug: a06
summary: Kernelization and bounded search trees for vertex cover, and vertex cover on tree decompositions. This lecture has no slides; it is built from four readings.
prerequisites: [algorithms/05-dynamic-programming]
sources:
  - resources/graph-algorithms/supplementary/kernelization-cygan.pdf
  - resources/graph-algorithms/supplementary/kernelization-grohe.pdf
  - resources/graph-algorithms/supplementary/searchtrees-downey.pdf
  - resources/graph-algorithms/supplementary/vertexcover-niedermeier.pdf
status: reviewed
---

Is there a set of at most $k$ vertices that touches every edge? Vertex cover is NP-complete, so we do not expect a
polynomial algorithm. But often $k$ is small although the graph is large. Can we keep the explosion inside $k$ alone? This
lecture shows three ways to do it, all on vertex cover: shrink the instance first, search a small tree of choices, or use
the tree-width of the graph as the parameter. There are no slides; the lecture is built from four readings.

## Summary

- A [[def:kernel|kernel]] is a polynomial-time algorithm that turns an instance into an equivalent one whose size is bounded by a function of $k$. It is usually built from safe
  [[def:reduction-rule|reduction rules]].
- A decidable problem has a kernel iff it is fixed-parameter tractable ([[lem:fpt-kernel]], [[obs:kernel-fpt]]). Not every such problem has a polynomial
  kernel ([[prop:fpt-no-polynomial-kernel]]).
- [[def:vertex-cover|Vertex cover]]: delete isolated vertices, take every vertex of degree at least $k + 1$ ([[def:vc-reductions]]). Then a yes-instance has at most
  $k^2 + k$ vertices and $k^2$ edges ([[lem:vc-kernel-bound]]), so there is a kernel with $O(k^2)$ vertices and edges ([[thm:vc-quadratic-kernel]], [[alg:buss-reduce]]).
- [[def:bounded-search-tree|Bounded search trees]]: one end of each edge is in the cover, so branch on the two ends. Time $O(2^k \abs{V(G)})$ ([[thm:vc-search-tree]]), with better
  branching $O([5^{1/4}]^k \abs{G})$ ([[thm:vc-search-tree-degree3]]).
- Kernel first, search tree second: $O(n + m + 2^k \cdot k^2)$ ([[cor:vc-kernel-search-tree]]).
- Another parameter, the [[def:tree-width|width]] $\omega$ of a given [[def:tree-decomposition|tree decomposition]]: one table of 0/1 colourings for each bag ([[def:bag-colouring]], [[alg:td-vertex-cover]]), time
  $O(2^\omega \cdot \omega \cdot \abs{I})$ for a decomposition with the node set $I$ ([[thm:td-vertex-cover]]).
