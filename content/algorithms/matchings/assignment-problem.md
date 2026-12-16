---
title: The assignment problem
course: algorithms
chapter: matchings
order: 10
lectures: [a04]
goal: State the assignment problem and maximum-weight matching, and turn an assignment into a perfect matching of minimum weight in a bipartite graph.
needs: [algorithms/matchings/matchings, theory/bipartite/bipartite-graphs, theory/basics/graph-families]
priority: must
stage: taught
status: reviewed
---

A sales manager has three salespeople, in Austin, Boston and Chicago. Each must fly to a
different city: Denver, Edmonton or Fargo. Each ticket has a price. Which trip for whom is the
cheapest?

```graph id=a04-flights widget=figure
caption: The lecture's flight prices in dollars. Each salesperson (top) is joined to each city (bottom) by an edge with the ticket price.
intent: From the lecture (algorithms/04 p39), same table. A is Austin, B Boston, C Chicago; D is Denver, E Edmonton, F Fargo. The drawing as a weighted complete bipartite graph is new.
layout: fixed
A @(0, 1.8); B @(1.8, 1.8); C @(3.6, 1.8)
D @(0, 0); E @(1.8, 0); F @(3.6, 0)
A -- D [w=250]; A -- E [w=400 via="(1.05,0.75)"]; A -- F [w=350 via="(0.72,1.44)"]
B -- D [w=400 via="(1.4,1.4)"]; B -- E [w=600 via="(1.8,0.54)"]; B -- F [w=350 via="(3.06,0.54)"]
C -- D [w=200 via="(0.72,0.36)"]; C -- E [w=400 via="(3.06,1.26)"]; C -- F [w=250]
```

Each person flies to one city and each city gets one person. That is a perfect matching of this
graph. We want one of smallest total price.

::: example {#ex:aircon-bids title="Air conditioners" source="algorithms/04 p40"}
Three air conditioners need to be installed in the same week by three different companies. Bids
for each job are solicited from each company. To which company should each job be assigned?

| | Building X | Building Y | Building Z |
|---|---|---|---|
| Company A | 53 | 96 | 37 |
| Company B | 47 | 87 | 41 |
| Company C | 60 | 92 | 36 |
:::

## Idea

Try all six ways to give the three jobs to the three companies and add up the bids. Two of them
cost the same, and no assignment is cheaper. So the best assignment need not be unique.

```graph id=a04-aircon widget=stepper
caption: The bids as a weighted complete bipartite graph. Each of the two thick perfect matchings has total bid 176.
intent: From the lecture (algorithms/04 p40), same table. A, B, C are the companies, X, Y, Z the buildings. The two optimal assignments are new (computed).
layout: fixed
A @(0, 1.8); B @(1.8, 1.8); C @(3.6, 1.8)
X @(0, 0); Y @(1.8, 0); Z @(3.6, 0)
A -- X [w=53]; A -- Y [w=96 via="(1.05,0.75)"]; A -- Z [w=37 via="(0.72,1.44)"]
B -- X [w=47 via="(1.4,1.4)"]; B -- Y [w=87 via="(1.8,0.54)"]; B -- Z [w=41 via="(3.06,0.54)"]
C -- X [w=60 via="(0.72,0.36)"]; C -- Y [w=92 via="(3.06,1.26)"]; C -- Z [w=36]
mark first: A--X B--Y C--Z
mark second: A--Z B--X C--Y
step: The first assignment: A does X, B does Y, C does Z.
class matched: A--X B--Y C--Z
step: The second assignment: A does Z, B does X, C does Y.
unclass matched: A--X B--Y C--Z
class matched: A--Z B--X C--Y
```

Step 1 uses [[fig:a04-aircon#first|three thick edges]] with bids 53, 87 and 36. They add up to
176. Step 2 uses [[fig:a04-aircon#second|three other edges]] with bids 37, 47 and 92. They also
add up to 176. Every other assignment costs more.

## The assignment problem

::: definition {#def:assignment-problem title="Assignment problem" defines="assignment problem, agents, tasks" source="algorithms/04 p41"}
fundamental combinatorial optimization problem

setting

- set $A$ of agents
- set $T$ of tasks
- cost function $c : A \times T \to \mathbb{R}^+$
- goal: find a bijection $f : A \to T$ such that $\sum_{a \in A} c(a, f(a))$ is minimized.
:::

::: intuition
Agents are the companies, tasks are the buildings, and the cost is the bid. A bijection gives
each agent exactly one task and each task exactly one agent.
:::

The slide lists three observations. We state them as one entry.

::: observation {#obs:assignment-matching title="Assignment problem as a matching problem" source="algorithms/04 p41"}
- It corresponds to finding a minimum-weight perfect matching in a bipartite graph.
- It can be equally formulated in a maximization version (maximum-weight matching).
- We can also assume that the graph is complete bipartite (by adding 0-cost edges). In this case
  there always exists a perfect max-weight matching.
:::

::: intuition
Agents on one side, tasks on the other, one edge for every pair, weighted by the cost. A
bijection is a perfect matching, and its cost is the weight of the matching.
:::

The lecture states these without proof. Here is what they say in our two examples.

- A bijection picks one task per agent and uses each task once. In the graph above it picks
  three edges, no two sharing a vertex. That is a [[def:perfect-matching|perfect matching]] of a
  [[def:bipartite|bipartite graph]], with agents on one side and tasks on the other.
- The sum of the costs of the chosen edges is the weight of the matching. Minimizing it is the
  assignment problem.
- If a pair has no price, we add that edge, and the graph becomes
  [[def:complete-bipartite|complete bipartite]]. In the maximization version the new edge gets
  weight 0, which adds nothing to the total. When minimizing, a 0 would be the cheapest cost, so
  a missing pair needs a very large cost instead.
- A complete bipartite graph with equal sides always has a perfect matching. After filling, that
  matching may use an added edge. Then it is not a valid assignment.

How do we turn minimizing into maximizing? Take the flights and subtract each price from 600,
the highest one. The result is what we save compared with a 600-dollar ticket.

| Saving | Denver | Edmonton | Fargo |
|---|---|---|---|
| Austin | 350 | 200 | 250 |
| Boston | 200 | 0 | 250 |
| Chicago | 400 | 200 | 350 |

Every assignment uses three tickets. So its price and its saving always add up to 1800. The largest
saving is 850, and it belongs to the cheapest assignment, which costs 950.

## Maximum-weight matching

The same idea works in graphs that are not bipartite, and with weights to maximize.

::: definition {#def:max-weight-matching title="Maximum-weight matching" defines="maximum-weight matching, capacity function" source="algorithms/04 p42"}
Given a connected, undirected graph $G = (V, E)$ and a capacity function $c : E \to \mathbb{R}^+$,
find a matching $M$ s.t. $c(M)$ is maximized.
:::

::: intuition
Every edge has a weight. We choose a [[def:matching|matching]] with the largest total weight.
Taking more edges is not always better.
:::

The lecture adds three remarks. It generalizes maximum matching, where each edge $e$ has $c(e) = 1$.
In bipartite graphs it is the assignment problem. For it we assume a complete bipartite graph, so
a perfect matching always exists.

A small path shows the difference from a maximum matching.

```graph id=a04-path-weights widget=stepper
caption: A path with weights 1, 3, 1. The maximum matching has two edges and weight 2. The maximum-weight matching has one edge and weight 3.
intent: New figure. The weights 1, 3, 1 are chosen so that a maximum matching and a maximum-weight matching differ.
layout: fixed
p @(0, 0); q @(1.5, 0); r @(3, 0); s @(4.5, 0)
p -- q [w=1]; q -- r [w=3]; r -- s [w=1]
mark two: p--q r--s
mark one: q--r
step: The maximum matching: edges pq and rs. Two edges, weight 1 + 1 = 2.
class matched: p--q r--s
step: The maximum-weight matching: edge qr alone. One edge, weight 3.
unclass matched: p--q r--s
class matched: q--r
```

[[fig:a04-path-weights#two|The two outer edges]] form a maximum matching of size 2, but they weigh
only 2. [[fig:a04-path-weights#one|The middle edge]] blocks both of them, because it shares $q$
with $pq$ and $r$ with $rs$. It weighs 3, so it wins. When every weight is 1, weight and size
agree. That is the remark that the problem generalizes maximum matching.

## Check yourself

:::: quiz {#q:a04-flights-cost}
In the flight example, which assignment is cheapest? (A Austin, B Boston, C Chicago; D Denver, E Edmonton, F Fargo.)

- [ ] A to D, B to F, C to E (1000 dollars)
- [x] A to E, B to F, C to D (950 dollars)
- [ ] A to F, B to D, C to E (1150 dollars)

::: explanation
The cheapest of the six assignments is $400 + 350 + 200 = 950$. The first option costs
$250 + 350 + 400 = 1000$. The third costs $350 + 400 + 400 = 1150$.
:::
::::

:::: quiz {#q:a04-path-weight}
A path $p, q, r, s$ has edge weights $pq = 2$, $qr = 5$, $rs = 2$. What is the weight of a maximum-weight matching?

- [ ] 4
- [x] 5
- [ ] 9

::: explanation
The outer edges $pq$ and $rs$ weigh $2 + 2 = 4$. The middle edge $qr$ weighs 5, and it cannot be
combined with $pq$ or $rs$ because it shares a vertex with each. The answer 9 adds all three
edges, which is not a matching.
:::
::::

## More

The lecture names the Hungarian algorithm as the method for weighted bipartite matching. It is
based on works of Dénes Kőnig and Jenő Egerváry, published by Kuhn (1955) and Munkres (1957).
Jacobi found it in the 19th century (published 1890 in Latin, discovered 2006). It is usually
formulated with linear programming (primal-dual algorithm), and it was one of the first
combinatorial optimization algorithms.
