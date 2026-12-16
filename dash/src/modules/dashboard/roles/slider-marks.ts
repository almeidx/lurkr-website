const MARKS = 6;

/**
 * The scale under a slider from 0 to `max`: evenly spaced marks, each named by `label`, and the ones a narrow screen
 * has no room for. `max` has to divide by the number of gaps for the marks to be whole.
 */
export function sliderMarks(max: number, label: (value: number) => string) {
	return {
		mobileStepsToHide: [1, 2, 4, 5],
		steps: Array.from({ length: MARKS + 1 }, (_, mark) => label((max / MARKS) * mark)),
	};
}
