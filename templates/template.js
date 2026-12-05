(() => {
  const page1 = document.getElementById("page1");
  const page2 = document.getElementById("page2");
  if (!page1 || !page2) return;

  let isShattering = false;

  /**
   * Clone Page 1 cleanly without duplicate IDs so shards never collide in the DOM.
   */
  function createCleanSnapshot(scrollTop) {
    const clone = page1.cloneNode(true);
    clone.removeAttribute("id");
    clone.setAttribute("aria-hidden", "true");
    clone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));

    if (scrollTop > 0) {
      const hero = clone.querySelector(".hero");
      if (hero) {
        hero.style.transform = `translateY(-${scrollTop}px)`;
      }
    }
    return clone;
  }

  /**
   * Build a jittered triangular mesh covering [0%, 100%] x [0%, 100%].
   */
  function buildTriangleMesh(cols, rows) {
    const vertices = [];
    for (let r = 0; r <= rows; r += 1) {
      const row = [];
      for (let c = 0; c <= cols; c += 1) {
        let x = (c / cols) * 100;
        let y = (r / rows) * 100;

        if (c > 0 && c < cols) {
          x += ((Math.random() - 0.5) * 2 * 0.34 * 100) / cols;
        }
        if (r > 0 && r < rows) {
          y += ((Math.random() - 0.5) * 2 * 0.34 * 100) / rows;
        }
        row.push([x, y]);
      }
      vertices.push(row);
    }

    const triangles = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const tl = vertices[r][c];
        const tr = vertices[r][c + 1];
        const bl = vertices[r + 1][c];
        const br = vertices[r + 1][c + 1];

        if ((r + c) % 2 === 0) {
          triangles.push([tl, tr, br]);
          triangles.push([tl, br, bl]);
        } else {
          triangles.push([tl, tr, bl]);
          triangles.push([tr, br, bl]);
        }
      }
    }
    return triangles;
  }

  /**
   * Expand triangle vertices slightly from centroid to prevent subpixel gaps.
   */
  function expandClipPolygon(points, cx, cy) {
    return points
      .map(([px, py]) => {
        const dx = px - cx;
        const dy = py - cy;
        const len = Math.hypot(dx, dy) || 1;
        const pad = 0.16;
        const x = Math.min(100, Math.max(0, px + (dx / len) * pad));
        const y = Math.min(100, Math.max(0, py + (dy / len) * pad));
        return `${x.toFixed(2)}% ${y.toFixed(2)}%`;
      })
      .join(", ");
  }

  function finishTransition(layer) {
    if (layer && layer.parentNode) {
      layer.remove();
    }
    page1.classList.add("is-gone");
  }

  function shatterPage(impactX, impactY) {
    if (isShattering) return;
    isShattering = true;

    page2.setAttribute("aria-hidden", "false");

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || typeof Element.prototype.animate !== "function") {
      page1.classList.add("is-shattered");
      window.setTimeout(() => finishTransition(null), 360);
      return;
    }

    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const scrollTop = page1.scrollTop;
    const cols = vw <= 800 ? 5 : 8;
    const rows = vw <= 800 ? 6 : 5;

    const baseSnapshot = createCleanSnapshot(scrollTop);
    const triangles = buildTriangleMesh(cols, rows);
    const maxDiag = Math.hypot(vw, vh) || 1;

    const layer = document.createElement("div");
    layer.className = "shatter-layer";
    layer.setAttribute("aria-hidden", "true");

    const shardConfigs = triangles.map((tri) => {
      const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3;
      const cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;

      const shard = document.createElement("div");
      shard.className = "shatter-shard";
      shard.style.clipPath = `polygon(${expandClipPolygon(tri, cx, cy)})`;
      shard.style.transformOrigin = `${cx.toFixed(2)}% ${cy.toFixed(2)}%`;
      shard.appendChild(baseSnapshot.cloneNode(true));
      layer.appendChild(shard);

      return { shard, cx, cy };
    });

    document.body.appendChild(layer);
    page1.classList.add("is-shattered");

    const animations = shardConfigs.map(({ shard, cx, cy }) => {
      const shardPxX = (cx / 100) * vw;
      const shardPxY = (cy / 100) * vh;
      let vx = shardPxX - impactX;
      let vy = shardPxY - impactY;
      const dist = Math.hypot(vx, vy);

      if (dist < 1) {
        const angle = Math.random() * Math.PI * 2;
        vx = Math.cos(angle);
        vy = Math.sin(angle);
      } else {
        vx /= dist;
        vy /= dist;
      }

      const normDist = dist / maxDiag;
      const speed = (1 - normDist * 0.5) * (240 + Math.random() * 260);
      const tx = vx * speed + (Math.random() - 0.5) * 90;
      const ty = vy * speed + 220 + Math.random() * 260;
      const tz = (Math.random() - 0.5) * 320;

      const rotZ = (Math.random() - 0.5) * 140;
      const rotX = (Math.random() - 0.5) * 95;
      const rotY = (Math.random() - 0.5) * 95;
      const scale = 0.62 + Math.random() * 0.28;

      const delay = normDist * 130;
      const duration = 780 + Math.random() * 320;

      return shard.animate(
        [
          {
            transform: "translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1)",
            opacity: 1,
          },
          {
            transform: `translate3d(${(tx * 0.55).toFixed(1)}px, ${(ty * 0.45).toFixed(1)}px, ${(tz * 0.55).toFixed(1)}px) rotateX(${(rotX * 0.5).toFixed(1)}deg) rotateY(${(rotY * 0.5).toFixed(1)}deg) rotateZ(${(rotZ * 0.5).toFixed(1)}deg) scale(${(1 - (1 - scale) * 0.4).toFixed(2)})`,
            opacity: 1,
            offset: 0.55,
          },
          {
            transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) rotateZ(${rotZ.toFixed(1)}deg) scale(${scale.toFixed(2)})`,
            opacity: 0,
          },
        ],
        {
          duration,
          delay,
          easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
          fill: "forwards",
        }
      );
    });

    Promise.all(animations.map((anim) => anim.finished)).then(
      () => finishTransition(layer),
      () => finishTransition(layer)
    );
  }

  page1.addEventListener("click", (event) => {
    if (isShattering) return;

    // Allow the LinkedIn button (or any marked external link) to navigate normally.
    if (event.target.closest("[data-no-shatter]")) {
      return;
    }

    if (event.target.closest("a")) {
      event.preventDefault();
    }

    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const hasCoords = event.clientX !== 0 || event.clientY !== 0;
    const impactX = hasCoords ? event.clientX : vw / 2;
    const impactY = hasCoords ? event.clientY : vh / 2;

    shatterPage(impactX, impactY);
  });
})();
