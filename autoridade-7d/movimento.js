// Fotos: entram quando aparecem e andam com a rolagem.
(() => {
	// a capa só aparece com fontes, fundo e ícones prontos: nada troca nem pisca na frente da pessoa
	const fundo = new Image();
	fundo.src = getComputedStyle(document.querySelector(".capa"), "::before").backgroundImage.match(/url\("?(.*?)"?\)/)?.[1] ?? "";
	const pronta = Promise.race([
		Promise.allSettled([
			...["400 1em 'Editorial New'", "italic 400 1em 'Editorial New'", "400 1em 'HK Grotesk'", "600 1em 'HK Grotesk'"].map((f) => document.fonts.load(f)),
			...[fundo, ...document.querySelectorAll(".topo img, .capa .inclui img")].map((i) => i.decode()),
		]),
		new Promise((ok) => setTimeout(ok, 4500)),
	]).then(() => document.documentElement.classList.add("pronta"));

	const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const molduras = document.querySelectorAll(".moldura");

	if (quieto || !("IntersectionObserver" in window)) {
		molduras.forEach((m) => m.classList.add("vista"));
		return;
	}

	const chegada = new IntersectionObserver((itens) => {
		itens.forEach((i) => {
			if (!i.isIntersecting) return;
			i.target.classList.add("vista");
			chegada.unobserve(i.target);
		});
	}, { rootMargin: "0px 0px 20% 0px" });

	// as fotos de baixo só se preparam quando a pessoa chega perto
	document.documentElement.classList.add("anda");
	const perto = new IntersectionObserver((itens) => {
		itens.forEach((i) => {
			if (!i.isIntersecting) return;
			i.target.classList.add("perto");
			perto.unobserve(i.target);
			i.target.dispatchEvent(new Event("perto"));
		});
	}, { rootMargin: "0px 0px 75% 0px" });
	molduras.forEach((m) => perto.observe(m));

	// a principal entra ao abrir; as laterais, quando a rolagem chega nelas
	molduras.forEach((m) => m.matches(".moldura-capa") ? pronta.then(() => m.classList.add("vista")) : chegada.observe(m));

	// o efeito das fotos só é baixado depois que a página abriu
	const revelar = () => {
		if (navigator.connection?.saveData) return molduras.forEach((m) => m.classList.add("nitida"));
		const s = document.createElement("script");
		s.src = "/autoridade-7d/revela.js?v=7";
		s.onerror = () => molduras.forEach((m) => m.classList.add("nitida"));
		document.head.append(s);
	};
	document.readyState === "complete" ? revelar() : addEventListener("load", revelar, { once: true });

	// --p vai de 0 (entrando por baixo) a 1 (saindo por cima)
	const blocos = [...document.querySelectorAll(".fotos, .anda-junto")].map((el) => ({ el, p: null }));
	let pedido = 0;

	const quadro = () => {
		pedido = 0;
		let andando = false;
		const alturas = blocos.map(({ el }) => el.getBoundingClientRect());

		blocos.forEach((b, i) => {
			const { top, height } = alturas[i];
			const alvo = Math.min(1, Math.max(0, (innerHeight - top) / (innerHeight + height)));
			const falta = b.p === null ? 0 : alvo - b.p;
			if (b.p !== null && Math.abs(falta) < 0.0005) return;
			b.p = b.p === null ? alvo : b.p + falta * 0.14;
			b.el.style.setProperty("--p", b.p.toFixed(4));
			andando = true;
		});

		if (andando) pedir();
	};
	const pedir = () => { pedido ||= requestAnimationFrame(quadro); };

	addEventListener("scroll", pedir, { passive: true });
	addEventListener("resize", pedir);
	pedir();
})();
