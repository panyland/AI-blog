from plotstyle import plt, np, COLORS, MUTED, save


def F(x, y):
    return x**2 - y, x + y**2


p = np.array([1.0, 1.0])
J = np.array([[2.0, -1.0], [1.0, 2.0]])
Fp = np.array(F(*p))
ticks = np.linspace(-0.5, 0.5, 5)
t = np.linspace(-0.5, 0.5, 60)

fig, (a, b) = plt.subplots(1, 2, figsize=(10, 4.6))
for k in ticks:
    a.plot(p[0] + t, p[1] + k + 0 * t, color=COLORS[2], lw=1)
    a.plot(p[0] + k + 0 * t, p[1] + t, color=COLORS[2], lw=1)
    # The true image under F (solid) and the Jacobian's straight-line version (dashed).
    for xs, ys in ((p[0] + t, p[1] + k + 0 * t), (p[0] + k + 0 * t, p[1] + t)):
        u, v = F(xs, ys)
        b.plot(u, v, color=COLORS[2], lw=1.2)
        d = np.vstack([xs - p[0], ys - p[1]])
        lin = Fp[:, None] + J @ d
        b.plot(lin[0], lin[1], color=COLORS[1], lw=1, ls="--")
a.plot(*p, "o", color=COLORS[0], ms=6)
b.plot(*Fp, "o", color=COLORS[0], ms=6)
a.text(p[0] + 0.05, p[1] + 0.05, "$(1, 1)$", fontsize=12)
b.text(-1.8, 3.6, "$F(1, 1) = (0, 2)$ at the dot", fontsize=12)
a.set_title("a small grid around $(1, 1)$", pad=12)
b.set_title("after $F$ (solid) and after the Jacobian (dashed)", pad=12)
a.set_xlim(0.3, 1.7)
a.set_ylim(0.3, 1.7)
b.set_xlim(-1.9, 1.9)
b.set_ylim(0.2, 3.9)
for ax in (a, b):
    ax.set_aspect("equal")
    ax.set_xlabel("$x$" if ax is a else "$u$")
    ax.set_ylabel("$y$" if ax is a else "$v$")
save(fig, __file__)
