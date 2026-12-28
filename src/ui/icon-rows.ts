/** Where a comment starts, in px from the top of the note. */
export interface IconAnchor {
	id: string;
	isResolved: boolean;
	top: number;
	bottom: number;
}

/** One icon: the comments that start on the same visual line. */
export interface IconRow {
	ids: string[];
	/** All of them are: a single open comment still needs attention. */
	isResolved: boolean;
	/** Tappable area. */
	top: number;
	height: number;
	/** Middle of the line, measured from `top`. */
	center: number;
}

const TOUCH_SIZE = 44;

/** Groups anchors, given in the order of the text, into one icon per line. */
export function iconRows(anchors: IconAnchor[]): IconRow[] {
	const lines = groupByLine(anchors);
	const centers = lines.map(([first]) => centerOf(first));
	return lines.map((line, index) => {
		const center = centers[index] ?? 0;
		// Close lines share the space between them, so each tap has one owner.
		const top = Math.max(center - TOUCH_SIZE / 2, halfway(centers[index - 1], center));
		const bottom = Math.min(center + TOUCH_SIZE / 2, halfway(centers[index + 1], center, Infinity));
		return {
			ids: line.map((anchor) => anchor.id),
			isResolved: line.every((anchor) => anchor.isResolved),
			top,
			height: bottom - top,
			center: center - top,
		};
	});
}

function groupByLine(anchors: IconAnchor[]): IconAnchor[][] {
	const lines: IconAnchor[][] = [];
	for (const anchor of anchors) {
		const line = lines.at(-1);
		const first = line?.[0];
		const center = centerOf(anchor);
		if (line && first && center > first.top && center < first.bottom) line.push(anchor);
		else lines.push([anchor]);
	}
	return lines;
}

function centerOf(anchor: IconAnchor | undefined): number {
	return anchor ? (anchor.top + anchor.bottom) / 2 : 0;
}

function halfway(neighbour: number | undefined, center: number, missing = -Infinity): number {
	return neighbour === undefined ? missing : (neighbour + center) / 2;
}
