export type Context2D =
	| CanvasRenderingContext2D
	| OffscreenCanvasRenderingContext2D;

export function traceHex(context: Context2D, width: number, height: number) {
	context.beginPath();
	context.moveTo(width / 4, 0);
	context.lineTo((width * 3) / 4, 0);
	context.lineTo(width, height / 2);
	context.lineTo((width * 3) / 4, height);
	context.lineTo(width / 4, height);
	context.lineTo(0, height / 2);
	context.closePath();
}
