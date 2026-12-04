"""Writes src/scripts/backprop-data.ts for the two <backprop-plot> animations: the graph of one neuron ("chain") and
of a 2-2-2 network ("net"), each with node positions, the values and gradients to show, and a timeline of steps
(forward pass, loss, backward pass, gradient vector, and for the network one gradient descent step). The numbers come
from _numbers.py. Run: python3 _export.py"""
import json
from pathlib import Path

from _numbers import chain as C, B, W1, W2, W1n, W2n, L_new, ETA, X

f3 = lambda v: f"{v:.3f}".replace("-", "−")
f2 = lambda v: f"{v:.2f}".replace("-", "−")
f1 = lambda v: f"{v:g}".replace("-", "−")


def node(id, x, y, label, kind="op", gpos="below", r=22):
    return dict(id=id, x=x, y=y, label=label, kind=kind, gpos=gpos, r=r)


def graph(nodes, edges, vec, steps, w, h, gscale):
    ids = [n["id"] for n in nodes]
    ed = [dict(a=ids.index(e[0]), b=ids.index(e[1]), **e[2]) for e in edges]
    keys = [(e[0], e[1]) for e in edges]

    def item(t, *ref):
        if t in ("fwd", "bwd", "setw"):
            return [t, keys.index((ref[0], ref[1])), *ref[2:]]
        if t in ("val", "grad", "setv"):
            return [t, ids.index(ref[0]), *ref[1:]]
        return [t, *ref]

    st = [dict(text=s[0], ms=s[1], items=[item(*i) for i in s[2]]) for s in steps]
    return dict(w=w, h=h, gscale=gscale, nodes=nodes, edges=ed, vec=vec, steps=st)


# ---- one neuron ----
chain = graph(
    nodes=[node("x", 60, 80, "x", "in"), node("w", 60, 190, "w", "param"), node("b", 320, 50, "b", "param", "right"),
           node("z", 230, 140, "z = wx + b"), node("a", 390, 140, "a = σ(z)"), node("L", 550, 140, "L = (a − y)²", "loss")],
    edges=[("x", "z", {}), ("w", "z", dict(local="× 1.5", g=C["dL_dw"])),
           ("b", "z", dict(local="× 1", g=C["dL_db"])), ("z", "a", dict(local=f"× {f3(C['da_dz'])}", g=C["dL_dz"])),
           ("a", "L", dict(local=f"× ({f3(C['dL_da'])})", g=C["dL_da"]))],
    vec=dict(x=612, y=96, title="∇L", rows=[dict(label="∂L/∂w", val=f3(C["dL_dw"]), g=C["dL_dw"]),
                                            dict(label="∂L/∂b", val=f3(C["dL_db"]), g=C["dL_db"])]),
    steps=[
        ("one neuron, input x = 1.5, target y = 1", 1800, [("val", "x", "1.5"), ("val", "w", "0.8"), ("val", "b", "−0.2")]),
        ("forward pass: z = wx + b", 1700, [("fwd", "x", "z"), ("fwd", "w", "z"), ("fwd", "b", "z"), ("val", "z", f2(C["z"]))]),
        ("forward pass: a = σ(z)", 1500, [("fwd", "z", "a"), ("val", "a", f3(C["a"]))]),
        ("forward pass: the loss L = (a − y)²", 1500, [("fwd", "a", "L"), ("val", "L", f3(C["L"]))]),
        ("backward pass: start with ∂L/∂L = 1", 1500, [("grad", "L", "1")]),
        ("multiply by ∂L/∂a = 2(a − y)", 2000, [("bwd", "a", "L"), ("grad", "a", f3(C["dL_da"]))]),
        ("multiply by ∂a/∂z = σ′(z) = a(1 − a)", 2000, [("bwd", "z", "a"), ("grad", "z", f3(C["dL_dz"]))]),
        ("multiply by ∂z/∂w = x = 1.5 and ∂z/∂b = 1", 2300, [("bwd", "w", "z"), ("bwd", "b", "z"), ("grad", "w", f3(C["dL_dw"])),
                                                     ("grad", "b", f3(C["dL_db"])), ("vec", 0), ("vec", 1)]),
        ("the gradient: one partial derivative per parameter", 2600, [("hl",)]),
    ],
    w=710, h=270, gscale=12,
)

# ---- 2-2-2 network ----
g1, g2 = B["g1"], B["g2"]
P = B["parts"]
wl = lambda k, v: f"w{'₁₂₃₄₅₆₇₈'[k - 1]} = {f1(v)}"
net_edges = [("x1", "h1", dict(wl=wl(1, W1[0, 0]), g=g1[0, 0])), ("x2", "h1", dict(wl=wl(2, W1[0, 1]), g=g1[0, 1])),
             ("x1", "h2", dict(wl=wl(3, W1[1, 0]), g=g1[1, 0])), ("x2", "h2", dict(wl=wl(4, W1[1, 1]), g=g1[1, 1])),
             ("h1", "y1", dict(wl=wl(5, W2[0, 0]), g=g2[0, 0])), ("h2", "y1", dict(wl=wl(6, W2[0, 1]), g=g2[0, 1])),
             ("h1", "y2", dict(wl=wl(7, W2[1, 0]), g=g2[1, 0])), ("h2", "y2", dict(wl=wl(8, W2[1, 1]), g=g2[1, 1])),
             ("y1", "L", dict(g=B["d2"][0])), ("y2", "L", dict(g=B["d2"][1]))]
order = [(0, 0, 0), (0, 0, 1), (0, 1, 0), (0, 1, 1), (1, 0, 0), (1, 0, 1), (1, 1, 0), (1, 1, 1)]
grads = [(g1, g2)[m][i, j] for m, i, j in order]
news = [(W1n, W2n)[m][i, j] for m, i, j in order]
nk = [("x1", "h1"), ("x2", "h1"), ("x1", "h2"), ("x2", "h2"), ("h1", "y1"), ("h2", "y1"), ("h1", "y2"), ("h2", "y2")]
plus = lambda a, b: f"{f3(a)} {'−' if b < 0 else '+'} {f3(abs(b))}"
net = graph(
    nodes=[node("x1", 60, 90, "x₁", "in"), node("x2", 60, 250, "x₂", "in"), node("h1", 230, 90, "h₁", gpos="above"), node("h2", 230, 250, "h₂"),
           node("y1", 400, 90, "ŷ₁   (y₁ = 1)"), node("y2", 400, 250, "ŷ₂   (y₂ = 0)"), node("L", 520, 170, "L", "loss")],
    edges=net_edges,
    vec=dict(x=590, y=62, title="∇L", rows=[dict(label=f"∂L/∂w{'₁₂₃₄₅₆₇₈'[k]}", val=f3(g), g=g) for k, g in enumerate(grads)]),
    steps=[
        ("2 inputs, 2 hidden sigmoid neurons, 2 outputs", 1800, [("val", "x1", "1"), ("val", "x2", "2")]),
        ("forward pass: hidden layer, h = σ(weighted sum)", 1900, [("fwd", *k) for k in nk[:4]] + [("val", "h1", f3(B["h"][0])), ("val", "h2", f3(B["h"][1]))]),
        ("forward pass: output layer, ŷ = weighted sum", 1900, [("fwd", *k) for k in nk[4:]] + [("val", "y1", f3(B["yhat"][0])), ("val", "y2", f3(B["yhat"][1]))]),
        ("forward pass: the loss L = (ŷ₁ − y₁)² + (ŷ₂ − y₂)²", 1900, [("fwd", "y1", "L"), ("fwd", "y2", "L"), ("val", "L", f3(B["L"]))]),
        ("backward pass: start with ∂L/∂L = 1", 1500, [("grad", "L", "1")]),
        ("each output: ∂L/∂ŷ = 2(ŷ − y)", 1900, [("bwd", "y1", "L"), ("bwd", "y2", "L"), ("grad", "y1", f3(B["d2"][0])), ("grad", "y2", f3(B["d2"][1]))]),
        ("output weights: ∂L/∂w = ∂L/∂ŷ × h", 2300, [("bwd", *k) for k in nk[4:]] + [("vec", k) for k in range(4, 8)]),
        ("hidden layer: the gradients from both outputs add up", 2600, [("grad", "h1", f"{plus(P[0, 0], P[1, 0])} = {f3(B['dh'][0])}"),
                                                                        ("grad", "h2", f"{plus(P[0, 1], P[1, 1])} = {f3(B['dh'][1])}")]),
        ("through the sigmoid: multiply by σ′(z)", 2000, [("grad", "h1", f3(B["d1"][0])), ("grad", "h2", f3(B["d1"][1]))]),
        ("first-layer weights: ∂L/∂w = (gradient at the neuron) × x", 2300, [("bwd", *k) for k in nk[:4]] + [("vec", k) for k in range(4)]),
        ("the gradient ∇L: one partial derivative per weight", 2400, [("hl",)]),
        (f"one gradient descent step, η = {ETA:g}: the loss falls from {B['L']:.3f} to {L_new:.3f}", 3200,
         [("setw", *k, wl(i + 1, round(v, 2))) for i, (k, v) in enumerate(zip(nk, news))] + [("setv", "L", f3(L_new))]),
    ],
    w=700, h=330, gscale=8,
)

out = Path(__file__).resolve().parents[4] / "scripts" / "backprop-data.ts"
out.write_text("// Generated by src/content/posts/backpropagation/figures/_export.py. Don't edit by hand.\n"
               f"export const BACKPROP = {json.dumps(dict(chain=chain, net=net), ensure_ascii=False, separators=(',', ':'))};\n")
print(out, out.stat().st_size)
