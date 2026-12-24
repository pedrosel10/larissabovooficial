// Revelação das fotos: cada uma espera atrás de um vidro canelado e fica nítida
// quando um fio de luz dourada passa. WebGL puro, só nas fotos; some ao terminar.
(() => {
	const DURACAO = 2000;

	const VERTICE = `
attribute vec2 a;
varying vec2 u;
void main() {
	u = vec2(a.x, 1. - a.y) * .5 + vec2(.5, 0.);
	gl_Position = vec4(a, 0., 1.);
}`;

	const PIXEL = `
precision highp float;
varying vec2 u;
uniform sampler2D foto;
uniform float t, gomos, lado;
uniform vec2 grade;

float acaso(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float sino(float x, float l) { return exp(-x * x / (l * l)); }

void main() {
	float coluna = u.x * gomos;
	float f = fract(coluna) - .5;

	// a luz anda na diagonal; na frente dela ainda é vidro (g = 1), atrás é foto (g = 0)
	float d = (lado > 0. ? u.x : 1. - u.x) * .8 + u.y * .2;
	float frente = mix(-.12, 1.5, t);
	float g = smoothstep(frente - .42, frente, d + f * lado * .05);

	// cada gomo funciona como uma lente estreita
	vec2 q = vec2((floor(coluna) + .5 + f * (1. + g * 4.)) / gomos, u.y);
	vec3 cor = vec3(0.);
	for (int k = -3; k <= 3; k++) {
		vec2 desvio = vec2(.007, .004) * float(k) * g;
		cor += texture2D(foto, clamp(q + desvio, .002, .998)).rgb;
	}
	cor /= 7.;

	// vidro marsala, com volume em cada gomo
	float luz = dot(cor, vec3(.3, .59, .11));
	vec3 vidro = mix(vec3(.05, .008, .016), vec3(.32, .065, .09), luz * luz * .5 + luz * .5) + cor * .14;
	vidro *= .8 + .35 * cos(6.2832 * f);
	vidro += vec3(1., .74, .62) * sino(f - .3, .09) * .07;
	cor = mix(cor, vidro, g);

	// fio de luz, halo e poeira dourada que fica para trás
	float r = d + f * lado * .05 * g - (frente - .2);
	float vida = smoothstep(0., .1, t) * (1. - smoothstep(.86, 1., t));
	vec2 ponto = u * grade;
	float h = acaso(floor(ponto));
	float grao = step(.93, h) * smoothstep(.32, 0., length(fract(ponto) - .5)) * (.5 + .5 * sin(t * 26. + h * 900.));
	vec3 ouro = vida * (
		vec3(1., .82, .5) * sino(r, .01) * .9 +
		vec3(.8, .46, .18) * sino(r, .085) * .3 +
		vec3(1., .8, .46) * grao * sino(r + .13, .13));
	cor = 1. - (1. - cor) * (1. - min(ouro, 1.));

	gl_FragColor = vec4(cor, 1.);
}`;

	const preparar = (moldura) => {
		const img = moldura.querySelector("img");
		// a página demorou e a foto já apareceu: não esconde de novo
		if (getComputedStyle(img).opacity > 0) return;

		const tela = document.createElement("canvas");
		const gl = tela.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
		const nitida = () => moldura.classList.add("nitida");
		if (!gl) return nitida();

		const programa = gl.createProgram();
		[[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, PIXEL]].forEach(([tipo, fonte]) => {
			const s = gl.createShader(tipo);
			gl.shaderSource(s, fonte);
			gl.compileShader(s);
			gl.attachShader(programa, s);
		});
		gl.linkProgram(programa);
		if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return nitida();
		gl.useProgram(programa);

		const escala = Math.min(devicePixelRatio || 1, 1.5);
		const [largura, altura] = [img.clientWidth, img.clientHeight];
		tela.width = Math.round(largura * escala);
		tela.height = Math.round(altura * escala);
		gl.viewport(0, 0, tela.width, tela.height);

		// um triângulo só, maior que a tela
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(gl.getAttribLocation(programa, "a"), 2, gl.FLOAT, false, 0, 0);

		gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

		const u = (nome) => gl.getUniformLocation(programa, nome);
		const tempo = u("t");
		gl.uniform1f(u("gomos"), Math.round(largura / (largura < 300 ? 12 : 16)));
		gl.uniform1f(u("lado"), moldura.matches(".moldura-esq") ? -1 : 1);
		gl.uniform2f(u("grade"), largura / 7, altura / 7);

		const desenhar = (t) => {
			gl.uniform1f(tempo, t);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		};
		const encerrar = () => {
			nitida();
			tela.addEventListener("transitionend", () => {
				tela.remove();
				gl.getExtension("WEBGL_lose_context")?.loseContext();
			}, { once: true });
			tela.classList.add("some");
		};

		tela.className = "vidro";
		tela.addEventListener("webglcontextlost", () => { nitida(); tela.remove(); });
		img.after(tela);
		desenhar(0);

		return () => {
			let inicio;
			const quadro = (agora) => {
				inicio ??= agora;
				const p = Math.min(1, (agora - inicio) / DURACAO);
				const t = p * p * (3 - 2 * p);
				desenhar(t);
				// quem está por cima da foto pode acompanhar a luz (o nome da Larissa)
				moldura.style.setProperty("--luz", t.toFixed(3));
				p < 1 ? requestAnimationFrame(quadro) : encerrar();
			};
			requestAnimationFrame(quadro);
		};
	};

	document.querySelectorAll(".moldura").forEach(async (moldura) => {
		try {
			// uma foto por vez: só gasta memória quando a pessoa chega perto dela
			if (!moldura.matches(".perto")) await new Promise((ok) => moldura.addEventListener("perto", ok, { once: true }));
			await moldura.querySelector("img").decode();
			const revelar = preparar(moldura);
			if (!revelar) return;
			// dispara com 30% da foto à vista, mas só depois que a pessoa rola;
			// sem rolagem, só se a foto já couber quase inteira na tela
			new IntersectionObserver((itens, olho) => {
				const visto = itens.at(-1).intersectionRatio;
				if (visto < (scrollY > 0 ? .3 : .9)) return;
				olho.disconnect();
				setTimeout(revelar, moldura.matches(".moldura-capa") ? 0 : 260);
			}, { threshold: [.3, .4, .5, .6, .7, .8, .9] }).observe(moldura);
		} catch {
			moldura.classList.add("nitida");
		}
	});
})();
