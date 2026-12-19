/* =========================================================
   Larissa Bovo · página de links
   1. Tela de carregamento   2. Partículas   3. Cards
   4. Pop-up "Quem sou"      5. Logo 3D
   ========================================================= */

document.documentElement.classList.add('js');

const celular = () => window.innerWidth <= 768;
const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const temMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- 1. Tela de carregamento ---------- */
(function telaDeCarregamento() {
	const tela = document.getElementById('preloader');
	if (!tela) { setTimeout(() => dispatchEvent(new Event('abertura-concluida'))); return; }

	const texto = 'LARISSA BOVO';
	const faixas = [...tela.children];
	const letrasPorFaixa = [];

	// Cada faixa tem uma cópia do texto, deslocada para parecer um texto só
	faixas.forEach((faixa, i) => {
		const linha = document.createElement('p');
		linha.className = 'preloader-texto';
		linha.style.left = `-${i * 10}vw`;
		const letras = [];
		for (const ch of texto) {
			const s = document.createElement('span');
			if (ch === ' ') s.className = 'espaco';
			else {
				s.textContent = ch;
				letras.push(s);
			}
			linha.appendChild(s);
		}
		faixa.appendChild(linha);
		letrasPorFaixa.push(letras);
	});

	/* Ordem fixa, sem depender de relógio:
	   1. fundo das faixas (já está no HTML)
	   2. fonte do texto carregada → letras aparecem uma a uma
	   3. última letra totalmente visível
	   4. página carregada + logo 3D pronta + fontes da página → faixas sobem */
	const total = letrasPorFaixa[0].length;
	const ordem = [...Array(total).keys()].sort(() => Math.random() - 0.5);
	const pronto = { texto: false, pagina: false, logo: false, fontes: false };
	let saiu = false;

	function tentarSair() {
		if (saiu || !(pronto.texto && pronto.pagina && pronto.logo && pronto.fontes)) return;
		saiu = true;
		// pequena pausa para o nome ser lido inteiro antes de abrir
		setTimeout(() => {
			tela.classList.add('saindo');
			setTimeout(() => { tela.remove(); dispatchEvent(new Event('abertura-concluida')); }, 1300);
		}, 400);
	}

	function mostrarLetras() {
		ordem.forEach((n, passo) => {
			setTimeout(() => letrasPorFaixa.forEach((l) => l[n].classList.add('visivel')), passo * 85);
		});
		// o texto conta como pronto quando a última letra terminou de aparecer
		// (última letra entra em (total-1)*85 ms e leva 350 ms para aparecer)
		setTimeout(() => { pronto.texto = true; tentarSair(); }, (total - 1) * 85 + 400);
	}

	// espera a fonte do nome antes de mostrar qualquer letra (sem trocar de fonte no meio)
	const fonteDoNome = '400 20px "Noto Serif Display"';
	(document.fonts.check(fonteDoNome) ? Promise.resolve() : document.fonts.load(fonteDoNome))
		.catch(() => {})
		.then(() => requestAnimationFrame(mostrarLetras));

	if (document.readyState === 'complete') pronto.pagina = true;
	else addEventListener('load', () => { pronto.pagina = true; tentarSair(); });
	addEventListener('logo-pronta', () => { pronto.logo = true; tentarSair(); });
	Promise.all([
		document.fonts.load('italic 300 40px "Noto Serif Display"'),
		document.fonts.load('300 16px "Epilogue"'),
		document.fonts.load('500 16px "Epilogue"'),
	]).catch(() => {}).then(() => { pronto.fontes = true; tentarSair(); });

	// segurança: se a logo 3D falhar (sem WebGL, por exemplo), não prende a página
	addEventListener('load', () => setTimeout(() => { pronto.logo = true; tentarSair(); }, 4000));
})();

/* ---------- 2. Partículas douradas ---------- */
// criadas só depois da abertura, para não disputar processamento com o carregamento
addEventListener('abertura-concluida', function particulas() {
	if (menosMovimento) return;
	const caixa = document.createElement('div');
	caixa.className = 'fadas';
	caixa.setAttribute('aria-hidden', 'true');
	const aleatorio = (min, max) => min + Math.random() * (max - min);

	for (let i = 0; i < 20; i++) {
		const fada = document.createElement('div');
		fada.className = 'fada';
		fada.style.setProperty('--giro', `${Math.round(aleatorio(10, 20))}s`);
		fada.style.setProperty('--pisca', `${Math.round(aleatorio(5000, 11000))}ms`);
		fada.style.setProperty('--atraso', `${Math.round(aleatorio(0, 8000))}ms`);

		// caminho aleatório pela tela, ida e volta em 200 s
		const pontos = Array.from({ length: Math.round(aleatorio(26, 30)) }, () => ({
			transform: `translate(${Math.round(aleatorio(-48, 48))}vw, ${Math.round(aleatorio(-49, 49))}vh) scale(${aleatorio(0.25, 1).toFixed(2)})`,
		}));
		fada.animate(pontos, { duration: 200000, iterations: Infinity, direction: 'alternate' });
		caixa.appendChild(fada);
	}
	document.body.appendChild(caixa);
}, { once: true });

/* ---------- 3. Cards ---------- */
(function cards() {
	const grade = document.querySelector('.cards');
	if (!grade) return;
	const lista = [...grade.querySelectorAll('.card')];

	// fotos dos cards de baixo: baixa quando o card chega a ~600px da tela
	const sobDemanda = new IntersectionObserver((entradas) => entradas.forEach((e) => {
		if (!e.isIntersecting) return;
		e.target.classList.add('carregada');
		sobDemanda.unobserve(e.target);
	}), { rootMargin: '600px 0px' });
	lista.forEach((c) => sobDemanda.observe(c));

	// Cards sem link ainda: mostram "Em breve" ao lado do botão
	grade.querySelectorAll('[data-em-breve]').forEach((card) => {
		const aviso = document.createElement('span');
		aviso.className = 'aviso';
		aviso.setAttribute('role', 'status');
		aviso.textContent = 'Em breve';
		card.querySelector('.btn').appendChild(aviso);
		let timer;
		card.addEventListener('click', () => {
			aviso.classList.add('visivel');
			clearTimeout(timer);
			timer = setTimeout(() => aviso.classList.remove('visivel'), 1800);
		});
	});

	if (menosMovimento) return;

	// Celular sem suporte a animação ligada à rolagem: a "onda" em JS
	if (celular() && !CSS.supports('animation-timeline: view()')) {
		let pendente = false;
		const atualizar = () => {
			pendente = false;
			const vh = innerHeight;
			lista.forEach((c) => {
				const r = c.getBoundingClientRect();
				if (r.bottom < 0 || r.top > vh) return;
				const t = Math.max(0, Math.min(1, (r.top - vh * 0.62) / (vh * 0.38)));
				const e = t * t;
				c.style.transformOrigin = '50% 100%';
				c.style.transform = `perspective(800px) rotateX(${(24 * e).toFixed(2)}deg) scale(${(1 + 0.06 * e).toFixed(3)}, ${(1 + 0.2 * e).toFixed(3)})`;
			});
		};
		addEventListener('scroll', () => { if (!pendente) { pendente = true; requestAnimationFrame(atualizar); } }, { passive: true });
		addEventListener('resize', atualizar, { passive: true });
		atualizar();
	}

	if (celular() || !temMouse) return;

	// Desktop: entrada em sequência quando a grade aparece
	grade.classList.add('anima-entrada');
	new IntersectionObserver((entradas, obs) => {
		if (!entradas[0].isIntersecting) return;
		obs.disconnect();
		lista.forEach((c, i) => setTimeout(() => {
			c.classList.add('entrou');
			// terminada a entrada, o card passa a responder rápido ao mouse
			setTimeout(() => { c.dataset.pronto = '1'; c.style.transition = 'transform .3s ease-out, opacity .3s'; }, 1000);
		}, i * 120));
	}, { rootMargin: '0px 0px -10% 0px' }).observe(grade);

	// Desktop: inclinação 3D e reflexo seguindo o mouse (1 atualização por quadro)
	lista.forEach((card) => {
		const reflexo = document.createElement('span');
		reflexo.className = 'reflexo';
		card.appendChild(reflexo);
		let ultimo = null;
		let quadro = 0;

		const aplicar = () => {
			quadro = 0;
			if (!ultimo) return;
			const r = card.getBoundingClientRect();
			const x = ultimo.clientX - r.left;
			const y = ultimo.clientY - r.top;
			const rx = ((y - r.height / 2) / (r.height / 2)) * -10;
			const ry = ((x - r.width / 2) / (r.width / 2)) * 10;
			card.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(1.04)`;
			reflexo.style.opacity = '1';
			reflexo.style.background = `radial-gradient(circle at ${x}px ${y}px, rgba(255,255,255,.35) 0%, rgba(255,255,255,0) 70%)`;
		};

		card.addEventListener('pointermove', (e) => {
			if (!card.dataset.pronto) return;
			ultimo = e;
			if (!quadro) quadro = requestAnimationFrame(aplicar);
		});

		card.addEventListener('pointerleave', () => {
			ultimo = null;
			cancelAnimationFrame(quadro);
			quadro = 0;
			card.style.transition = 'transform .6s ease-out, opacity .3s';
			card.style.transform = '';
			reflexo.style.opacity = '0';
			setTimeout(() => { if (!ultimo) card.style.transition = 'transform .3s ease-out, opacity .3s'; }, 600);
		});
	});
})();

/* ---------- 4. Pop-up "Quem sou" ---------- */
(function quemSou() {
	const dialogo = document.getElementById('quem-sou');
	if (!dialogo) return;

	const fotos = [...dialogo.querySelectorAll('.qs-galeria img')];
	const pontos = dialogo.querySelector('.qs-pontos');
	const texto = dialogo.querySelector('.qs-texto');
	const bio = dialogo.querySelector('.qs-bio');
	let atual = 0;
	let timer = null;

	fotos.forEach((_, i) => {
		const b = document.createElement('button');
		b.type = 'button';
		b.setAttribute('aria-label', `Imagem ${i + 1}`);
		b.addEventListener('click', () => mostrar(i));
		pontos.appendChild(b);
	});

	function mostrar(i) {
		fotos[atual].classList.remove('ativa');
		pontos.children[atual].classList.remove('ativa');
		atual = i;
		fotos[atual].classList.add('ativa');
		pontos.children[atual].classList.add('ativa');
	}

	// esmaece o fim do texto enquanto ainda há o que rolar (celular)
	function atualizarFade() {
		const resta = texto.scrollHeight - texto.scrollTop - texto.clientHeight;
		bio.style.setProperty('--fade', Math.min(1, Math.max(0, resta / 70)));
	}
	texto.addEventListener('scroll', atualizarFade, { passive: true });

	document.querySelectorAll('[data-abre-quem-sou]').forEach((b) =>
		b.addEventListener('click', () => {
			dialogo.classList.remove('fechando', 'aberto');
			dialogo.showModal();
			mostrar(0);
			clearInterval(timer);
			timer = setInterval(() => mostrar((atual + 1) % fotos.length), 3500);
			requestAnimationFrame(() => requestAnimationFrame(() => dialogo.classList.add('aberto')));
			setTimeout(atualizarFade, 50);
		})
	);

	let fechando = false;
	function fechar(e) {
		e?.preventDefault();
		if (fechando || !dialogo.open) return;
		fechando = true;
		dialogo.classList.remove('aberto');
		dialogo.classList.add('fechando');
		setTimeout(() => {
			dialogo.close();
			dialogo.classList.remove('fechando');
			clearInterval(timer);
			fechando = false;
		}, 750);
	}

	dialogo.querySelector('.qs-fechar').addEventListener('click', fechar);
	dialogo.addEventListener('cancel', fechar);
	// clique fora da caixa fecha
	dialogo.addEventListener('click', (e) => {
		const r = dialogo.querySelector('.qs-caixa').getBoundingClientRect();
		if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) fechar(e);
	});
})();

/* ---------- 5. Logo 3D "Autoridade Soberana" ---------- */
(function logo3d() {
	const caixa = document.getElementById('logo-3d');
	if (!caixa || typeof THREE === 'undefined') {
		dispatchEvent(new Event('logo-pronta'));
		return;
	}

	const cena = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(25, 3, 1, 1000);
	camera.position.set(0, 0, 550);

	const render = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
	render.setPixelRatio(Math.min(devicePixelRatio, 2));

	// GPU "de mentira" (renderização por software, como nas ferramentas de teste):
	// desenha a logo parada, sem animação, para não travar a página
	let semGPU = false;
	try {
		const gl = render.getContext();
		const info = gl.getExtension('WEBGL_debug_renderer_info');
		const nome = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
		semGPU = /swiftshader|llvmpipe|software|basic render/i.test(nome);
	} catch (e) {}
	// marca que algo mudou e a cena precisa ser redesenhada
	let sujo = true;
	render.toneMapping = THREE.ACESFilmicToneMapping;
	render.toneMappingExposure = 1.15;
	caixa.appendChild(render.domElement);

	// Reflexo metálico a partir do HDRI
	const pmrem = new THREE.PMREMGenerator(render);
	pmrem.compileEquirectangularShader();
	new THREE.TextureLoader().load('/assets/ambiente-logo.jpg', (tex) => {
		cena.environment = pmrem.fromEquirectangular(tex).texture;
		sujo = true;
		tex.dispose();
		pmrem.dispose();
	});

	// Luzes
	cena.add(new THREE.AmbientLight(0xfff0d6, 1.2));
	const direcional = new THREE.DirectionalLight(0xfffae8, 2.5);
	direcional.position.set(100, 200, 200);
	cena.add(direcional);
	const luzMouse = new THREE.PointLight(0xfff5e0, 3.5, 700);
	luzMouse.position.set(0, 80, 180);
	cena.add(luzMouse);
	const contornoDir = new THREE.PointLight(0xfffae6, 5, 500);
	contornoDir.position.set(200, 150, -50);
	cena.add(contornoDir);
	const contornoEsq = new THREE.PointLight(0xffeacc, 4, 500);
	contornoEsq.position.set(-200, -100, -30);
	cena.add(contornoEsq);
	const flare = new THREE.PointLight(0xfffdf0, 8, 450);
	flare.position.set(-400, 50, 120);
	cena.add(flare);

	const grupo = new THREE.Group();
	const tamanho = new THREE.Vector3();
	cena.add(grupo);

	// Celular: logo ocupa toda a largura (= largura dos cards). Desktop: tamanho fixo.
	function ajustarEscala() {
		if (!tamanho.x) return;
		const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
		const visW = visH * camera.aspect;
		const [w, h] = celular() ? [visW * 0.97, visH * 0.97] : [540, 202.5];
		const s = Math.min(w / tamanho.x, h / tamanho.y);
		grupo.scale.set(s, s, s);
	}

	function redimensionar() {
		const w = caixa.clientWidth;
		const h = caixa.clientHeight;
		if (!w || !h) return;
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
		render.setSize(w, h);
		ajustarEscala();
		sujo = true;
	}
	new ResizeObserver(redimensionar).observe(caixa);
	redimensionar();

	// SVG extrudado em ouro polido
	// As letras são montadas aos poucos (em fatias de ~8 ms) para não travar a página
	new THREE.SVGLoader().load('/autoridade%20soberana.svg', (data) => {
		const materiais = new Map(); // um material por cor, reaproveitado
		const formas = [];
		data.paths.forEach((path) => {
			const cor = path.color ? path.color.getHex() : 0xc59b63;
			if (!materiais.has(cor)) {
				materiais.set(cor, new THREE.MeshStandardMaterial({ color: cor, metalness: 0.95, roughness: 0.08, side: THREE.DoubleSide }));
			}
			THREE.SVGLoader.createShapes(path).forEach((forma) => formas.push([forma, materiais.get(cor)]));
		});

		let n = 0;
		(function montar() {
			const inicio = performance.now();
			while (n < formas.length && performance.now() - inicio < 8) {
				const [forma, material] = formas[n++];
				const geo = new THREE.ExtrudeGeometry(forma, {
					depth: 3.5,
					curveSegments: 8,
					bevelEnabled: true,
					bevelSegments: 3,
					steps: 1,
					bevelSize: 1.2,
					bevelThickness: 1.2,
				});
				geo.scale(1, -1, 1);
				grupo.add(new THREE.Mesh(geo, material));
			}
			if (n < formas.length) setTimeout(montar, 0);
			else terminar();
		})();
	});

	function terminar() {
		const box = new THREE.Box3().setFromObject(grupo);
		const centro = box.getCenter(new THREE.Vector3());
		grupo.children.forEach((m) => m.position.sub(centro));
		box.getSize(tamanho);
		ajustarEscala();
		sujo = true;
		dispatchEvent(new Event('logo-pronta'));
	}

	// Desktop: gira levemente com o mouse e a luz acompanha
	let alvoX = 0;
	let alvoY = 0;
	const toque = celular() || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
	if (!toque) {
		addEventListener('mousemove', (e) => {
			if (celular()) return; // tela de celular: logo não segue o cursor
			const r = caixa.getBoundingClientRect();
			const mx = (e.clientX - (r.left + r.width / 2)) / (innerWidth / 2);
			const my = (e.clientY - (r.top + r.height / 2)) / (innerHeight / 2);
			alvoY = mx * 0.15;
			alvoX = -my * 0.1;
			luzMouse.position.x = mx * 220;
			luzMouse.position.y = -my * 220 + 80;
			contornoDir.position.x = 200 + mx * 100;
			sujo = true;
		});
	}

	// Só desenha enquanto a logo está visível
	let visivel = true;
	new IntersectionObserver(([e]) => (visivel = e.isIntersecting)).observe(caixa);

	function quadro(tempo) {
		requestAnimationFrame(quadro);
		if (!visivel) return;

		if (semGPU) {
			// sem GPU: só redesenha quando algo muda (carregou, mudou de tamanho)
			if (sujo) { sujo = false; render.render(cena, camera); }
			return;
		}

		// varredura de luz a cada 4 s
		const p = ((tempo / 1000) % 4) / 4;
		let luzAtiva = false;
		if (p < 0.4) {
			const t = p / 0.4;
			flare.position.x = -400 + t * t * (3 - 2 * t) * 800;
			flare.intensity = Math.sin(t * Math.PI) * 10;
			luzAtiva = true;
		} else if (flare.intensity !== 0) {
			flare.intensity = 0;
			luzAtiva = true; // um último quadro para apagar a luz
		}

		// celular: gira no eixo X com a rolagem
		if (toque || celular()) {
			alvoY = 0;
			alvoX = -scrollY * 0.0008;
		}
		const dy = alvoY - grupo.rotation.y;
		const dx = alvoX - grupo.rotation.x;
		const girando = Math.abs(dx) > 0.0002 || Math.abs(dy) > 0.0002;
		grupo.rotation.y += dy * 0.04;
		grupo.rotation.x += dx * 0.04;

		// logo parada e sem varredura de luz: não gasta processamento
		if (!luzAtiva && !girando && !sujo) return;
		sujo = false;
		render.render(cena, camera);
	}
	requestAnimationFrame(quadro);
})();
