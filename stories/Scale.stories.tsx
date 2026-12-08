import preview from "../.storybook/preview";
import { Flow, graph } from "./flow";

const createRandom = (seed: number) => () => {
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const generateGraph = (layerCount: number, maxWidth: number, seed: number) => {
	const random = createRandom(seed);
	const pick = <T,>(items: T[]) =>
		items[Math.floor(random() * items.length)] as T;

	const layers: string[][] = [];
	for (let l = 0; l < layerCount; l++) {
		const width = 1 + Math.floor(random() * maxWidth);
		layers.push(Array.from({ length: width }, (_, i) => `n${l}-${i}`));
	}

	const connections = new Map<string, [string, string]>();
	const connect = (source: string, target: string) => {
		if (source !== target)
			connections.set(`${source}-${target}`, [source, target]);
	};

	layers.forEach((layer, l) => {
		if (l === 0) return;
		for (const node of layer) {
			const skip = random() < 0.8 ? 1 : 2 + Math.floor(random() * 3);
			connect(pick(layers[Math.max(0, l - skip)] as string[]), node);
			if (random() < 0.35) connect(pick(layers[l - 1] as string[]), node);
		}
	});

	for (let i = 0; i < layerCount / 4; i++) {
		const from = 2 + Math.floor(random() * (layerCount - 2));
		const to = Math.floor(random() * from);
		connect(pick(layers[from] as string[]), pick(layers[to] as string[]));
	}

	const all = layers.flat();
	const roundIds = all.filter(() => random() < 0.15);

	return graph([...connections.values()], { round: roundIds });
};

const meta = preview.meta({
	title: "Scale",
	component: Flow,
	argTypes: {
		nodes: { table: { disable: true } },
		edges: { table: { disable: true } },
	},
});

export const LargeGraph = meta.story({ args: generateGraph(24, 16, 7) });
