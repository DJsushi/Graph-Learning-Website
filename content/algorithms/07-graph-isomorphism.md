---
title: Graph isomorphism
course: algorithms
lecture: 7
slug: a07
summary: The graph isomorphism problem, isomorphism of rooted and unrooted trees (AHU), colour refinement and its fast implementation, and the Weisfeiler–Lehman and individualisation-refinement methods.
prerequisites: [algorithms/05-dynamic-programming]
sources:
  - resources/graph-algorithms/07-isomorphism.pdf
  - resources/graph-algorithms/gitables.pdf
status: reviewed
---

Are two drawings the same graph? Chemists ask this when they look up a compound in a database, and circuit designers when
they compare a layout with its schematic. Graph isomorphism has a rare status: no polynomial algorithm is known, and it is
not known to be NP-complete either. This lecture starts with trees, where the question has a linear-time answer. Then it
turns to a simple test for all graphs: colour the vertices by what they see around them, and refine. The test can fail on
regular graphs. The last part shows two ways to repair it.

## Summary

- [[def:graph-isomorphism-problem|Graph isomorphism]] is in NP and not known to be NP-complete; there is a quasipolynomial algorithm ([[thm:gi-complexity-status]]). Subgraph
  isomorphism is NP-complete ([[thm:subgraph-isomorphism-np-complete]]).
- [[def:rooted-tree-isomorphism|Rooted trees]]: compute a [[def:knuth-code|canonical name]] for each node from the sorted names of its children ([[alg:compute-canonical]]). AHU uses short
  names level by level and runs in $O(n)$ ([[alg:ahu]], [[thm:ahu-linear]]).
- Unrooted trees: take the [[def:graph-centre|centre]] as the root. It is one vertex or two adjacent ones ([[thm:jordan-centre]]), so $O(n)$ in total
  ([[alg:tree-isomorphism]], [[thm:tree-isomorphism-linear]]).
- [[def:colour-refinement-relation|Colour refinement]]: two vertices keep a common colour if they have equally many neighbours of each colour. It [[def:cr-distinguishes|identifies]] all forests
  ([[thm:cr-identifies-forests]]) and almost all graphs ([[thm:cr-identifies-almost-all]]), but it does not distinguish regular graphs with equal numbers of vertices
  and edges ([[obs:cr-regular-graphs]]).
- Fast implementation: a queue of colours ([[alg:colour-refinement-cr1]]), the largest part keeps its colour ([[alg:colour-refinement-cr2]], [[lem:cr2-colour-changes]]), and counting
  only at the neighbours ([[alg:colour-refinement]]). Time $O((n + m) \log n)$ ([[thm:colour-refinement-time]]).
- $k$-WL colours $k$-tuples of vertices ([[def:weisfeiler-lehman]]). It takes time $n^{\O(k)}$ and sees more with larger $k$ ([[thm:wl-power]]), but for every $k$ some pair
  of graphs defeats it ([[thm:wl-limits]]).
- [[def:individualisation|Individualisation]] refinement marks a vertex by hand, refines, and branches over the candidates in the other graph ([[alg:iso-ir]]). It is always
  correct, and exponential in the worst case.
