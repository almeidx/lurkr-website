let x = Number.NaN;
let y = Number.NaN;
let isMove = false;

// Every move of the page, on its way down to the handlers: a list that opens or scrolls under a resting pointer has not
// seen where it came to rest. The position on the screen, as `movementX` and `movementY` can be 0 for a move too
if (!import.meta.env.SSR) {
	window.addEventListener(
		"pointermove",
		(event) => {
			isMove = event.screenX !== x || event.screenY !== y;
			x = event.screenX;
			y = event.screenY;
		},
		true,
	);
}

/**
 * Whether the pointer moved in the `pointermove` that is being handled. Safari sends one without a move when something
 * else comes to be under the pointer, like the next option of a list that an arrow key scrolls.
 */
export function hasPointerMoved() {
	return isMove;
}
