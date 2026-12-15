---
title: "Augmenting paths"
course: algorithms
chapter: flows
order: 6
lectures: [a02]
stage: split
priority: must
status: draft
---

::: definition {#def:augmenting-path title="Augmenting path, bottleneck capacity" defines="augmenting path, bottleneck capacity" source="algorithms/02 p12"}
An **augmenting path** is a path $P$ from $s$ to $t$ in $G_f$. The **bottleneck capacity** $\delta$ of $P$ is the minimum residual capacity among the
edges of $P$.
:::

::: intuition
An augmenting path is a route along which every step can take $\delta > 0$ more units: forward edges that are not full and reverse edges
that cancel existing flow. Example: in [[fig:a02-residual-example]], $s \to a \to b \to d \to t$ is an augmenting path with residual capacities
$2, 2, 9, 2$, so $\delta = 2$. Non-example: $s \to a \to d \to t$ is no longer one, since $(a, d)$ is saturated and not in $G_f$.
:::

::: pitfall
Augmenting paths live in the residual graph $G_f$, not in $G$, and they may use reverse edges $e^R$. An algorithm that only looks for
$s$–$t$ paths of unsaturated edges of $G$ can get stuck below the maximum; see the [[def:blocking-flow|blocking flow]] in [[fig:a02-blocking-flow]].
:::

For an augmenting path $P$ with bottleneck capacity $\delta$, define
$$f'(e) = \begin{cases} f(e) + \delta & \text{if } e \in P, \\ f(e) - \delta & \text{if } e^R \in P, \\ f(e) & \text{otherwise.} \end{cases}$$

::: lemma {#lem:augment title="Augmenting increases the flow" source="algorithms/02 p12"}
$f'$ is a flow with $\abs{f'} = \abs{f} + \delta$.
:::

::: intuition
Along the path, each inner vertex receives $\delta$ more (or gives back $\delta$ less) on one side and passes on $\delta$ more (or takes back
$\delta$ less) on the other, so conservation survives, and $\delta$ never exceeds what any edge allows. Only $s$ gains: $\delta$ more leaves it.
Example: step 4 of [[ex:ford-fulkerson-demo]] goes $s \to b \to a \to c \to t$; at $b$, the $2$ units that used to go $a \to b$ are cancelled and
replaced by $2$ units from $s$, and at $a$ those $2$ units now go to $c$ instead of $b$.
:::

```graph id=a02-augment-example widget=figure
caption: Augmenting the flow of value $8$. Left: the augmenting path $s \to a \to b \to d \to t$ in $G_f$, with residual capacities $2, 2, 9, 2$, so $\delta = 2$. Right: the new flow $f'$ in $G$ (labels $f'/c$), of value $10$.
intent: New figure for def:augmenting-path and lem:augment, the example of the definition's intuition (step 2 of ex:ford-fulkerson-demo). Left panel is the residual panel of a02-residual-example with the path marked.
type: directed
layout: fixed
layout-sync: true
panel: residual network $G_f$
edge-label: "{c}"
s [class=source] @(0, 0); a @(1.5, 1); b @(1.5, 0); c @(3, 1); d @(3, 0); t [class=sink] @(4.5, 0)
s -> a [c=2 class=path]; a -> s [c=8 class=back bend=0.3]; s -> b [c=10]; a -> b [c=2 class=path]; a -> c [c=4]; d -> a [c=8 class=back]; b -> d [c=9 class=path]; d -> c [c=9]; c -> t [c=10]; d -> t [c=2 class=path]; t -> d [c=8 class=back bend=0.3]
panel: network $G$ with $f'$
s [class=source] @(0, 0); a @(1.5, 1); b @(1.5, 0); c @(3, 1); d @(3, 0); t [class=sink] @(4.5, 0)
s -> a [f=10 c=10 class="path saturated"]; s -> b [f=0 c=10]; a -> b [f=2 c=2 class="path saturated"]; a -> c [f=0 c=4]; a -> d [f=8 c=8 class=saturated]; b -> d [f=2 c=9 class=path]; d -> c [f=0 c=9]; c -> t [f=0 c=10]; d -> t [f=10 c=10 class="path saturated"]
```

The lecture states this without proof.

::: algorithm {#alg:augment title="AUGMENT" source="algorithms/02 p13"}
```pseudo
AUGMENT(f, c, P):
    b ← bottleneck capacity of P        // @bottleneck
    foreach edge e ∈ P do               // @loop
        if e ∈ E then                   // @forward
            f(e) ← f(e) + b             // @increase
        else                            // e = (e')^R for an edge e' ∈ E
            f(e^R) ← f(e^R) − b         // @decrease
    return f                            // @return
```
:::
<!-- REVIEW: slide p13 line 6 reads "f(e^R) ← f(e) − b" (typo); the lesson's f(e^R) ← f(e^R) − b is the intended update. -->

::: intuition {for=alg:augment}
AUGMENT is [[lem:augment]] as code: a residual edge that exists in $G$ gets $b$ more units; a reverse edge $e^R$ stands for cancelling
$b$ units on the original edge, so the flow of that original edge decreases. Example: with $P = s \to b \to a \to c \to t$ and $b = 2$, the edges
$(s, b)$, $(a, c)$, $(c, t)$ gain $2$ and the edge $(a, b)$, traversed backwards as $(b, a)$, loses $2$.
:::
