---
title: Algorithm gallery
aside: false
---

# Algorithm gallery

Every algorithm of both courses, run on one example that goes through every kind of step: rejected edges,
reverse residual edges, retreats, contractions, blossoms, label improvements. One line each says what it computes
and how fast; the link leads to the full page.

## Searching and degree sequences

### Breadth-first search

Distances from one vertex, layer by layer · $O(n + m)$ · [[alg:bfs]]

```graph id=gal-bfs widget=player
algo: bfs
params: source=x
x -- a; x -- b; x -- c; a -- d; b -- d; b -- e; c -- e; c -- f; d -- g; e -- g; f -- h; g -- h; e -- f
```

### Depth-first search

Discovery and finish times; tree, back, forward and cross edges · $O(n + m)$

```graph id=gal-dfs widget=player
type: directed
algo: dfs
params: source=a
layout: fixed
a @(0, 1); b @(1.2, 1.8); c @(2.4, 1); d @(1.2, 0.2); e @(3.4, 0.2); f @(4.6, 0.2)
a -> b; b -> c; c -> a; a -> c; a -> d; d -> b; e -> d; e -> f; f -> e
```

### Havel–Hakimi test

Is a sequence the degree sequence of a graph? Builds one if it is · [[alg:havel-hakimi]]

```graph id=gal-havel-hakimi widget=player
algo: havel-hakimi
params: seq="4,4,3,3,1,1,0"
```

## Minimum spanning trees

The same graph for all three.

### Kruskal

Edges by weight, skip those that close a cycle · $O(m \log n)$ · [[alg:kruskal]]

```graph id=gal-kruskal widget=player
algo: kruskal
layout: fixed
a @(0, 0.5); b @(1, 1.6); c @(1, -0.6); d @(2.6, 1.6); e @(2.6, 0.3); f @(2.1, -1.1); g @(4.1, 1.3); h @(3.7, -1.1)
a -- b [w=4]; a -- c [w=8]; b -- c [w=11]; b -- d [w=9]; c -- e [w=7]; c -- f [w=1]
d -- e [w=2]; d -- g [w=6]; e -- f [w=5]; e -- g [w=12]; f -- h [w=3]; g -- h [w=10]
```

### Jarník (Prim)

Grow one tree by the lightest edge leaving it · $O(m \log n)$ with a binary heap · [[alg:jarnik-heap]]

```graph id=gal-jarnik widget=player
algo: jarnik
params: source=a
layout: fixed
a @(0, 0.5); b @(1, 1.6); c @(1, -0.6); d @(2.6, 1.6); e @(2.6, 0.3); f @(2.1, -1.1); g @(4.1, 1.3); h @(3.7, -1.1)
a -- b [w=4]; a -- c [w=8]; b -- c [w=11]; b -- d [w=9]; c -- e [w=7]; c -- f [w=1]
d -- e [w=2]; d -- g [w=6]; e -- f [w=5]; e -- g [w=12]; f -- h [w=3]; g -- h [w=10]
```

### Borůvka

Every component takes its lightest leaving edge at once · $O(m \log n)$ · [[alg:boruvka]]

```graph id=gal-boruvka widget=player
algo: boruvka
layout: fixed
a @(0, 0.5); b @(1, 1.6); c @(1, -0.6); d @(2.6, 1.6); e @(2.6, 0.3); f @(2.1, -1.1); g @(4.1, 1.3); h @(3.7, -1.1)
a -- b [w=4]; a -- c [w=8]; b -- c [w=11]; b -- d [w=9]; c -- e [w=7]; c -- f [w=1]
d -- e [w=2]; d -- g [w=6]; e -- f [w=5]; e -- g [w=12]; f -- h [w=3]; g -- h [w=10]
```

### Edmonds (minimum-cost arborescence)

Cheapest entering arcs, contract the cycle, recurse, expand · $O(mn)$ · [[alg:edmonds-branching]]

```graph id=gal-edmonds-branching widget=player
type: directed
algo: edmonds-branching
params: root=r
layout: fixed
r [class=source] @(0, 1); a @(1, 1); b @(2, 1); c @(0, 0); d @(1, 0); e @(2, 0)
r -> a [w=2]; a -> b [w=6]; r -> c [w=5]; c -> a [w=1]; a -> d [w=3]
a -> e [w=8]; b -> e [w=9]; d -> c [w=4]; d -> e [w=7]
```

## Maximum flow

Ford–Fulkerson, Edmonds–Karp and MPM on the same network. Dinic on the network of the blocking-flow example,
which has dead ends.

### Ford–Fulkerson

Any augmenting path (here by DFS); reverse edges cancel flow · $O(nm \cdot C)$ · [[alg:ford-fulkerson]]

```graph id=gal-ford-fulkerson widget=player
type: directed
algo: ford-fulkerson
params: source=s sink=t
layout: fixed
s [class=source] @(0, 0); a @(1.5, 1); b @(1.5, 0); c @(3, 1); d @(3, 0); t [class=sink] @(4.5, 0)
s -> a [c=10]; s -> b [c=10]; a -> b [c=2]; a -> c [c=4]; a -> d [c=8]; b -> d [c=9]; d -> c [c=9]; c -> t [c=10]; d -> t [c=10]
```

### Edmonds–Karp

Always a shortest augmenting path (BFS) · $O(m^2 n)$ · [[alg:edmonds-karp]]

```graph id=gal-edmonds-karp widget=player
type: directed
algo: edmonds-karp
params: source=s sink=t
layout: fixed
s [class=source] @(0, 0); a @(1.5, 1); b @(1.5, 0); c @(3, 1); d @(3, 0); t [class=sink] @(4.5, 0)
s -> a [c=10]; s -> b [c=10]; a -> b [c=2]; a -> c [c=4]; a -> d [c=8]; b -> d [c=9]; d -> c [c=9]; c -> t [c=10]; d -> t [c=10]
```

### Dinic

Level graph, then a blocking flow by advance and retreat; repeat · $O(mn^2)$ · [[alg:dinic]]

```graph id=gal-dinic widget=player
type: directed
algo: dinic
params: source=s sink=t
layout: fixed
s [class=source] @(0, 0); p @(1, 1.6); q @(1, 0); r @(2, 1.6); x @(2, 0); t [class=sink] @(3, 0)
s -> p [c=9]; s -> q [c=4]; p -> r [c=5]; r -> q [c=9]; r -> t [c=3]; q -> x [c=5]; x -> t [c=9]
```

### MPM

Blocking flow from the vertex of least throughput: push to $t$, pull from $s$ · $O(n^3)$ · [[alg:mpm]]

```graph id=gal-mpm widget=player
type: directed
algo: mpm
params: source=s sink=t
layout: fixed
s [class=source] @(0, 0); a @(1.5, 1); b @(1.5, -1); c @(3, 1); d @(3, -1); t [class=sink] @(4.5, 0)
s -> a [c=10]; s -> b [c=10]; a -> b [c=2]; a -> c [c=4]; a -> d [c=8]; b -> d [c=9]; d -> c [c=6]; c -> t [c=10]; d -> t [c=10]
```

## Cuts

The same network for all three.

### Stoer–Wagner (Nagamochi–Ibaraki)

Global minimum cut: phases of legal orderings, merge the last two · $O(nm + n^2 \log n)$ · [[alg:stoer-wagner]]

```graph id=gal-stoer-wagner widget=player
algo: stoer-wagner
params: start=a
layout: fixed
a @(0, 0); b @(1.5, 1); c @(3.5, 1); d @(5, 0); e @(3.5, -1); f @(1.5, -1)
a -- b [c=10]; a -- f [c=8]; b -- c [c=4]; b -- f [c=3]; b -- e [c=2]; c -- f [c=2]; c -- e [c=4]; c -- d [c=5]; f -- e [c=3]; f -- d [c=2]; e -- d [c=7]
```

### Karger (CONTRACT)

Global minimum cut, randomised: contract random edges until two vertices are left · $O(n^2)$ per run ·
[[alg:karger]]

```graph id=gal-karger widget=player
algo: karger
params: seed=5
layout: fixed
1 @(0, 1.2); 2 @(-1.6, 0); 3 @(-0.5, 0); 4 @(0, -1.2); 5 @(2, 1.2); 6 @(3.4, 0); 7 @(2.6, 0); 8 @(2, -1.2)
1 -- 2; 1 -- 3; 1 -- 4; 2 -- 3; 2 -- 4; 3 -- 4; 5 -- 6; 5 -- 7; 5 -- 8; 6 -- 7; 6 -- 8; 7 -- 8; 1 -- 5; 4 -- 8
```

### Gomory–Hu tree

All minimum $s$–$t$ cuts in one tree: split a node by a minimum cut, $n - 1$ times · $n - 1$ flow computations ·
[[alg:gomory-hu]]

```graph id=gal-gomory-hu widget=player
algo: gomory-hu
params: pairs="b f, a b, c f, d e, c e"
layout: fixed
a @(0, 0); b @(1.5, 1); c @(3.5, 1); d @(5, 0); e @(3.5, -1); f @(1.5, -1)
a -- b [c=10]; a -- f [c=8]; b -- c [c=4]; b -- f [c=3]; b -- e [c=2]; c -- f [c=2]; c -- e [c=4]; c -- d [c=5]; f -- e [c=3]; f -- d [c=2]; e -- d [c=7]
```

## Matchings

### Perfect matching in a bipartite graph

Alternating trees: EXTEND, AUGMENT, start a new tree · $O(nm)$ · [[alg:perfect-bipartite]]

```graph id=gal-perfect-bipartite widget=player
algo: perfect-bipartite
layout: fixed
a @(0, 3); d @(1.85, 3); g @(3.5, 3)
b @(0, 1.6); e @(1.8, 1.6); h @(3.6, 1.55); j @(5.4, 1.45)
c @(0, 0); f @(1.8, 0); i @(3.45, 0)
a -- d; a -- b; d -- e; d -- h; b -- e; b -- c
e -- f; f -- h; g -- h; g -- j; h -- i; i -- j
```

### Edmonds' blossom algorithm

Perfect matching in any graph: an odd cycle in the tree is contracted, expanded at the end · $O(nm \log n)$ ·
[[alg:perfect-blossom]]

```graph id=gal-perfect-blossom widget=player
algo: perfect-blossom
layout: fixed
r @(0, 0); a @(1, 0); b @(2, 0); c @(2.7, 0.9); d @(3.8, 0.6); e @(3.8, -0.6); f @(2.7, -0.9); g @(5, 0.6)
r -- a; a -- b [class=matched]; b -- c; c -- d [class=matched]; d -- e; e -- f [class=matched]; f -- b; d -- g
```

### Hungarian algorithm

Maximum-weight perfect matching in a bipartite graph: trees in the equality graph, improve the labelling when
stuck · $O(n^3)$ · [[alg:hungarian]]

```graph id=gal-hungarian widget=player
algo: hungarian
layout: fixed
a1 @(0, 1); b1 @(1, 1.8); a2 @(2, 1); b2 @(2, 0); a3 @(1, -0.8); b3 @(0, 0)
a1 -- b1 [w=3]; b1 -- a2 [w=4]; a2 -- b2 [w=6]; b2 -- a3 [w=3]; a3 -- b3 [w=4]; b3 -- a1 [w=1]; a1 -- b2 [w=5]
```

## Dynamic programming on trees

### Maximum independent set in a forest

Take a leaf, delete its neighbour, repeat · $O(n)$ · [[alg:forest-independent-set]]

```graph id=gal-forest-independent-set widget=player
algo: forest-independent-set
layout: tree root=r
r; a; b; c; d; e; f; g; h; i; j
r -- a; r -- b; a -- c; a -- d; a -- e; b -- f; b -- g; d -- h; d -- i; g -- j
```

### Maximum-weight independent set in a tree

Post-order, two values per vertex: best with it and best without it · $O(n)$ · [[alg:tree-mwis]]

```graph id=gal-tree-mwis widget=player
algo: tree-mwis
layout: tree root=r
vertex-label: "{id}{w}"
r [w=10]; a [w=5]; b [w=8]; c [w=4]; d [w=4]; e [w=9]; f [w=3]; g [w=11]; h [w=2]; i [w=7]; j [w=8]
r -- a; r -- b; a -- c; a -- d; a -- e; b -- f; b -- g; d -- h; d -- i; g -- j
```

## Isomorphism

### FindCentre

Strip all leaves round by round; one or two vertices are left · $O(n)$ · [[alg:find-centre]]

```graph id=gal-find-centre widget=player
algo: find-centre
layout: fixed
a @(0, 0.8); b @(1, 0.8); c @(2, 0.8); d @(3, 0.8); e @(4, 0.8); f @(5, 0.8); g @(2, 0); h @(3, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; c -- g; d -- h
```

### AHU (rooted tree isomorphism)

Number the vertices level by level, bottom up, by the sorted numbers of their children · $O(n)$ · [[alg:ahu]]

```graph id=gal-ahu widget=player
algo: ahu
params: r1=r r2=R
layout: fixed
r @(3.2, 2.4); a @(1.2, 1.6); b @(5, 1.6)
c @(0.4, 0.8); d @(1.2, 0.8); e @(2, 0.8); f @(4, 0.8); g @(5, 0.8); h @(6, 0.8)
i @(3.6, 0); j @(4.4, 0); k @(5.6, 0); l @(6.4, 0)
r -- a; r -- b; a -- c; a -- d; a -- e; b -- f; b -- g; b -- h; f -- i; f -- j; h -- k; h -- l
R @(10.7, 2.4); B @(9.2, 1.6); A @(12.2, 1.6)
F @(7.8, 0.8); H @(9.4, 0.8); G @(10.4, 0.8); C @(11.4, 0.8); D @(12.2, 0.8); E @(13, 0.8)
I @(7.4, 0); J @(8.2, 0); K @(9, 0); L @(9.8, 0)
R -- B; R -- A; B -- F; B -- H; B -- G; F -- I; F -- J; H -- K; H -- L; A -- C; A -- D; A -- E
```

### Colour refinement

Recolour by the multiset of neighbour colours until stable; a path needs the most rounds ·
$O((n + m) \log n)$ · [[alg:colour-refinement]]

```graph id=gal-colour-refinement widget=player
algo: colour-refinement
layout: fixed
a @(0, 0); b @(1, 0); c @(2, 0); d @(3, 0); e @(4, 0); f @(5, 0); g @(6, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- g
```
