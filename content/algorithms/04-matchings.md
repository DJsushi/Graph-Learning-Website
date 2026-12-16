---
title: Matchings
course: algorithms
lecture: 4
slug: a04
summary: Maximum and perfect matchings in general graphs, Berge's theorem and alternating trees, Edmonds' blossom algorithm, and maximum-weight matchings by the Hungarian method.
prerequisites: [algorithms/03-minimum-cuts]
sources:
  - resources/graph-algorithms/04-matchings.pdf
status: reviewed
---

At a ball there are $n$ men and $n$ women. Each man knows exactly $k$ women and each woman knows exactly $k$ men. Can every
woman dance with a different man she knows? This asks for a [[def:perfect-matching|perfect matching]] in a bipartite graph.
This lecture finds matchings in **general** graphs. One idea drives everything: search for an augmenting path by growing a
tree. In a bipartite graph this is enough. In a general graph an odd cycle can hide the path, and Edmonds' answer is to
shrink the cycle. The last part gives the edges weights: who should do which job so that the total cost is smallest?

## Summary

- A [[def:matching|matching]] is maximum iff there is no $M$-[[def:alternating-path|augmenting path]] ([[thm:berge]]). So we look for one and swap along it.
- The tool is the [[def:alternating-tree|alternating tree]] $T$ from an exposed root, with $B(T)$ at even and $A(T)$ at odd distance. EXTEND makes it
  grow ([[alg:extend]]), AUGMENT uses it ([[alg:matching-augment]]).
- Bipartite graphs: if no edge leaves $B(T)$ for a vertex outside $T$, the tree is [[def:frustrated-tree|frustrated]] ([[lem:frustrated-bipartite]]) and there
  is no perfect matching. Time $\O(n \cdot m)$ ([[alg:perfect-bipartite]], [[thm:perfect-bipartite-time]]).
- General graphs: an edge inside $B(T)$ closes a [[def:blossom|blossom]]. Contract it ([[alg:contract-blossom]], [[lem:matching-lemma-b]]); a matching of $G/C$ extends
  to $G$ with equally many exposed vertices ([[lem:matching-lemma-a]]).
- Edmonds' algorithm does this inside the tree search ([[alg:perfect-blossom]]). A frustrated tree with no [[def:derived-graph|pseudovertex]] in $A(T)$ proves that $G$ has no
  perfect matching ([[lem:matching-lemma-c]]).
- Maximum matching: set each frustrated tree aside and go on ([[alg:maximum-matching]]). The Tutte–Berge formula proves the result maximum ([[thm:tutte-berge]]). With
  union-find the time is $\O(nm \log n)$ ([[thm:blossom-time]]).
- The [[def:assignment-problem|assignment problem]] is a minimum-weight perfect matching in a bipartite graph ([[obs:assignment-matching]]).
- Kuhn–Munkres, for a complete bipartite graph: a perfect matching in the [[def:equality-subgraph|equality subgraph]] of a [[def:feasible-labelling|feasible labelling]] has maximum weight ([[thm:kuhn-munkres]]). The
  Hungarian algorithm improves the labelling whenever its tree is stuck ([[lem:matching-lemma-y]], [[alg:hungarian]]), in time $\O(n^3)$ ([[thm:hungarian-time]]).
