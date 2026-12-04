from plotstyle import plt, np, COLORS, save

z = np.linspace(-5, 5, 801)
funcs = [
    ("step", np.where(z > 0, 1.0, 0.0), (-0.2, 1.2)),
    ("sigmoid", 1 / (1 + np.exp(-z)), (-0.2, 1.2)),
    ("tanh", np.tanh(z), (-1.2, 1.2)),
    ("ReLU", np.maximum(0, z), (-1, 5)),
]
fig, axs = plt.subplots(1, 4, figsize=(9.5, 2.7))
for ax, (name, y, lim) in zip(axs, funcs):
    if name == "step":
        ax.plot(z[z <= 0], y[z <= 0], color=COLORS[2])
        ax.plot(z[z > 0], y[z > 0], color=COLORS[2])
    else:
        ax.plot(z, y, color=COLORS[2])
    ax.axhline(0, color=COLORS[0], lw=0.8)
    ax.axvline(0, color=COLORS[0], lw=0.8)
    ax.set_title(name)
    ax.set_xlim(-5, 5)
    ax.set_ylim(*lim)
    ax.set_xticks([-4, 0, 4])
    ax.set_xlabel("$z$")
axs[0].set_ylabel(r"$\varphi(z)$")
fig.tight_layout()
save(fig, __file__)
