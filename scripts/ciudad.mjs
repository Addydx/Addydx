/**
 * Dibuja las contribuciones del último año como una ciudad: cada edificio es una semana,
 * su altura son las contribuciones y sus ventanas encendidas, los días activos.
 * Un león salta de techo en techo y junta las monedas de las mejores semanas.
 *
 * Uso: GITHUB_TOKEN=… node scripts/ciudad.mjs <usuario> <carpeta>
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const [user, out = 'dist', sample] = process.argv.slice(2);
const W = 1200, H = 380, GROUND = 330, PITCH = 21.6, WIDTH = 17.6, LOOP = 36;

const query = `query($user:String!){user(login:$user){contributionsCollection{contributionCalendar{
	totalContributions weeks{contributionDays{contributionCount}}}}}}`;

async function load() {
	if (sample) return JSON.parse(await readFile(sample, 'utf8'));
	const response = await fetch('https://api.github.com/graphql', {
		method: 'POST',
		headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, 'user-agent': 'perfil-ciudad' },
		body: JSON.stringify({ query, variables: { user } }),
	});
	const body = await response.json();
	if (!response.ok || body.errors) throw new Error(JSON.stringify(body.errors ?? body));
	return body;
}

const n = (value) => +value.toFixed(1);
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const ramp = (stops, t) => {
	const at = Math.min(t, 0.9999) * (stops.length - 1);
	return `rgb(${mix(stops[Math.floor(at)], stops[Math.floor(at) + 1], at % 1)})`;
};
/** Azar repetible, para que el dibujo no cambie si no cambian los datos. */
const random = (seed) => {
	const x = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
	return x - Math.floor(x);
};

const themes = {
	oscuro: {
		sky: ['#070b1c', '#141a3a'], ground: '#0b1024', text: '#aeb8d6', strong: '#ffffff',
		city: [[22, 163, 106], [20, 160, 175], [90, 92, 220], [168, 72, 205], [225, 68, 140]],
		lit: '#ffe08a', off: 'rgba(5,8,24,.45)',
	},
	claro: {
		sky: ['#8fd3ff', '#eaf8ff'], ground: '#bfe8c6', text: '#3d5568', strong: '#10212e',
		city: [[52, 199, 132], [45, 190, 205], [92, 140, 250], [178, 112, 235], [250, 110, 160]],
		lit: '#fff6c9', off: 'rgba(255,255,255,.32)',
	},
};

/** Curva que ondea entre varias posiciones y vuelve a la primera. */
function wave(base, swing, thick, seed) {
	const frame = (phase) => {
		const top = [], bottom = [];
		for (let x = -60; x <= W + 60; x += 60) {
			const y = base + Math.sin(x * 0.006 + seed + phase) * swing + Math.sin(x * 0.013 - phase + seed) * swing * 0.4;
			top.push(`${x} ${n(y - thick)}`);
			bottom.unshift(`${x} ${n(y)}`);
		}
		return `M${top.join('L')}L${bottom.join('L')}Z`;
	};
	return [0, 1, 2, 3, 4].map((i) => frame((i / 4) * Math.PI * 2));
}

function night() {
	let stars = '';
	for (let i = 0; i < 70; i++) {
		const x = n(random(i) * W), y = n(random(i + 200) * 200), r = n(0.6 + random(i + 400));
		stars += `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".7"><animate attributeName="opacity" values=".8;.15;.8" dur="${n(3 + random(i + 600) * 5)}s" repeatCount="indefinite"/></circle>`;
	}
	const bands = [[150, 26, 105, 0.3, 'a1', 26], [105, 22, 85, 2.4, 'a2', 32]].map(([base, swing, thick, seed, id, dur]) => {
		const frames = wave(base, swing, thick, seed);
		return `<path d="${frames[0]}" fill="url(#${id})" filter="url(#velo)"><animate attributeName="d" values="${frames.join(';')}" dur="${dur}s" repeatCount="indefinite"/></path>`;
	}).join('');
	return `<defs>
		<linearGradient id="a1" x2="0" y2="1"><stop stop-color="#8b3df0" stop-opacity="0"/><stop offset=".45" stop-color="#7a4bf0" stop-opacity=".45"/><stop offset=".8" stop-color="#1fe07a" stop-opacity=".8"/><stop offset="1" stop-color="#ff5fae" stop-opacity=".25"/></linearGradient>
		<linearGradient id="a2" x2="0" y2="1"><stop stop-color="#d13df0" stop-opacity="0"/><stop offset=".6" stop-color="#19c8b4" stop-opacity=".45"/><stop offset="1" stop-color="#36f08a" stop-opacity=".5"/></linearGradient>
		<linearGradient id="fugaz"><stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
		<filter id="velo" x="-5%" y="-40%" width="110%" height="180%"><feGaussianBlur stdDeviation="13"/></filter>
	</defs>${stars}${bands}
	<g opacity="0"><rect width="90" height="2" rx="1" fill="url(#fugaz)" transform="rotate(20)"/>
		<animateMotion path="M180 10L620 170" dur="9s" keyPoints="0;0;1;1" keyTimes="0;.6;.72;1" calcMode="linear" repeatCount="indefinite"/>
		<animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;.6;.64;.72;1" dur="9s" repeatCount="indefinite"/></g>`;
}

function day() {
	const cloud = (y, scale, dur, begin) => `<g opacity=".92"><g transform="scale(${scale})" fill="#fff"><ellipse cx="60" cy="34" rx="60" ry="18"/><circle cx="42" cy="24" r="22"/><circle cx="74" cy="18" r="27"/></g>
		<animateMotion path="M-180 ${y}H${W + 60}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></g>`;
	const rays = Array.from({ length: 12 }, (_, i) => `<rect x="-3" y="-66" width="6" height="17" rx="3" transform="rotate(${i * 30})"/>`).join('');
	return `<g transform="translate(150 88)" fill="#ffc93c"><g>${rays}<animateTransform attributeName="transform" type="rotate" values="0;360" dur="40s" repeatCount="indefinite"/></g><circle r="38"/></g>
	${cloud(36, 1, 70, -20)}${cloud(92, 0.7, 95, -60)}${cloud(20, 0.8, 84, -5)}`;
}

function draw(name, weeks, total) {
	const t = themes[name];
	const sums = weeks.map((w) => w.reduce((a, b) => a + b, 0));
	const peak = Math.max(...sums, 1);
	const left = (W - weeks.length * PITCH) / 2;
	const best = [...sums].sort((a, b) => b - a)[Math.min(14, sums.length - 1)];
	const steps = weeks.length + 1;
	const roofs = [];
	let city = '', coins = '';

	weeks.forEach((days, i) => {
		const tall = 14 + Math.sqrt(sums[i] / peak) * 172;
		const x = left + i * PITCH, y = GROUND - tall;
		roofs.push([x + WIDTH / 2, y]);
		city += `<rect x="${n(x)}" y="${n(y)}" width="${WIDTH}" height="${n(tall)}" rx="3" fill="${ramp(t.city, i / (weeks.length - 1))}"/>`;
		const floors = Math.floor((tall - 8) / 11), cells = floors * 2;
		const active = days.filter(Boolean).length / 7;
		for (let c = 0; c < cells; c++) {
			const on = random(i * 31 + c) < active;
			const blink = on && random(i * 17 + c * 3) > 0.86
				? `<animate attributeName="opacity" values="1;1;.2;1" keyTimes="0;.7;.8;1" dur="${n(4 + random(c + i) * 6)}s" repeatCount="indefinite"/>` : '';
			city += `<rect x="${n(x + 3.6 + (c % 2) * 6.4)}" y="${n(y + 6 + Math.floor(c / 2) * 11)}" width="4" height="5.4" rx="1" fill="${on ? t.lit : t.off}"${blink ? `>${blink}</rect>` : '/>'}`;
		}
		if (sums[i] >= best && sums[i] > 0) {
			const at = (i + 1) / steps;
			coins += `<g transform="translate(${n(x + WIDTH / 2)} ${n(y - 20)})"><g><ellipse rx="6.5" ry="6.5" fill="#ffd23f" stroke="#e09a00" stroke-width="1.6"><animate attributeName="rx" values="6.5;1.2;6.5" dur="1.6s" repeatCount="indefinite"/></ellipse>
				<animate attributeName="opacity" values="1;1;0;0" keyTimes="0;${at.toFixed(4)};${Math.min(at + 0.004, 0.999).toFixed(4)};1" dur="${LOOP}s" repeatCount="indefinite"/></g></g>`;
		}
	});

	// Un salto por semana, todos del mismo tiempo aunque cambie la distancia.
	const stops = [[-40, GROUND - 14], ...roofs, [W + 40, GROUND - 14]];
	let path = `M${n(stops[0][0])} ${n(stops[0][1])}`;
	const lengths = [0];
	for (let i = 1; i < stops.length; i++) {
		const [ax, ay] = stops[i - 1], [bx, by] = stops[i];
		const cx = (ax + bx) / 2, cy = Math.min(ay, by) - 30;
		path += `Q${n(cx)} ${n(cy)} ${n(bx)} ${n(by)}`;
		let length = 0, px = ax, py = ay;
		for (let k = 1; k <= 40; k++) {
			const s = k / 40, x = (1 - s) ** 2 * ax + 2 * s * (1 - s) * cx + s * s * bx, y = (1 - s) ** 2 * ay + 2 * s * (1 - s) * cy + s * s * by;
			length += Math.hypot(x - px, y - py);
			[px, py] = [x, y];
		}
		lengths.push(lengths.at(-1) + length);
	}
	const points = lengths.map((l) => (l / lengths.at(-1)).toFixed(4)).join(';');
	const times = lengths.map((_, i) => (i / (lengths.length - 1)).toFixed(4)).join(';');
	const label = `${total.toLocaleString('es-MX')} contribuciones en el último año`;

	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">
	<defs><linearGradient id="cielo" x2="0" y2="1"><stop stop-color="${t.sky[0]}"/><stop offset="1" stop-color="${t.sky[1]}"/></linearGradient><clipPath id="marco"><rect width="${W}" height="${H}" rx="18"/></clipPath></defs>
	<g clip-path="url(#marco)"><rect width="${W}" height="${H}" fill="url(#cielo)"/>${name === 'oscuro' ? night() : day()}
	${city}<rect y="${GROUND}" width="${W}" height="${H - GROUND}" fill="${t.ground}"/>${coins}
	<g><text text-anchor="middle" y="-1" font-size="30">🦁</text><animateMotion path="${path}" keyPoints="${points}" keyTimes="${times}" calcMode="linear" dur="${LOOP}s" repeatCount="indefinite"/></g>
	<text x="${W / 2}" y="${GROUND + 32}" text-anchor="middle" font-family="-apple-system,'Segoe UI',Helvetica,Arial,sans-serif" font-size="19" fill="${t.text}"><tspan font-weight="700" fill="${t.strong}">${total.toLocaleString('es-MX')}</tspan> contribuciones en el último año</text></g></svg>`;
}

const { contributionCalendar: calendar } = (await load()).data.user.contributionsCollection;
const weeks = calendar.weeks.map((w) => w.contributionDays.map((d) => d.contributionCount));
await mkdir(out, { recursive: true });
for (const name of Object.keys(themes)) {
	await writeFile(`${out}/ciudad-${name}.svg`, draw(name, weeks, calendar.totalContributions));
}
