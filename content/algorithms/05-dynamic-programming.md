---
title: Dynamic programming for hard problems
course: algorithms
lecture: 5
slug: a05
summary: Dynamic programming on trees and circular-arc graphs, then tree decompositions and tree-width, with nice decompositions as the setting for independent set, colouring and Hamiltonian cycle.
prerequisites: [algorithms/04-matchings]
sources:
  - resources/graph-algorithms/05-trees.pdf
status: reviewed
---

Colouring with $k$ colours, independent set and Hamiltonian path are NP-complete in general, and easy or even trivial on
trees. Why? A tree can be broken down into subproblems with a very limited interaction: a subtree meets the rest of the
tree in a single vertex. This lecture uses that principle first on trees and on the arcs of a ring. Then it asks how far
it can be generalized. The answer is **tree-width**: a number that says how similar a graph is to a tree. If it is small,
dynamic programming still works, with a small table for each bag in place of two values for each vertex.

## Summary

- Trees, no weights: some [[def:maximum-independent-set|maximum independent set]] contains a given leaf ([[lem:mist]]), so a greedy algorithm works ([[alg:forest-independent-set]]).
- Trees with weights: two values for each vertex, "in" and "out", from the leaves to the root ([[def:opt-in-out]], [[alg:tree-mwis]]).
- [[def:circular-arc-colouring|Circular-arc colouring]]: the depth is only a lower bound ([[obs:arc-colouring-depth]]). Walk once around the ring and keep, at
  each edge, the possible colourings of the arcs there; time $\O(k! \cdot n)$ ([[alg:circular-arc-colouring]], [[prop:circular-arc-colouring-time]]).
- A [[def:tree-decomposition|tree decomposition]] covers the vertices and edges of $G$ by bags, and the bags that contain a vertex are connected in $T$. Its width is the largest
  bag size minus 1, and [[def:tree-width|tree-width]] is the smallest width. Forests have tree-width at most 1, cycles 2, $K_n$ has $n - 1$ ([[obs:tree-width-of-classes]]).
- Bags separate: remove a bag ([[lem:node-separation]]), or the common part of two neighbouring bags ([[lem:edge-separation]]), and the sides have no
  edge between them.
- [[def:maximum-weight-independent-set|Maximum-weight independent set]]: one value $M_t(U)$ for every independent $U \subseteq X_t$ ([[def:td-mwis-values]], [[obs:td-mwis-recurrence]]). For a
  decomposition of width $k$ with $O(n)$ nodes the time is $O(4^{k+1} \cdot k \cdot n)$ ([[thm:td-mwis-time]]).
- A [[def:nice-tree-decomposition|nice decomposition]] has only Leaf, Introduce, Forget and Join nodes. Any decomposition with $O(n)$ nodes can be made nice with
  $O(k \cdot n)$ nodes ([[lem:nice-td-conversion]]). Then one small rule for each type is enough: independent set ([[obs:nice-td-mwis]]), 3-colouring
  ([[obs:td-3-colouring]]).
- Deciding $\operatorname{tw}(G) \le k$ is NP-hard ([[thm:tw-np-hard]]). For fixed $k$ it takes linear time ([[thm:bodlaender]]). If $\operatorname{tw}(G) \le k$, a
  decomposition of width at most $4k + 1$ can be found with a much smaller factor for large $k$ ([[thm:tw-approximation]]).
